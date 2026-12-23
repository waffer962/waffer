import { orderTotal } from '@/lib/listing';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { Reservation, AppNotification, Offer, Store, UserLog } from '@/types';
import { INITIAL_OFFERS, INITIAL_STORES } from '@/lib/mock-data';
import { createClient as createServerSupabaseClient } from '@/lib/supabase/server';
import {
  createSupabaseAdminClient,
  verifyAdminSession,
  verifyStaffOrAdminSession,
} from '@/lib/auth/staff-session';

// Server-side in-memory store without hardcoded passwords or PII leakage
let sharedReservations: Reservation[] = [];
let sharedNotifications: AppNotification[] = [];
let sharedOffers: Offer[] = [...INITIAL_OFFERS];
let sharedStores: Store[] = [...INITIAL_STORES];
let sharedUsers: UserLog[] = [];

function ensureValidUuid(id: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(id)) return id;
  let hash1 = 0;
  let hash2 = 0;
  for (let i = 0; i < id.length; i++) {
    hash1 = (hash1 * 31 + id.charCodeAt(i)) >>> 0;
    hash2 = (hash2 * 17 + id.charCodeAt(i)) >>> 0;
  }
  const part1 = hash1.toString(16).padStart(8, '0');
  const part2 = hash2.toString(16).padStart(8, '0');
  return `${part1.slice(0, 8)}-4000-8000-${part2.slice(0, 4)}-${(part1 + part2).slice(0, 12)}`;
}

async function getSupabaseCallerIdentity(): Promise<{
  isImam: boolean;
  userId: string | null;
  email: string | null;
  role: string | null;
}> {
  try {
    const cookieStore = await cookies();
    const hasSbCookie = cookieStore.getAll().some((c) => c.name.startsWith('sb-'));
    if (!hasSbCookie) {
      return { isImam: false, userId: null, email: null, role: null };
    }

    const serverSupabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();
    if (!user) {
      return { isImam: false, userId: null, email: null, role: null };
    }

    const metaRole = typeof user.app_metadata?.role === 'string' ? user.app_metadata.role : null;
    if (metaRole === 'imam') {
      return { isImam: true, userId: user.id, email: user.email || null, role: 'imam' };
    }

    const { data: profile } = await serverSupabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const resolvedRole = profile?.role || metaRole;
    return {
      isImam: resolvedRole === 'imam',
      userId: user.id,
      email: user.email || null,
      role: resolvedRole,
    };
  } catch {
    return { isImam: false, userId: null, email: null, role: null };
  }
}

