import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createSupabaseAdminClient, verifyAdminSession } from '@/lib/auth/staff-session';
import { fetchAdminMosquesAndImams } from '@/lib/data/charity-db';
import { GOVERNORATE_COORDINATES } from '@/lib/data/charity-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.isAdmin) {
    return NextResponse.json({ success: false, error: 'صلاحيات المشرف مطلوبة' }, { status: 403 });
  }

  const data = await fetchAdminMosquesAndImams();
  return NextResponse.json({ success: true, ...data });
}

export async function POST(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.isAdmin) {
    return NextResponse.json({ success: false, error: 'صلاحيات المشرف مطلوبة' }, { status: 403 });
  }

  const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
  if (!isConfigured || !supabaseAdmin) {
    return NextResponse.json(
      {
        success: false,
        error:
          'يتطلب الحفظ الدائم في قاعدة البيانات ضبط متغير SUPABASE_SECRET_KEY في إعدادات الخادم وتنفيذ ملف الترحيل في Supabase.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const mosqueName = String(body?.mosque_name || '').trim();
    const governorate = String(body?.governorate || 'عمان').trim();
    const area = String(body?.area || '').trim();
    const address = String(body?.address || '').trim() || `${area}، ${governorate}`;
    const locationDesc =
      String(body?.location_description || '').trim() || `الساحة الخارجية لمسجد ${mosqueName}`;
    const refrigeratorName =
      String(body?.refrigerator_name || '').trim() || `ثلاجة خير ${mosqueName}`;

    if (!mosqueName || !area) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال اسم المسجد والمنطقة' },
        { status: 400 }
      );
    }

    const fallbackCoords = GOVERNORATE_COORDINATES[governorate] || { lat: 31.9539, lng: 35.9106 };
    const lat = Number.isFinite(Number(body?.lat)) ? Number(body.lat) : fallbackCoords.lat;
    const lng = Number.isFinite(Number(body?.lng)) ? Number(body.lng) : fallbackCoords.lng;

    const slug = `mosque-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const code = `FRIDGE-${Date.now().toString().slice(-6)}`;

    const { data: mosque, error: mosqueErr } = await supabaseAdmin
      .from('mosques')
      .insert({
        slug,
        name: mosqueName,
        governorate,
        area,
        address,
        lat,
        lng,
        is_active: true,
      })
      .select('*')
      .single();

    if (mosqueErr || !mosque) {
      return NextResponse.json(
        { success: false, error: mosqueErr?.message || 'تعذر إنشاء المسجد في Supabase' },
        { status: 500 }
      );
    }

    const { data: fridge, error: fridgeErr } = await supabaseAdmin
      .from('charity_refrigerators')
      .insert({
        code,
        mosque_id: mosque.id,
        name: refrigeratorName,
        location_description: locationDesc,
        food_available: Boolean(body?.food_available),
        meals_count:
          body?.food_available && body?.meals_count ? Number(body.meals_count) : null,
        food_types: body?.food_types ? String(body.food_types).trim() : null,
        notes: body?.notes ? String(body.notes).trim() : null,
      })
      .select('*')
      .single();

    if (fridgeErr || !fridge) {
      await supabaseAdmin.from('mosques').delete().eq('id', mosque.id);
      return NextResponse.json(
        { success: false, error: fridgeErr?.message || 'تعذر إنشاء ثلاجة المسجد' },
        { status: 500 }
      );
    }

    revalidatePath('/charity');

    return NextResponse.json({ success: true, mosque, refrigerator: fridge });
  } catch {
    return NextResponse.json(
      { success: false, error: 'تعذر معالجة طلب إضافة المسجد' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.isAdmin) {
    return NextResponse.json({ success: false, error: 'صلاحيات المشرف مطلوبة' }, { status: 403 });
  }

  const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
  if (!isConfigured || !supabaseAdmin) {
    return NextResponse.json(
      { success: false, error: 'متغير SUPABASE_SECRET_KEY غير مضبوط على الخادم' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const refrigeratorId = String(body?.refrigerator_id || '');
    if (!refrigeratorId) {
      return NextResponse.json({ success: false, error: 'معرف الثلاجة مطلوب' }, { status: 400 });
    }

    const foodAvailable = Boolean(body?.food_available);
    const { data, error } = await supabaseAdmin
      .from('charity_refrigerators')
      .update({
        food_available: foodAvailable,
        meals_count: foodAvailable && body?.meals_count ? Number(body.meals_count) : null,
        food_types:
          foodAvailable && typeof body?.food_types === 'string' && body.food_types.trim()
            ? body.food_types.trim()
            : null,
        notes:
          typeof body?.notes === 'string' && body.notes.trim() ? body.notes.trim() : null,
        last_updated_at: new Date().toISOString(),
      })
      .eq('id', refrigeratorId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    revalidatePath('/charity');
    return NextResponse.json({ success: true, refrigerator: data });
  } catch {
    return NextResponse.json({ success: false, error: 'تعذر تحديث الحالة' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const admin = await verifyAdminSession();
  if (!admin.isAdmin) {
    return NextResponse.json({ success: false, error: 'صلاحيات المشرف مطلوبة' }, { status: 403 });
  }

  const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
  if (!isConfigured || !supabaseAdmin) {
    return NextResponse.json(
      { success: false, error: 'متغير SUPABASE_SECRET_KEY غير مضبوط على الخادم' },
      { status: 503 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const mosqueId = searchParams.get('mosqueId');
    if (!mosqueId) {
      return NextResponse.json({ success: false, error: 'معرف المسجد مطلوب' }, { status: 400 });
    }

    // Delete assigned Imam auth account first if present
    const { data: assign } = await supabaseAdmin
      .from('mosque_imam_assignments')
      .select('user_id')
      .eq('mosque_id', mosqueId)
      .maybeSingle();

    if (assign?.user_id) {
      await supabaseAdmin.auth.admin.deleteUser(assign.user_id).catch(() => {});
    }

    const { error } = await supabaseAdmin.from('mosques').delete().eq('id', mosqueId);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    revalidatePath('/charity');
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'تعذر حذف المسجد' }, { status: 500 });
  }
}
