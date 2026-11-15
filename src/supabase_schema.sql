-- ==============================================================================
-- AROMA HOUSE COFFEE — SUPABASE POSTGRESQL DATABASE SCHEMA & RLS SETUP
-- Copy and paste this script into your Supabase Dashboard -> SQL Editor -> Run
-- Pure schema & security setup: all products, categories, orders, and accounts
-- are populated dynamically from the application.
-- ==============================================================================

-- 1. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  display_order INT NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  ingredients TEXT[],
  tasting_notes TEXT[],
  price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  category_id TEXT,
  image_url TEXT,
  roast_level TEXT,
  origin TEXT,
  badge TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 1,
  calories INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  customer_id TEXT,
  customer_role TEXT NOT NULL DEFAULT 'Guest' CHECK (customer_role IN ('Guest', 'Member')),
  is_guest BOOLEAN NOT NULL DEFAULT true,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_type TEXT NOT NULL DEFAULT 'pickup' CHECK (delivery_type IN ('pickup', 'delivery')),
  delivery_address TEXT,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'preparing', 'completed', 'cancelled')),
  special_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_id TEXT;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_role TEXT NOT NULL DEFAULT 'Guest';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tax_rate_percent NUMERIC(6,2);

-- 4. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  size TEXT,
  temperature TEXT,
  special_notes TEXT,
  image_url TEXT
);

-- 5. CUSTOMER MEMBERSHIP ACCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  user_row TEXT NOT NULL DEFAULT 'customer',
  phone TEXT,
  delivery_address TEXT,
  preferred_roast TEXT DEFAULT 'Medium',
  preferred_method TEXT DEFAULT 'Pour-Over',
  loyalty_points INT DEFAULT 100,
  member_tier TEXT DEFAULT 'Atelier Member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS password TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS user_row TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS delivery_address TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS preferred_roast TEXT DEFAULT 'Medium';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS preferred_method TEXT DEFAULT 'Pour-Over';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS loyalty_points INT DEFAULT 100;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS member_tier TEXT DEFAULT 'Atelier Member';

-- 6. ADMIN & STAFF ACCOUNTS TABLE
CREATE TABLE IF NOT EXISTS public.admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  user_row TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS password TEXT;
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'admin';
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS user_row TEXT NOT NULL DEFAULT 'admin';

-- 7. PROFILES TABLE (Unified Directory & Relational Mapping)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'customer',
  user_row TEXT NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. EMAIL NOTIFICATION LOGS TABLE (Resend & Confirmation Audit Trail)
CREATE TABLE IF NOT EXISTS public.email_logs (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  delivery_mode TEXT NOT NULL DEFAULT 'preview',
  status TEXT NOT NULL DEFAULT 'preview',
  trigger_source TEXT NOT NULL DEFAULT 'auto-confirm',
  provider_message_id TEXT,
  error_message TEXT,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_rate_percent NUMERIC(6,2),
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  grand_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  item_count INT NOT NULL DEFAULT 0,
  html_body TEXT NOT NULL,
  text_body TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.email_logs ADD COLUMN IF NOT EXISTS tax_rate_percent NUMERIC(6,2);
CREATE INDEX IF NOT EXISTS email_logs_order_id_idx ON public.email_logs (order_id);
CREATE INDEX IF NOT EXISTS email_logs_sent_at_idx ON public.email_logs (sent_at DESC);

-- Safely migrate pre-existing Supabase starter `profiles` / account tables
DO $$
DECLARE
  pol record;
BEGIN
  -- Drop any existing RLS policies on public.profiles before altering columns
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;

  -- Drop auth.users FK on profiles.id if present so both admins and customers can be indexed cleanly
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND constraint_name = 'profiles_id_fkey'
  ) THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_id_fkey;
  END IF;

  -- Convert profiles.id from uuid to text if it was created as uuid by a starter template
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'id'
      AND data_type = 'uuid'
  ) THEN
    ALTER TABLE public.profiles ALTER COLUMN id DROP DEFAULT;
    ALTER TABLE public.profiles ALTER COLUMN id TYPE TEXT USING id::TEXT;
  END IF;

  -- Ensure unique index on email for upserts across customers, admins, and profiles
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'customers' AND indexdef ILIKE '%UNIQUE%(email)%'
  ) THEN
    CREATE UNIQUE INDEX customers_email_unique_idx ON public.customers (email);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'admins' AND indexdef ILIKE '%UNIQUE%(email)%'
  ) THEN
    CREATE UNIQUE INDEX admins_email_unique_idx ON public.admins (email);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'profiles' AND indexdef ILIKE '%UNIQUE%(email)%'
  ) THEN
    CREATE UNIQUE INDEX profiles_email_unique_idx ON public.profiles (email);
  END IF;

  -- Index orders by email for fast guest-to-member linking
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'orders' AND indexname = 'orders_customer_email_idx'
  ) THEN
    CREATE INDEX orders_customer_email_idx ON public.orders (lower(customer_email));
  END IF;

  -- Backfill any existing guest orders whose email already matches a registered Member
  UPDATE public.orders o
  SET
    customer_id = c.id,
    customer_role = 'Member',
    is_guest = false
  FROM public.customers c
  WHERE lower(o.customer_email) = lower(c.email)
    AND (o.customer_id IS NULL OR o.customer_role <> 'Member' OR o.is_guest = true);
