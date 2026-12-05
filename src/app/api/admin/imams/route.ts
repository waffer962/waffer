import { NextResponse } from 'next/server';
import { createSupabaseAdminClient, verifyAdminSession } from '@/lib/auth/staff-session';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await verifyAdminSession();
  if (!admin.isAdmin) {
    return NextResponse.json({ success: false, error: 'صلاحيات المشرف مطلوبة' }, { status: 403 });
  }

  const { client: supabaseAdmin, isConfigured } = createSupabaseAdminClient();
  if (!isConfigured || !supabaseAdmin) {
    return NextResponse.json(
      {
        success: true,
        needsAdminKey: true,
        assignments: [],
      },
      { status: 200 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('mosque_imam_assignments')
    .select('id, user_id, email, full_name, mosque_id, refrigerator_id, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, needsAdminKey: false, assignments: data || [] });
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
          'لإنشاء حسابات الأئمة في Supabase Auth تلقائياً من لوحة الإدارة، يجب إضافة SUPABASE_SECRET_KEY في ملف .env.local / إعدادات الخادم وتطبيق الترحيل SQL في Supabase.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const mosqueId = String(body?.mosque_id || '').trim();
    const fullName = String(body?.full_name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!mosqueId || !fullName || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'جميع الحقول مطلوبة: المسجد، اسم الإمام، البريد الإلكتروني، وكلمة المرور' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: 'صيغة البريد الإلكتروني غير صحيحة' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'يجب أن لا تقل كلمة المرور عن 6 أحرف' },
        { status: 400 }
      );
    }

    // 1. Verify mosque and its refrigerator exist
    const { data: refrigerator, error: fridgeErr } = await supabaseAdmin
      .from('charity_refrigerators')
      .select('id, mosque_id')
      .eq('mosque_id', mosqueId)
      .maybeSingle();

    if (fridgeErr || !refrigerator) {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على ثلاجة مرتبطة بهذا المسجد' },
        { status: 404 }
      );
    }

    // 2. Enforce 1 active Imam per mosque
    const { data: existingAssign } = await supabaseAdmin
      .from('mosque_imam_assignments')
      .select('id')
      .eq('mosque_id', mosqueId)
      .maybeSingle();

    if (existingAssign) {
      return NextResponse.json(
        { success: false, error: 'يوجد حساب إمام مرتبط بهذا المسجد بالفعل. احذف الربط السابق أولاً إذا أردت استبداله.' },
        { status: 409 }
      );
    }

    // 3. Create Supabase Auth user cleanly with role='imam' in app_metadata
    const { data: createdAuth, error: authErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'imam',
      },
      app_metadata: {
        role: 'imam',
        mosque_id: mosqueId,
        refrigerator_id: refrigerator.id,
      },
    });

    if (authErr || !createdAuth?.user) {
      return NextResponse.json(
        {
          success: false,
          error: authErr?.message || 'تعذر إنشاء مستخدم المصادقة في Supabase Auth',
        },
        { status: 400 }
      );
    }

    const userId = createdAuth.user.id;

    // 4. Create Profile with 'imam' role
    const { error: profErr } = await supabaseAdmin.from('profiles').upsert({
      id: userId,
      email,
      full_name: fullName,
      role: 'imam',
      updated_at: new Date().toISOString(),
    });

    if (profErr) {
      await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
      return NextResponse.json({ success: false, error: profErr.message }, { status: 500 });
    }

    // 5. Link Imam <-> Mosque <-> Refrigerator in mosque_imam_assignments
    const { data: assignment, error: assignErr } = await supabaseAdmin
      .from('mosque_imam_assignments')
      .insert({
        user_id: userId,
        email,
        full_name: fullName,
        mosque_id: mosqueId,
        refrigerator_id: refrigerator.id,
        is_active: true,
      })
      .select('id, user_id, email, full_name, mosque_id, refrigerator_id, is_active, created_at')
      .single();

    if (assignErr || !assignment) {
      await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
      return NextResponse.json(
        { success: false, error: assignErr?.message || 'تعذر حفظ ربط حساب الإمام بالمسجد' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      assignment,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء حساب الإمام' },
      { status: 500 }
    );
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
    const assignmentId = searchParams.get('id');
    if (!assignmentId) {
      return NextResponse.json({ success: false, error: 'معرف الربط مطلوب' }, { status: 400 });
    }

    const { data: row } = await supabaseAdmin
      .from('mosque_imam_assignments')
      .select('id, user_id')
      .eq('id', assignmentId)
      .maybeSingle();

    if (!row) {
      return NextResponse.json({ success: false, error: 'السجل غير موجود' }, { status: 404 });
    }

    await supabaseAdmin.from('mosque_imam_assignments').delete().eq('id', assignmentId);
    if (row.user_id) {
      await supabaseAdmin.auth.admin.deleteUser(row.user_id).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'تعذر حذف حساب الإمام' }, { status: 500 });
  }
}
