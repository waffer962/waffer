import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { fetchImamAssignedPortal } from '@/lib/data/charity-db';
import { ImamRefrigeratorConsole } from '@/components/charity/ImamRefrigeratorConsole';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'إدارة ثلاجة الخير بالمسجد | وفّر',
  description: 'بوابة إمام المسجد لتحديث حالة توفر الطعام في ثلاجة الخير.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ImamPage() {
  let authState: 'unauthenticated' | 'forbidden' | 'imam' = 'unauthenticated';
  let initialPortal = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const portal = await fetchImamAssignedPortal(supabase, user.id);
      if (portal) {
        authState = 'imam';
        initialPortal = portal;
      } else {
        authState = 'forbidden';
      }
    }
  } catch {
    authState = 'unauthenticated';
  }

  return (
    <ImamRefrigeratorConsole
      authState={authState}
      initialPortal={initialPortal}
    />
  );
}
