import { cookies } from 'next/headers';
import { createClient as createSupabaseAdminSdk } from '@supabase/supabase-js';
import { createClient as createServerSupabaseClient } from '@/lib/supabase/server';

export const STAFF_COOKIE_NAME = 'waffer_staff_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface StaffSessionPayload {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'staff';
  exp: number;
}

const globalForRuntime = globalThis as unknown as {
  __wafferEphemeralSecret?: string;
  __wafferRateLimits?: Map<string, { count: number; resetAt: number }>;
};

function getSigningSecret(): string {
  const configured =
    process.env.WAFFER_SESSION_SECRET ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  if (!globalForRuntime.__wafferEphemeralSecret) {
    globalForRuntime.__wafferEphemeralSecret = crypto.randomUUID() + crypto.randomUUID();
  }
  return globalForRuntime.__wafferEphemeralSecret;
}

function toBase64Url(input: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : input instanceof Uint8Array
      ? input
      : new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function constantTimeEquals(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = a.length === b.length ? 0 : 1;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export function shouldUseSecureCookie(request?: Request): boolean {
  if (!request) {
    return process.env.NODE_ENV === 'production';
  }
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) {
    return proto.split(',')[0].trim() === 'https';
  }
  try {
    const url = new URL(request.url);
    if (url.protocol === 'https:') return true;
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return false;
  } catch {
    // fallback
  }
  return process.env.NODE_ENV === 'production';
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim().slice(0, 64);
  }
  return 'unknown';
}

export function checkRateLimit(
  bucketKey: string,
  maxAttempts = 10,
  windowMs = 5 * 60 * 1000
): { allowed: boolean; retryAfterSeconds: number } {
  if (!globalForRuntime.__wafferRateLimits) {
    globalForRuntime.__wafferRateLimits = new Map();
  }
  const store = globalForRuntime.__wafferRateLimits;
  const now = Date.now();

  if (store.size > 500) {
    for (const [k, v] of store.entries()) {
      if (v.resetAt <= now) {
        store.delete(k);
      }
    }
  }

  const current = store.get(bucketKey);
  if (!current || current.resetAt <= now) {
    store.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (current.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

async function signValue(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getSigningSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return toBase64Url(sig);
}

export async function createSignedStaffToken(
  user: Omit<StaffSessionPayload, 'exp'>
): Promise<string> {
  const payload: StaffSessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = await signValue(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export async function verifySignedStaffToken(
  token?: string | null
): Promise<StaffSessionPayload | null> {
  if (!token || !token.includes('.')) return null;
  try {
    const [encodedPayload, providedSig] = token.split('.', 2);
    if (!encodedPayload || !providedSig) return null;

    const expectedSig = await signValue(encodedPayload);
    if (providedSig.length !== expectedSig.length) return null;

    let diff = 0;
    for (let i = 0; i < expectedSig.length; i++) {
      diff |= expectedSig.charCodeAt(i) ^ providedSig.charCodeAt(i);
    }
    if (diff !== 0) return null;

    const decoded = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(decoded) as StaffSessionPayload;
    if (!parsed?.role || !parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey || secretKey.includes('your_secret_key_here')) {
    return { client: null, isConfigured: false as const };
  }

  const client = createSupabaseAdminSdk(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return { client, isConfigured: true as const };
}

async function verifyPrivilegedSession(allowedRoles: ReadonlyArray<'admin' | 'staff'>): Promise<{
  authorized: boolean;
  role?: 'admin' | 'staff';
  userId?: string;
  email?: string;
}> {
  const cookieStore = await cookies();
  const staffCookie = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  const staffSession = await verifySignedStaffToken(staffCookie);
  if (staffSession && allowedRoles.includes(staffSession.role)) {
    return {
      authorized: true,
      role: staffSession.role,
      userId: staffSession.id,
      email: staffSession.email,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { authorized: false };

    const metaRole = user.app_metadata?.role;
    if (metaRole && allowedRoles.includes(metaRole)) {
      return {
        authorized: true,
        role: metaRole,
        userId: user.id,
        email: user.email,
      };
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role && allowedRoles.includes(profile.role as 'admin' | 'staff')) {
      return {
        authorized: true,
        role: profile.role as 'admin' | 'staff',
        userId: user.id,
        email: user.email,
      };
    }
  } catch {
    // ignore auth failure
  }

  return { authorized: false };
}

export async function verifyAdminSession(): Promise<{
  isAdmin: boolean;
  adminId?: string;
  adminEmail?: string;
}> {
  const result = await verifyPrivilegedSession(['admin']);
  return {
    isAdmin: result.authorized,
    adminId: result.userId,
    adminEmail: result.email,
  };
}

export async function verifyStaffOrAdminSession(): Promise<{
  authorized: boolean;
  role?: 'admin' | 'staff';
  userId?: string;
  email?: string;
}> {
  return verifyPrivilegedSession(['admin', 'staff']);
}