END $$;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_row TEXT NOT NULL DEFAULT 'customer';


-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;

-- Categories Policies
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert categories" ON public.categories;
CREATE POLICY "Allow insert categories" ON public.categories FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update categories" ON public.categories;
CREATE POLICY "Allow update categories" ON public.categories FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete categories" ON public.categories;
CREATE POLICY "Allow delete categories" ON public.categories FOR DELETE USING (true);

-- Products Policies
DROP POLICY IF EXISTS "Public can view available products" ON public.products;
CREATE POLICY "Public can view available products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert products" ON public.products;
CREATE POLICY "Allow insert products" ON public.products FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update products" ON public.products;
CREATE POLICY "Allow update products" ON public.products FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete products" ON public.products;
CREATE POLICY "Allow delete products" ON public.products FOR DELETE USING (true);

-- Orders Policies
DROP POLICY IF EXISTS "Anyone can create an order" ON public.orders;
CREATE POLICY "Anyone can create an order" ON public.orders FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can query orders" ON public.orders;
CREATE POLICY "Public can query orders" ON public.orders FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow update orders" ON public.orders;
CREATE POLICY "Allow update orders" ON public.orders FOR UPDATE USING (true) WITH CHECK (true);

-- Order Items Policies
DROP POLICY IF EXISTS "Anyone can insert order items" ON public.order_items;
CREATE POLICY "Anyone can insert order items" ON public.order_items FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can view order items" ON public.order_items;
CREATE POLICY "Public can view order items" ON public.order_items FOR SELECT USING (true);

-- Customer Membership Accounts Policies
DROP POLICY IF EXISTS "Allow public insert on customers" ON public.customers;
CREATE POLICY "Allow public insert on customers" ON public.customers FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select on customers" ON public.customers;
CREATE POLICY "Allow public select on customers" ON public.customers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public update on customers" ON public.customers;
CREATE POLICY "Allow public update on customers" ON public.customers FOR UPDATE USING (true);

-- Admin Accounts Policies
DROP POLICY IF EXISTS "Public can view admins" ON public.admins;
CREATE POLICY "Public can view admins" ON public.admins FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert admins" ON public.admins;
CREATE POLICY "Allow insert admins" ON public.admins FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update admins" ON public.admins;
CREATE POLICY "Allow update admins" ON public.admins FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete admins" ON public.admins;
CREATE POLICY "Allow delete admins" ON public.admins FOR DELETE USING (true);

-- Profiles Policies
DROP POLICY IF EXISTS "Public can view profiles" ON public.profiles;
CREATE POLICY "Public can view profiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert profiles" ON public.profiles;
CREATE POLICY "Allow insert profiles" ON public.profiles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update profiles" ON public.profiles;
CREATE POLICY "Allow update profiles" ON public.profiles FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete profiles" ON public.profiles;
CREATE POLICY "Allow delete profiles" ON public.profiles FOR DELETE USING (true);

-- Email Notification Logs Policies
DROP POLICY IF EXISTS "Public can view email_logs" ON public.email_logs;
CREATE POLICY "Public can view email_logs" ON public.email_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert email_logs" ON public.email_logs;
CREATE POLICY "Allow insert email_logs" ON public.email_logs FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update email_logs" ON public.email_logs;
CREATE POLICY "Allow update email_logs" ON public.email_logs FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete email_logs" ON public.email_logs;
CREATE POLICY "Allow delete email_logs" ON public.email_logs FOR DELETE USING (true);
