-- ==============================================================================
-- Waffer (وفّر) - Mosque Charity Refrigerator Management System
-- Manual Imam-Managed Food Availability Schema + Strict Row Level Security (RLS)
-- ==============================================================================

-- 1. Extend public.profiles role CHECK constraint to allow 'imam' role
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT conname INTO constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.profiles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%role%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('customer', 'store_owner', 'admin', 'staff', 'imam'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT;

-- Prevent non-admin authenticated users from escalating their own role via client writes
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
      IF TG_OP = 'INSERT' AND NEW.role NOT IN ('customer', 'store_owner') THEN
        RAISE EXCEPTION 'Unauthorized role assignment';
      END IF;
      IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role AND NEW.role NOT IN ('customer', 'store_owner') THEN
        RAISE EXCEPTION 'Unauthorized role modification';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Security Helper Functions (defined before RLS policies to prevent recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Lock down profiles RLS so users only read/write their own profile (drops legacy open SELECT policy)
DROP POLICY IF EXISTS "Public profiles are readable" ON public.profiles;
DROP POLICY IF EXISTS "Users read own profile and Admins read all" ON public.profiles;
CREATE POLICY "Users read own profile and Admins read all" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin_user());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id AND role IN ('customer', 'store_owner'));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Harden existing core platform RLS policies against always-true / no-policy alerts
DO $$
BEGIN
  IF to_regclass('public.reservations') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Anyone can insert reservation" ON public.reservations;
    DROP POLICY IF EXISTS "Authenticated customers can insert reservation" ON public.reservations;
    CREATE POLICY "Authenticated customers can insert reservation" ON public.reservations
      FOR INSERT TO authenticated
      WITH CHECK ((customer_id IS NULL OR customer_id = auth.uid()) AND quantity > 0);
  END IF;

  IF to_regclass('public.notifications') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
    CREATE POLICY "Users read own notifications" ON public.notifications
      FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF to_regclass('public.complaints') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Users read own complaints" ON public.complaints;
    CREATE POLICY "Users read own complaints" ON public.complaints
      FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
    DROP POLICY IF EXISTS "Authenticated users file complaints" ON public.complaints;
    CREATE POLICY "Authenticated users file complaints" ON public.complaints
      FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF to_regclass('public.staff_permissions') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Staff read own permissions" ON public.staff_permissions;
    CREATE POLICY "Staff read own permissions" ON public.staff_permissions
      FOR SELECT TO authenticated
      USING (auth.uid() = staff_id);
  END IF;
END $$;

