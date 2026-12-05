-- ==============================================================================
-- مشروع وفّر (Waffer) - Jordan Food Waste Reduction Platform
-- Supabase Database Schema
-- ==============================================================================

-- 1. Profiles Table (Users: Customers, Store Owners, Admins, Support Staff, Imams)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('customer', 'store_owner', 'admin', 'staff', 'imam')) DEFAULT 'customer',
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Stores Table
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    logo_url TEXT,
    cover_image TEXT,
    governorate TEXT NOT NULL DEFAULT 'عمان', -- عمان، إربد، الزرقاء، العقبة، البلقاء...
    area TEXT NOT NULL, -- الجبيهة، عبدون، صويلح، وسط البلد...
    address TEXT,
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION,
    phone TEXT NOT NULL,
    phone_secondary TEXT,
    store_type TEXT NOT NULL CHECK (store_type IN ('مخبز', 'مطعم', 'وجبات سريعة', 'سوبرماركت', 'حلويات', 'أخرى')) DEFAULT 'مطعم',
    description TEXT,
    working_days TEXT DEFAULT 'يومياً',
    working_hours TEXT DEFAULT '09:00 ص - 11:00 م',
    owner_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')) DEFAULT 'pending',
    is_accepting_orders BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Offers Table (Surplus Food Items)
CREATE TABLE IF NOT EXISTS public.offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    original_price NUMERIC(10, 2) NOT NULL,
    discounted_price NUMERIC(10, 2) NOT NULL,
    quantity_available INT NOT NULL DEFAULT 1,
    initial_quantity INT NOT NULL DEFAULT 1,
    pickup_start TIME NOT NULL DEFAULT '18:00',
    pickup_end TIME NOT NULL DEFAULT '22:00',
    category TEXT NOT NULL DEFAULT 'وجبات جاهزة',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Reservations Table (Orders with Manual Store Approval)
CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code TEXT NOT NULL UNIQUE, -- e.g. WFR-94821
    offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE RESTRICT,
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
    customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    expected_arrival TEXT NOT NULL, -- e.g. "اليوم بين 8:30 و 9:00 مساءً"
    status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled')) DEFAULT 'pending',
    is_large_order BOOLEAN DEFAULT FALSE, -- Auto-flagged if quantity > 50% of available
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    store_id UUID REFERENCES public.stores(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('regular', 'urgent')) DEFAULT 'regular',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Complaints Table
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id UUID REFERENCES public.reservations(id) ON DELETE SET NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    store_id UUID REFERENCES public.stores(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('open', 'investigating', 'resolved', 'closed')) DEFAULT 'open',
    staff_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Staff Permissions Table
CREATE TABLE IF NOT EXISTS public.staff_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    can_manage_complaints BOOLEAN DEFAULT TRUE,
    can_track_orders BOOLEAN DEFAULT TRUE,
    can_view_stats BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Row Level Security (RLS) Enablement & Hardened Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;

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

-- Profiles: users read/update only their own profile; admins read all
CREATE POLICY "Users read own profile and Admins read all" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin_user());
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id AND role IN ('customer', 'store_owner'));
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Stores: public reads approved stores; owners/admins manage stores
CREATE POLICY "Public approved stores are readable" ON public.stores
  FOR SELECT USING (status = 'approved' OR auth.uid() = owner_id OR public.is_admin_user());
CREATE POLICY "Store owners create own stores" ON public.stores
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id OR public.is_admin_user());
CREATE POLICY "Store owners and Admins update stores" ON public.stores
  FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id OR public.is_admin_user())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin_user());

-- Offers: public reads active offers; store owners/admins manage offers
CREATE POLICY "Public active offers are readable" ON public.offers
  FOR SELECT USING (
    is_active = true
    OR public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = offers.store_id AND s.owner_id = auth.uid())
  );
CREATE POLICY "Store owners manage own offers" ON public.offers
  FOR ALL TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = offers.store_id AND s.owner_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = offers.store_id AND s.owner_id = auth.uid())
  );

-- Reservations: authenticated customers insert own reservations; owners/customers/admins read
CREATE POLICY "Customers can see their reservations" ON public.reservations
  FOR SELECT TO authenticated
  USING (
    auth.uid() = customer_id
    OR public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = reservations.store_id AND s.owner_id = auth.uid())
  );
CREATE POLICY "Authenticated customers can insert reservation" ON public.reservations
  FOR INSERT TO authenticated
  WITH CHECK ((customer_id IS NULL OR customer_id = auth.uid()) AND quantity > 0);
CREATE POLICY "Store owners and Admins update reservations" ON public.reservations
  FOR UPDATE TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = reservations.store_id AND s.owner_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.stores s WHERE s.id = reservations.store_id AND s.owner_id = auth.uid())
  );

-- Notifications: users read/update only their own notifications
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user());
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin_user())
  WITH CHECK (auth.uid() = user_id OR public.is_admin_user());

-- Complaints: users create/read their own complaints; staff/admins manage
CREATE POLICY "Users read own complaints" ON public.complaints
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'staff')
  );
CREATE POLICY "Authenticated users file complaints" ON public.complaints
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff and Admins update complaints" ON public.complaints
  FOR UPDATE TO authenticated
  USING (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'staff')
  )
  WITH CHECK (
    public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'staff')
  );

-- Staff Permissions: staff reads own row; admins manage all
CREATE POLICY "Staff read own permissions and Admins manage" ON public.staff_permissions
  FOR SELECT TO authenticated
  USING (auth.uid() = staff_id OR public.is_admin_user());
CREATE POLICY "Admins manage staff permissions" ON public.staff_permissions
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());
