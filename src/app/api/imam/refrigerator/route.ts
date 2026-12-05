import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { fetchImamAssignedPortal } from '@/lib/data/charity-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ success: false, error: 'غير مصرح بالدخول' }, { status: 401 });
    }

    const portal = await fetchImamAssignedPortal(supabase, user.id);
    if (!portal) {
      return NextResponse.json(
        { success: false, error: 'هذا الحساب غير مرتبط بثلاجة مسجد' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, portal });
  } catch {
    return NextResponse.json(
      { success: false, error: 'تعذر تحميل بيانات ثلاجة المسجد' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
    }

    const portal = await fetchImamAssignedPortal(supabase, user.id);
    if (!portal) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح لك بتحديث أي ثلاجة مسجد' },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (typeof body?.food_available !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'يرجى تحديد حالة توفر الطعام (متوفر أو غير متوفر)' },
        { status: 400 }
      );
    }

    const foodAvailable = body.food_available;
    let mealsCount: number | null = null;
    if (foodAvailable && body.meals_count !== undefined && body.meals_count !== null && body.meals_count !== '') {
      const parsed = Number(body.meals_count);
      if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
        return NextResponse.json(
          { success: false, error: 'عدد الوجبات يجب أن يكون رقماً صحيحاً موجباً' },
          { status: 400 }
        );
      }
      mealsCount = parsed;
    }

    const foodTypes =
      foodAvailable && typeof body.food_types === 'string' && body.food_types.trim()
        ? body.food_types.trim().slice(0, 300)
        : null;

    const notes =
      typeof body.notes === 'string' && body.notes.trim()
        ? body.notes.trim().slice(0, 500)
        : null;

    // Enforce row-ownership via BOTH explicit .eq() AND Postgres RLS auth.uid() policy
    const { data: updatedRow, error: updateErr } = await supabase
      .from('charity_refrigerators')
      .update({
        food_available: foodAvailable,
        meals_count: mealsCount,
        food_types: foodTypes,
        notes,
        updated_by: user.id,
        last_updated_at: new Date().toISOString(),
      })
      .eq('id', portal.refrigerator.id)
      .eq('mosque_id', portal.mosque.id)
      .select(
        'id, code, name, location_description, food_available, meals_count, food_types, notes, last_updated_at'
      )
      .single();

    if (updateErr || !updatedRow) {
      return NextResponse.json(
        {
          success: false,
          error: updateErr?.message || 'تعذر حفظ التحديث في قاعدة البيانات',
        },
        { status: 403 }
      );
    }

    revalidatePath('/charity');

    return NextResponse.json({
      success: true,
      message: 'تم حفظ التحديث ونشره بنجاح',
      portal: {
        ...portal,
        refrigerator: updatedRow,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'حدث خطأ غير متوقع أثناء حفظ التحديث' },
      { status: 500 }
    );
  }
}