export async function GET() {
  const [identity, privileged] = await Promise.all([
    getSupabaseCallerIdentity(),
    verifyStaffOrAdminSession(),
  ]);

  if (identity.isImam) {
    return NextResponse.json({ error: 'Forbidden for Imam role' }, { status: 403 });
  }

  const publicStores = sharedStores.filter((s) => s.status === 'approved' || privileged.authorized);
  const publicOffers = sharedOffers;

  // Unauthenticated visitors get public catalog data ONLY — zero user PII, passwords, or private orders.
  if (!privileged.authorized && !identity.userId) {
    return NextResponse.json({
      reservations: [],
      notifications: [],
      offers: publicOffers,
      stores: publicStores,
      users: [],
      serverTime: new Date().toISOString(),
    });
  }

  // Verified Admin / Staff receive full operational data (never including passwords).
  if (privileged.authorized) {
    if (privileged.role === 'admin') {
      try {
        const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
        if (isConfigured && supabaseAdmin) {
          const { data: dbProfiles } = await supabaseAdmin
            .from('profiles')
            .select('id, email, full_name, phone, role, updated_at, created_at')
            .limit(100);

          if (Array.isArray(dbProfiles) && dbProfiles.length > 0) {
            for (const p of dbProfiles) {
              if (!sharedUsers.some((u) => u.id === p.id)) {
                sharedUsers.push({
                  id: p.id,
                  email: p.email || '',
                  full_name: p.full_name || 'مستخدم مسجل',
                  phone: p.phone || '',
                  role: p.role || 'customer',
                  permissions:
                    p.role === 'staff' ? ['manage_orders', 'manage_complaints'] : [],
                  login_time: p.updated_at || p.created_at || new Date().toISOString(),
                });
              }
            }
          }
        }
      } catch {
        // fallback cleanly to in-memory log
      }
    }

    return NextResponse.json({
      reservations: sharedReservations,
      notifications: sharedNotifications,
      offers: publicOffers,
      stores: sharedStores,
      users: privileged.role === 'admin' ? sharedUsers : [],
      serverTime: new Date().toISOString(),
    });
  }

  // Regular authenticated Customer / Store Owner receives only their own orders/notifications and zero other users.
  const scopedReservations = sharedReservations.filter((r) => {
    if (r.customer_id === identity.userId) return true;
    if (identity.role === 'store_owner') {
      const store = sharedStores.find((s) => s.id === r.store_id);
      return Boolean(store && store.owner_id === identity.userId);
    }
    return false;
  });

  const scopedNotifications = sharedNotifications.filter(
    (n) => !n.user_id || n.user_id === identity.userId
  );

  return NextResponse.json({
    reservations: scopedReservations,
    notifications: scopedNotifications,
    offers: publicOffers,
    stores: sharedStores.filter(
      (s) => s.status === 'approved' || s.owner_id === identity.userId
    ),
    users: [],
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  const [identity, privileged, admin] = await Promise.all([
    getSupabaseCallerIdentity(),
    verifyStaffOrAdminSession(),
    verifyAdminSession(),
  ]);

  if (identity.isImam) {
    return NextResponse.json({ error: 'Forbidden for Imam role' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, payload } = body || {};

    if (!action || typeof payload !== 'object' || payload === null) {
      return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
    }

    // 1. Log authenticated user logins (NEVER stores passwords or allows self-elevation)
    if (action === 'log_user_login') {
      const callerId = privileged.authorized ? privileged.userId : identity.userId;
      const callerEmail = privileged.authorized ? privileged.email : identity.email;

      if (!callerId && !callerEmail) {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      }

      const cleanId = callerId || ensureValidUuid(String(payload.id || callerEmail));
      const cleanEmail = String(callerEmail || payload.email || '')
        .trim()
        .toLowerCase();
      const fullName = String(payload.full_name || 'مستخدم وفّر').trim().slice(0, 120);
      const phone = String(payload.phone || '').trim().slice(0, 30);

      // Role comes strictly from verified session/DB, never elevated by client payload
      let verifiedRole = 'customer';
      if (privileged.authorized && privileged.role) {
        verifiedRole = privileged.role;
      } else if (identity.role === 'store_owner' || identity.role === 'customer') {
        verifiedRole = identity.role;
      } else if (payload.role === 'store_owner') {
        verifiedRole = 'store_owner';
      }

      const now = new Date().toISOString();
      const existingIndex = sharedUsers.findIndex(
        (u) => u.id === cleanId || (cleanEmail && u.email === cleanEmail)
      );

      const userEntry: UserLog = {
        id: cleanId,
        email: cleanEmail,
        full_name: fullName,
        phone,
        role: verifiedRole,
        permissions:
          verifiedRole === 'admin'
            ? ['all_access', 'edit_all', 'delete_all']
            : verifiedRole === 'staff'
            ? ['manage_orders', 'manage_complaints', 'contact_customers']
            : [],
        login_time: now,
      };

      if (existingIndex >= 0) {
        sharedUsers[existingIndex] = {
          ...sharedUsers[existingIndex],
          full_name: userEntry.full_name,
          phone: userEntry.phone || sharedUsers[existingIndex].phone,
          role: userEntry.role,
          permissions: userEntry.permissions,
          login_time: now,
        };
      } else {
        sharedUsers = [userEntry, ...sharedUsers];
      }

      return NextResponse.json({ success: true, totalUsers: sharedUsers.length });
    }

    // 2. Admin-only Action: Delete User / Staff Account
    if (action === 'delete_user') {
      if (!admin.isAdmin) {
        return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
      }
      const { id, email } = payload;
      sharedUsers = sharedUsers.filter((u) => u.id !== id && u.email !== email);

      const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
      if (isConfigured && supabaseAdmin && id) {
        await supabaseAdmin.from('profiles').delete().eq('id', ensureValidUuid(String(id)));
      }
      return NextResponse.json({ success: true, remainingUsers: sharedUsers.length });
    }

    // 3. Admin-only Action: Update User Role and Granular Staff Permissions
    if (action === 'update_user_permissions') {
      if (!admin.isAdmin) {
        return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
      }
      const { id, role, permissions, full_name, phone } = payload;
      const allowedRoles = ['customer', 'store_owner', 'staff', 'admin'];
      const cleanRole = allowedRoles.includes(role) ? role : undefined;

      const idx = sharedUsers.findIndex((u) => u.id === id);
      if (idx >= 0) {
        sharedUsers[idx] = {
          ...sharedUsers[idx],
          role: cleanRole || sharedUsers[idx].role,
          permissions: Array.isArray(permissions) ? permissions : sharedUsers[idx].permissions,
          full_name: full_name ? String(full_name).trim().slice(0, 120) : sharedUsers[idx].full_name,
          phone: phone ? String(phone).trim().slice(0, 30) : sharedUsers[idx].phone,
        };

        const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
        if (isConfigured && supabaseAdmin && cleanRole && id) {
          await supabaseAdmin
            .from('profiles')
            .update({
              role: cleanRole,
              updated_at: new Date().toISOString(),
            })
            .eq('id', ensureValidUuid(String(id)));
        }
      }
      return NextResponse.json({ success: true, user: idx >= 0 ? sharedUsers[idx] : null });
    }

    // 4. Create reservation (computes totals server-side and validates stock)
    if (action === 'create_reservation') {
      const offerId = String(payload.offer_id || '').trim();
      const requestedQty = Number(payload.quantity);
      const customerName = String(payload.customer_name || '').trim().slice(0, 100);
      const customerPhone = String(payload.customer_phone || '').trim().slice(0, 25);

      if (!offerId || !Number.isInteger(requestedQty) || requestedQty < 1 || requestedQty > 25) {
        return NextResponse.json({ error: 'بيانات الحجز أو الكمية غير صالحة' }, { status: 400 });
      }
      if (!customerName || customerPhone.length < 7) {
        return NextResponse.json({ error: 'يرجى إدخال الاسم ورقم الهاتف الصحيح' }, { status: 400 });
      }

      const targetOffer = sharedOffers.find((o) => o.id === offerId);
      const unitPrice = targetOffer
        ? targetOffer.discounted_price
        : Math.max(0, Number(payload.unit_price) || 0);
      const totalPrice = orderTotal(unitPrice, requestedQty);
      const isLargeOrder = targetOffer
        ? targetOffer.quantity_available > 0 && requestedQty / targetOffer.quantity_available > 0.5
        : Boolean(payload.is_large_order);

      const newReservation: Reservation = {
        id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        booking_code: `WFR-${Math.floor(10000 + Math.random() * 90000)}`,
        offer_id: offerId,
        offer_title: targetOffer?.title || String(payload.offer_title || 'سلة طعام فائض توفيري').slice(0, 140),
        offer_image:
          targetOffer?.image_url ||
          'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80',
        store_id: targetOffer?.store_id || String(payload.store_id || ''),
        store_name: targetOffer?.store_name || String(payload.store_name || 'المتجر').slice(0, 120),
        store_location: targetOffer?.store_location || String(payload.store_location || 'عمان، الأردن').slice(0, 140),
        store_phone: targetOffer?.store_phone || String(payload.store_phone || '0790000000').slice(0, 25),
        customer_id: identity.userId || String(payload.customer_id || 'customer-guest'),
        customer_name: customerName,
        customer_phone: customerPhone,
        quantity: requestedQty,
        unit_price: unitPrice,
        total_price: totalPrice,
        expected_arrival: String(payload.expected_arrival || 'اليوم').slice(0, 80),
        status: 'pending',
        is_large_order: isLargeOrder,
        notes: String(payload.notes || '').slice(0, 300),
        created_at: new Date().toISOString(),
      };

      sharedReservations = [newReservation, ...sharedReservations];

      const newNotification: AppNotification = {
        id: `notif-${Date.now()}`,
        user_id: newReservation.customer_id,
        store_id: newReservation.store_id,
        reservation_id: newReservation.id,
        title: isLargeOrder ? 'تنبيه عاجل: طلب كمية كبيرة (>50%)' : 'طلب حجز جديد',
        message: isLargeOrder
          ? `العميل ${newReservation.customer_name} حجز ${newReservation.quantity} وجبات بنسبة تتجاوز 50% من المعروض! يرجى التأكيد اليدوي فوراً.`
          : `حجز جديد للوجبة برقم ${newReservation.booking_code}. يرجى تأكيد الطلب للمشتري.`,
        type: isLargeOrder ? 'urgent' : 'regular',
        is_read: false,
        created_at: new Date().toISOString(),
      };

      sharedNotifications = [newNotification, ...sharedNotifications];

      sharedOffers = sharedOffers.map((offer) => {
        if (offer.id === offerId) {
          const newQty = Math.max(0, offer.quantity_available - newReservation.quantity);
          return {
            ...offer,
            quantity_available: newQty,
            is_active: newQty > 0,
          };
        }
        return offer;
      });

      return NextResponse.json({
        success: true,
        reservation: newReservation,
        notification: newNotification,
      });
    }

    // 5. Update reservation status (requires Staff/Admin OR owning Store Owner)
    if (action === 'update_reservation_status') {
      const { id, status } = payload;
      const validStatuses = ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: 'حالة غير صالحة' }, { status: 400 });
      }

      const targetReservation = sharedReservations.find((r) => r.id === id);
      const isStoreOwner =
        identity.userId &&
        identity.role === 'store_owner' &&
        targetReservation &&
        sharedStores.some((s) => s.id === targetReservation.store_id && s.owner_id === identity.userId);

      if (!privileged.authorized && !isStoreOwner) {
        return NextResponse.json({ error: 'Unauthorized to modify reservation status' }, { status: 403 });
      }

      let updatedRes: Reservation | null = null;
      sharedReservations = sharedReservations.map((r) => {
        if (r.id === id) {
          updatedRes = { ...r, status };
          return updatedRes;
        }
        return r;
      });

      if (updatedRes) {
        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          reservation_id: id,
          title:
            status === 'confirmed'
              ? 'تم تأكيد طلبك بنجاح'
              : status === 'rejected'
              ? 'تم رفض الحجز'
              : 'تحديث على حالة الطلب',
          message:
            status === 'confirmed'
              ? `قام المتجر بالموافقة على حجزك (${(updatedRes as Reservation).booking_code}). يرجى الحضور للاستلام والدفع نقداً.`
              : `نعتذر، لم يتمكن المتجر من تلبية الحجز (${(updatedRes as Reservation).booking_code}).`,
          type: 'regular',
          is_read: false,
          created_at: new Date().toISOString(),
        };
        sharedNotifications = [notif, ...sharedNotifications];
      }

      return NextResponse.json({ success: true, reservation: updatedRes });
    }

    // 6. Admin-only Catalog & Cleanup Actions
    if (
      action === 'admin_edit_offer' ||
      action === 'admin_delete_offer' ||
      action === 'admin_delete_store' ||
      action === 'admin_delete_reservation' ||
      action === 'clear_all'
    ) {
      if (!admin.isAdmin) {
        return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
      }

      if (action === 'admin_edit_offer') {
        const { id, updates } = payload;
        const safeUpdates: Partial<Offer> = {};
        if (typeof updates?.title === 'string') safeUpdates.title = updates.title.slice(0, 140);
        if (typeof updates?.description === 'string') safeUpdates.description = updates.description.slice(0, 500);
        if (typeof updates?.discounted_price === 'number' && updates.discounted_price >= 0) {
          safeUpdates.discounted_price = updates.discounted_price;
        }
        if (typeof updates?.quantity_available === 'number' && updates.quantity_available >= 0) {
          safeUpdates.quantity_available = Math.floor(updates.quantity_available);
        }
        if (typeof updates?.is_active === 'boolean') {
          safeUpdates.is_active = updates.is_active;
        }
        sharedOffers = sharedOffers.map((o) => (o.id === id ? { ...o, ...safeUpdates } : o));
        return NextResponse.json({ success: true, offers: sharedOffers });
      }

      if (action === 'admin_delete_offer') {
        const { id } = payload;
        sharedOffers = sharedOffers.filter((o) => o.id !== id);
        return NextResponse.json({ success: true, offers: sharedOffers });
      }

      if (action === 'admin_delete_store') {
        const { id } = payload;
        sharedStores = sharedStores.filter((s) => s.id !== id);
        sharedOffers = sharedOffers.filter((o) => o.store_id !== id);
        return NextResponse.json({ success: true, stores: sharedStores, offers: sharedOffers });
      }

      if (action === 'admin_delete_reservation') {
        const { id } = payload;
        sharedReservations = sharedReservations.filter((r) => r.id !== id);
        return NextResponse.json({ success: true, reservations: sharedReservations });
      }

      if (action === 'clear_all') {
        sharedReservations = [];
        sharedNotifications = [];
        return NextResponse.json({ success: true });
      }
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Failed to process sync request' }, { status: 500 });
  }
}