-- 2. Security Helper Functions
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- 3. Mosques Table
CREATE TABLE IF NOT EXISTS public.mosques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  governorate TEXT NOT NULL DEFAULT 'عمان',
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Charity Refrigerators Table (1 refrigerator linked cleanly per mosque)
CREATE TABLE IF NOT EXISTS public.charity_refrigerators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  mosque_id UUID NOT NULL UNIQUE REFERENCES public.mosques(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location_description TEXT NOT NULL,
  food_available BOOLEAN NOT NULL DEFAULT FALSE,
  meals_count INTEGER NULL CHECK (meals_count IS NULL OR meals_count >= 0),
  food_types TEXT NULL,
  notes TEXT NULL,
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Imam Assignments Table (Admin-created 1-to-1 binding: Imam User <-> Mosque <-> Refrigerator)
CREATE TABLE IF NOT EXISTS public.mosque_imam_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  mosque_id UUID NOT NULL UNIQUE REFERENCES public.mosques(id) ON DELETE CASCADE,
  refrigerator_id UUID NOT NULL UNIQUE REFERENCES public.charity_refrigerators(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Refrigerator Update Audit Logs Table (Timestamps every update)
CREATE TABLE IF NOT EXISTS public.refrigerator_update_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refrigerator_id UUID NOT NULL REFERENCES public.charity_refrigerators(id) ON DELETE CASCADE,
  mosque_id UUID NOT NULL REFERENCES public.mosques(id) ON DELETE CASCADE,
  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  food_available BOOLEAN NOT NULL,
  meals_count INTEGER NULL,
  food_types TEXT NULL,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Database Triggers: Guard Immutable Columns for Imams + Log Every Update Timestamp
CREATE OR REPLACE FUNCTION public.guard_imam_refrigerator_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_user() THEN
    -- Imams can ONLY update availability fields, never mosque/refrigerator identity
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.code IS DISTINCT FROM OLD.code
      OR NEW.mosque_id IS DISTINCT FROM OLD.mosque_id
      OR NEW.name IS DISTINCT FROM OLD.name
      OR NEW.location_description IS DISTINCT FROM OLD.location_description THEN
      RAISE EXCEPTION 'Imams cannot modify refrigerator metadata or mosque assignment';
    END IF;
    NEW.updated_by := auth.uid();
  END IF;

  NEW.last_updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_imam_refrigerator_update ON public.charity_refrigerators;
CREATE TRIGGER trg_guard_imam_refrigerator_update
  BEFORE UPDATE ON public.charity_refrigerators
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_imam_refrigerator_update();

CREATE OR REPLACE FUNCTION public.log_refrigerator_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.refrigerator_update_logs (
    refrigerator_id,
    mosque_id,
    updated_by,
    food_available,
    meals_count,
    food_types,
    notes
  )
  VALUES (
    NEW.id,
    NEW.mosque_id,
    NEW.updated_by,
    NEW.food_available,
    NEW.meals_count,
    NEW.food_types,
    NEW.notes
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_refrigerator_status_change ON public.charity_refrigerators;
CREATE TRIGGER trg_log_refrigerator_status_change
  AFTER INSERT OR UPDATE ON public.charity_refrigerators
  FOR EACH ROW
  EXECUTE FUNCTION public.log_refrigerator_status_change();

-- 8. Enable Row Level Security (RLS) on All Tables
ALTER TABLE public.mosques ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.charity_refrigerators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mosque_imam_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refrigerator_update_logs ENABLE ROW LEVEL SECURITY;

-- 9. Strict Row Level Security Policies

-- Mosques: Public visitors read active mosques; Imams read ONLY their assigned mosque; Admins manage all.
DROP POLICY IF EXISTS "Public and non-imam users can view active mosques" ON public.mosques;
CREATE POLICY "Public and non-imam users can view active mosques" ON public.mosques
  FOR SELECT
  USING (
    public.is_admin_user()
    OR (
      is_active = TRUE
      AND COALESCE(public.current_user_role(), 'anon') <> 'imam'
    )
    OR EXISTS (
      SELECT 1 FROM public.mosque_imam_assignments a
      WHERE a.user_id = auth.uid()
        AND a.is_active = TRUE
        AND a.mosque_id = mosques.id
    )
  );

DROP POLICY IF EXISTS "Admins manage mosques" ON public.mosques;
CREATE POLICY "Admins manage mosques" ON public.mosques
  FOR ALL
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Charity Refrigerators:
-- Public/customers read active refrigerators; Imams can read & update ONLY their assigned refrigerator!
DROP POLICY IF EXISTS "Public and authorized users can read refrigerators" ON public.charity_refrigerators;
CREATE POLICY "Public and authorized users can read refrigerators" ON public.charity_refrigerators
  FOR SELECT
  USING (
    public.is_admin_user()
    OR (
      COALESCE(public.current_user_role(), 'anon') <> 'imam'
      AND EXISTS (
        SELECT 1 FROM public.mosques m
        WHERE m.id = charity_refrigerators.mosque_id AND m.is_active = TRUE
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.mosque_imam_assignments a
      WHERE a.user_id = auth.uid()
        AND a.is_active = TRUE
        AND a.refrigerator_id = charity_refrigerators.id
        AND a.mosque_id = charity_refrigerators.mosque_id
    )
  );

DROP POLICY IF EXISTS "Assigned Imam can update own refrigerator" ON public.charity_refrigerators;
CREATE POLICY "Assigned Imam can update own refrigerator" ON public.charity_refrigerators
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user()
    OR (
      public.current_user_role() = 'imam'
      AND EXISTS (
        SELECT 1 FROM public.mosque_imam_assignments a
        WHERE a.user_id = auth.uid()
          AND a.is_active = TRUE
          AND a.refrigerator_id = charity_refrigerators.id
          AND a.mosque_id = charity_refrigerators.mosque_id
      )
    )
  )
  WITH CHECK (
    public.is_admin_user()
    OR (
      public.current_user_role() = 'imam'
      AND EXISTS (
        SELECT 1 FROM public.mosque_imam_assignments a
        WHERE a.user_id = auth.uid()
          AND a.is_active = TRUE
          AND a.refrigerator_id = charity_refrigerators.id
          AND a.mosque_id = charity_refrigerators.mosque_id
      )
    )
  );

DROP POLICY IF EXISTS "Admins can insert or delete refrigerators" ON public.charity_refrigerators;
CREATE POLICY "Admins can insert or delete refrigerators" ON public.charity_refrigerators
  FOR INSERT
  WITH CHECK (public.is_admin_user());

DROP POLICY IF EXISTS "Admins can delete refrigerators" ON public.charity_refrigerators;
CREATE POLICY "Admins can delete refrigerators" ON public.charity_refrigerators
  FOR DELETE
  USING (public.is_admin_user());

-- Mosque Imam Assignments: NEVER readable by public/anon or other imams!
DROP POLICY IF EXISTS "Imam reads own assignment and Admin reads all" ON public.mosque_imam_assignments;
CREATE POLICY "Imam reads own assignment and Admin reads all" ON public.mosque_imam_assignments
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "Only Admin manages imam assignments" ON public.mosque_imam_assignments;
CREATE POLICY "Only Admin manages imam assignments" ON public.mosque_imam_assignments
  FOR ALL
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Update Logs: Imam sees ONLY logs for their assigned refrigerator; Admin sees all.
DROP POLICY IF EXISTS "Imam reads own refrigerator logs and Admin reads all" ON public.refrigerator_update_logs;
CREATE POLICY "Imam reads own refrigerator logs and Admin reads all" ON public.refrigerator_update_logs
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (
      SELECT 1 FROM public.mosque_imam_assignments a
      WHERE a.user_id = auth.uid()
        AND a.is_active = TRUE
        AND a.refrigerator_id = refrigerator_update_logs.refrigerator_id
    )
  );

-- 10. Initial Example Seeds: Two Mosques + Their Refrigerators (Al-Noor & Al-Farooq)
INSERT INTO public.mosques (slug, name, governorate, area, address, lat, lng, is_active)
VALUES
  (
    'al-noor-mosque',
    'مسجد النور',
    'عمان',
    'العبدلي',
    'بجانب المدخل الرئيسي لمسجد النور، العبدلي، عمان',
    31.9632,
    35.9102,
    TRUE
  ),
  (
    'al-farooq-mosque',
    'مسجد الفاروق عمر بن الخطاب',
    'عمان',
    'الجبيهة',
    'شارع ياجوز، بجوار البوابة الشرقية لمسجد الفاروق، الجبيهة، عمان',
    32.0225,
    35.8712,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.charity_refrigerators (
  code,
  mosque_id,
  name,
  location_description,
  food_available,
  meals_count,
  food_types,
  notes
)
SELECT
  v.code,
  m.id,
  v.fridge_name,
  v.location_desc,
  FALSE,
  NULL,
  NULL,
  NULL
FROM (
  VALUES
    (
      'al-noor-mosque',
      'FRIDGE-ALNOOR-001',
      'ثلاجة خير مسجد النور',
      'الساحة الخارجية بجوار المدخل الرئيسي لمسجد النور'
    ),
    (
      'al-farooq-mosque',
      'FRIDGE-ALFAROOQ-002',
      'ثلاجة خير مسجد الفاروق',
      'المدخل الشرقي للساحة الخارجية لمسجد الفاروق'
    )
) AS v(slug, code, fridge_name, location_desc)
JOIN public.mosques m ON m.slug = v.slug
ON CONFLICT (code) DO NOTHING;
