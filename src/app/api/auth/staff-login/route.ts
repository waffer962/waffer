import { NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import {
  checkRateLimit,
  constantTimeEquals,
  createSignedStaffToken,
  getClientIp,
  shouldUseSecureCookie,
  STAFF_COOKIE_NAME,
} from '@/lib/auth/staff-session';

interface ConfiguredStaffAccount {
  id: string;
  email: string;
  password: string;
  full_name: string;
  phone: string;
  role: 'admin' | 'staff';
  permissions: string[];
}

function getConfiguredAccounts(): ConfiguredStaffAccount[] {
  const accounts: ConfiguredStaffAccount[] = [];

  const adminEmail = (process.env.WAFFER_ADMIN_EMAIL || 'admin@waffer.jo').trim().toLowerCase();
  const adminPassword = (process.env.WAFFER_ADMIN_PASSWORD || '').trim();
  if (adminPassword.length > 0) {
    accounts.push({
      id: 'usr-admin-1',
      email: adminEmail,
      password: adminPassword,
      full_name: 'المشرف العام (أدمن وفّر)',
      phone: '0790000001',
      role: 'admin',
      permissions: ['all_access', 'edit_all', 'delete_all'],
    });
  }

  const staffEmail = (process.env.WAFFER_STAFF_EMAIL || 'staff@waffer.jo').trim().toLowerCase();
  const staffPassword = (process.env.WAFFER_STAFF_PASSWORD || '').trim();
  if (staffPassword.length > 0) {
    accounts.push({
      id: 'usr-staff-1',
      email: staffEmail,
      password: staffPassword,
      full_name: 'موظف الشكاوى وإدارة الطلبات',
      phone: '0791234567',
      role: 'staff',
      permissions: ['manage_orders', 'manage_complaints', 'contact_customers'],
    });
  }

  return accounts;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cleanEmail = String(body?.email || '').trim().toLowerCase();
    const cleanPassword = String(body?.password || '').trim();

    if (!cleanEmail || !cleanPassword) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور' },
        { status: 400 }
      );
    }

    const rateKey = `staff-login:${getClientIp(request)}:${cleanEmail}`;
    const rate = checkRateLimit(rateKey, 10, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `تم تجاوز عدد المحاولات المسموح بها. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
        },
        { status: 429 }
      );
    }

    // 1. Check server environment-configured Admin/Staff credentials
    const configured = getConfiguredAccounts();
    for (const acc of configured) {
      if (acc.email === cleanEmail && (await constantTimeEquals(acc.password, cleanPassword))) {
        const token = await createSignedStaffToken({
          id: acc.id,
          email: acc.email,
          full_name: acc.full_name,
          role: acc.role,
        });

        const response = NextResponse.json({
          success: true,
          user: {
            id: acc.id,
            email: acc.email,
            full_name: acc.full_name,
            phone: acc.phone,
            role: acc.role,
            permissions: acc.permissions,
          },
        });

        response.cookies.set(STAFF_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: shouldUseSecureCookie(request),
          path: '/',
          maxAge: 60 * 60 * 24,
        });

        return response;
      }
    }

    // 2. Fallback: Authenticate Admin / Staff stored in Supabase Auth
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (supabaseUrl && supabaseKey) {
      const supabase = createSupabaseClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (!authErr && authData?.user) {
        const metaRole = authData.user.app_metadata?.role;
        let resolvedRole = metaRole === 'admin' || metaRole === 'staff' ? metaRole : null;
        let fullName = String(authData.user.user_metadata?.full_name || 'إدارة منصة وفّر');
        let phone = '';

        if (!resolvedRole) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, full_name, phone')
            .eq('id', authData.user.id)
            .maybeSingle();

          if (profile?.role === 'admin' || profile?.role === 'staff') {
            resolvedRole = profile.role;
            fullName = profile.full_name || fullName;
            phone = profile.phone || '';
          }
        }

        if (resolvedRole) {
          const token = await createSignedStaffToken({
            id: authData.user.id,
            email: cleanEmail,
            full_name: fullName,
            role: resolvedRole,
          });

          const permissions =
            resolvedRole === 'admin'
              ? ['all_access', 'edit_all', 'delete_all']
              : ['manage_orders', 'manage_complaints', 'contact_customers'];

          const response = NextResponse.json({
            success: true,
            user: {
              id: authData.user.id,
              email: cleanEmail,
              full_name: fullName,
              phone,
              role: resolvedRole,
              permissions,
            },
          });

          response.cookies.set(STAFF_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: shouldUseSecureCookie(request),
            path: '/',
            maxAge: 60 * 60 * 24,
          });

          return response;
        }
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو ليس لديك صلاحية وصول إدارية',
      },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء المصادقة، يرجى المحاولة لاحقاً' },
      { status: 500 }
    );
  }
}
