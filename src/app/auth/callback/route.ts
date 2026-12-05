import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  // Always use the official production domain over HTTPS to prevent reverse-proxy mismatches
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://wevo.click';

  if (code) {
    const cookieStore = await cookies();
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://qdbcyqusgmqayyswaotp.supabase.co';
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      'sb_publishable_Y-pioxtwjYryBfensuQ9oQ_Gxwwl-f8';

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

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const isSafeRelativePath = next.startsWith('/') && !next.startsWith('//') && !next.includes('\\');
      let destination = `${siteUrl}${isSafeRelativePath ? next : '/'}`;

      // Immediately isolate Imam accounts on server OAuth callback redirect
      if (data?.user) {
        const isImamMetadata = data.user.app_metadata?.role === 'imam';
        let isImamProfile = isImamMetadata;

        if (!isImamProfile) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();
          if (profile?.role === 'imam') {
            isImamProfile = true;
          }
        }

        if (isImamProfile) {
          destination = `${siteUrl}/imam`;
        }
      }

      const response = NextResponse.redirect(destination);
      cookiesToApply.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options);
      });
      return response;
    }
  }

  // Fallback return to home
  return NextResponse.redirect(`${siteUrl}/`);
}
