import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { fetchImamAssignedPortal } from '@/lib/data/charity-db';
import {
  checkRateLimit,
  getClientIp,
  shouldUseSecureCookie,
  STAFF_COOKIE_NAME,
} from '@/lib/auth/staff-session';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور المخصصة للإمام' },
        { status: 400 }
      );
    }

    const rateKey = `imam-login:${getClientIp(request)}:${email}`;
    const rate = checkRateLimit(rateKey, 10, 5 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `تم تجاوز عدد محاولات الدخول المسموح بها. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
        },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { success: false, error: 'إعدادات خادم المصادقة غير مكتملة' },
        { status: 503 }
      );
    }

    const cookiesToApply: Array<{ name: string; value: string; options: Record<string, unknown> }> =
      [];

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            cookiesToApply.push({ name, value, options: options as Record<string, unknown> });
          });
        },
      },
    });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data?.user) {
      return NextResponse.json(
        { success: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
        { status: 401 }
      );
    }

    const portal = await fetchImamAssignedPortal(supabase, data.user.id);
    if (!portal) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          error: 'هذا الحساب غير مصرح له بالدخول كبوابة إمام أو غير مرتبط بمسجد مفعل',
        },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      success: true,
      redirectTo: '/imam',
      portal,
    });

    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
    response.cookies.set(STAFF_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: shouldUseSecureCookie(request),
      path: '/',
      maxAge: 0,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'تعذر إتمام تسجيل الدخول حالياً' },
      { status: 500 }
    );
  }
}
