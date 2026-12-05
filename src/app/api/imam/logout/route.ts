import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { shouldUseSecureCookie, STAFF_COOKIE_NAME } from '@/lib/auth/staff-session';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch {
    // ignore
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(STAFF_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(request),
    path: '/',
    maxAge: 0,
  });
  return response;
}
