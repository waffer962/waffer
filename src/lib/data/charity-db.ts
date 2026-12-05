import { createClient as createAnonClient, SupabaseClient } from '@supabase/supabase-js';
import {
  PublicCharityRefrigerator,
  AdminCharityRefrigerator,
  ImamPortalPayload,
} from '@/types/charity';
import { INITIAL_EXAMPLE_REFRIGERATORS } from '@/lib/data/charity-data';
import { createSupabaseAdminClient } from '@/lib/auth/staff-session';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://qdbcyqusgmqayyswaotp.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_Y-pioxtwjYryBfensuQ9oQ_Gxwwl-f8';

interface RawMosqueJoin {
  id: string;
  slug: string;
  name: string;
  governorate: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  is_active: boolean;
}

interface RawRefrigeratorRow {
  id: string;
  code: string;
  mosque_id: string;
  name: string;
  location_description: string;
  food_available: boolean;
  meals_count: number | null;
  food_types: string | null;
  notes: string | null;
  last_updated_at: string;
  mosques: RawMosqueJoin | RawMosqueJoin[] | null;
}

function mapRowToPublicRefrigerator(row: RawRefrigeratorRow): PublicCharityRefrigerator | null {
  const mosque = Array.isArray(row.mosques) ? row.mosques[0] : row.mosques;
  if (!mosque || !mosque.is_active) return null;

  return {
    id: row.id,
    code: row.code,
    mosque_id: mosque.id,
    mosque_name: mosque.name,
    governorate: mosque.governorate,
    area: mosque.area,
    address: mosque.address,
    location_description: row.location_description,
    lat: mosque.lat,
    lng: mosque.lng,
    refrigerator_name: row.name,
    food_available: Boolean(row.food_available),
    meals_count: typeof row.meals_count === 'number' ? row.meals_count : null,
    food_types: row.food_types?.trim() ? row.food_types.trim() : null,
    notes: row.notes?.trim() ? row.notes.trim() : null,
    last_updated_at: row.last_updated_at,
  };
}

/**
 * Fetch public charity refrigerator availability from Supabase.
 * Never selects or returns any Imam email, user ID, or credentials.
 */
export async function fetchPublicMosqueRefrigerators(): Promise<{
  refrigerators: PublicCharityRefrigerator[];
  source: 'supabase' | 'fallback';
}> {
  try {
    const supabase = createAnonClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await supabase
      .from('charity_refrigerators')
      .select(
        `
        id,
        code,
        mosque_id,
        name,
        location_description,
        food_available,
        meals_count,
        food_types,
        notes,
        last_updated_at,
        mosques!inner (
          id,
          slug,
          name,
          governorate,
          area,
          address,
          lat,
          lng,
          is_active
        )
      `
      )
      .order('last_updated_at', { ascending: false });

    if (error) {
      return {
        refrigerators: INITIAL_EXAMPLE_REFRIGERATORS,
        source: 'fallback',
      };
    }

    const mapped = (data as unknown as RawRefrigeratorRow[])
      .map(mapRowToPublicRefrigerator)
      .filter((r): r is PublicCharityRefrigerator => r !== null);

    return {
      refrigerators: mapped.length > 0 ? mapped : [],
      source: 'supabase',
    };
  } catch {
    return {
      refrigerators: INITIAL_EXAMPLE_REFRIGERATORS,
      source: 'fallback',
    };
  }
}

/**
 * Fetch ONLY the authenticated Imam's own mosque and refrigerator (enforced via RLS + user_id filter).
 */
export async function fetchImamAssignedPortal(
  supabase: SupabaseClient,
  userId: string
): Promise<ImamPortalPayload | null> {
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name, email')
    .eq('id', userId)
    .maybeSingle();

  if (!profile || profile.role !== 'imam') {
    return null;
  }

  const { data: assignment, error: assignErr } = await supabase
    .from('mosque_imam_assignments')
    .select('id, user_id, email, full_name, mosque_id, refrigerator_id, is_active')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  if (assignErr || !assignment) {
    return null;
  }

  const { data: mosque } = await supabase
    .from('mosques')
    .select('id, slug, name, governorate, area, address, lat, lng, is_active')
    .eq('id', assignment.mosque_id)
    .maybeSingle();

  const { data: refrigerator } = await supabase
    .from('charity_refrigerators')
    .select(
      'id, code, name, location_description, food_available, meals_count, food_types, notes, last_updated_at'
    )
    .eq('id', assignment.refrigerator_id)
    .eq('mosque_id', assignment.mosque_id)
    .maybeSingle();

  if (!mosque || !refrigerator) {
    return null;
  }

  return {
    imam: {
      user_id: assignment.user_id,
      full_name: assignment.full_name || profile.full_name,
      email: assignment.email,
    },
    mosque,
    refrigerator,
  };
}

/**
 * Admin-only view of all mosques, refrigerators, and their assigned Imam accounts.
 */
export async function fetchAdminMosquesAndImams(): Promise<{
  refrigerators: AdminCharityRefrigerator[];
  source: 'supabase' | 'fallback';
  needsAdminKey: boolean;
}> {
  const { client: adminClient, isConfigured } = createSupabaseAdminClient();
  const db =
    adminClient ||
    createAnonClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

  try {
    const { data: fridgeRows, error } = await db
      .from('charity_refrigerators')
      .select(
        `
        id,
        code,
        mosque_id,
        name,
        location_description,
        food_available,
        meals_count,
        food_types,
        notes,
        last_updated_at,
        mosques (
          id,
          slug,
          name,
          governorate,
          area,
          address,
          lat,
          lng,
          is_active
        )
      `
      )
      .order('created_at', { ascending: true });

    if (error) {
      return {
        refrigerators: INITIAL_EXAMPLE_REFRIGERATORS.map((r) => ({ ...r, imam_assignment: null })),
        source: 'fallback',
        needsAdminKey: !isConfigured,
      };
    }

    let assignments: Array<{
      id: string;
      user_id: string;
      email: string;
      full_name: string;
      mosque_id: string;
      refrigerator_id: string;
      is_active: boolean;
      created_at: string;
    }> = [];

    if (adminClient) {
      const { data: assignRows } = await adminClient
        .from('mosque_imam_assignments')
        .select('id, user_id, email, full_name, mosque_id, refrigerator_id, is_active, created_at');
      if (Array.isArray(assignRows)) {
        assignments = assignRows;
      }
    }

    const mapped = (fridgeRows as unknown as RawRefrigeratorRow[])
      .map((row) => {
        const pub = mapRowToPublicRefrigerator(row);
        if (!pub) return null;
        const matched = assignments.find((a) => a.refrigerator_id === pub.id) || null;
        return {
          ...pub,
          imam_assignment: matched,
        };
      })
      .filter((r): r is AdminCharityRefrigerator => r !== null);

    return {
      refrigerators: mapped,
      source: 'supabase',
      needsAdminKey: !isConfigured,
    };
  } catch {
    return {
      refrigerators: INITIAL_EXAMPLE_REFRIGERATORS.map((r) => ({ ...r, imam_assignment: null })),
      source: 'fallback',
      needsAdminKey: !isConfigured,
    };
  }
}
