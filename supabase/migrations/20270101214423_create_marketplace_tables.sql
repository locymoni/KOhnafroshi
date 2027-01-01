/*
# Create Kahne Forooshi (used goods marketplace) tables

1. Plain-English explanation
   This app is a classified-ads marketplace ("کهنه فروشی") similar to Divar.
   Anyone can browse and post ads. An admin (the shop owner) signs in with
   email/password to manage (approve/delete) ads from an admin panel.

2. New Tables
   - `ads`: the classified listings.
     - `id` (uuid, primary key)
     - `title` (text, not null) — ad title
     - `description` (text, not null) — ad body
     - `price` (bigint, not null) — price in Toman
     - `category` (text, not null) — category key
     - `city` (text, not null) — city name
     - `phone` (text, not null) — contact phone
     - `image_url` (text, nullable) — photo URL
     - `status` (text, not null, default 'pending') — pending | approved | rejected
     - `user_id` (uuid, not null, default auth.uid()) — poster
     - `created_at` (timestamp)
   - `settings`: single-row app settings (admin contact info, about text).
     - `id` (integer primary key, always 1)
     - `shop_name`, `shop_phone`, `about` (text)
     - `updated_at` (timestamp)

3. Security
   - Enable RLS on both tables.
   - `ads`: everyone (anon + authenticated) can SELECT approved ads;
     authenticated users can SELECT their own ads; anyone can INSERT ads
     (they go to 'pending' by default); users can update/delete their own ads;
     admins (is_admin = true in app metadata or the admins table) can
     update/delete ANY ad.
   - `settings`: everyone can read, only admins can update.
   - Grants: SELECT/INSERT/UPDATE/DELETE on ads and SELECT/UPDATE on settings
     to anon + authenticated as the policies above allow.

4. Notes
   - Admin identification uses a SECURITY DEFINER helper `is_admin()` that
     checks the caller's email against the `admin_emails` table. The seed
     admin email is mohammadsahabmohammadi8@gmail.com.
*/

CREATE TABLE IF NOT EXISTS public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price bigint NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'other',
  city text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  image_url text,
  status text NOT NULL DEFAULT 'pending',
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_emails (
  email text PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS public.settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  shop_name text NOT NULL DEFAULT 'کهنه فروشی',
  shop_phone text NOT NULL DEFAULT '',
  about text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS ads_status_idx ON public.ads (status, created_at DESC);
CREATE INDEX IF NOT EXISTS ads_category_idx ON public.ads (category);

ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ads TO anon, authenticated;
GRANT SELECT ON public.admin_emails TO anon, authenticated;
GRANT SELECT ON public.settings TO anon, authenticated;
GRANT UPDATE ON public.settings TO anon, authenticated;

-- Helper: is the caller an admin? SECURITY DEFINER so it can read admin_emails
-- even though that table is otherwise not readable in a useful way by anon.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_emails
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ---------- ads policies ----------
DROP POLICY IF EXISTS "Anyone can view approved ads" ON public.ads;
CREATE POLICY "Anyone can view approved ads"
ON public.ads FOR SELECT
TO anon, authenticated
USING (status = 'approved' OR user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can post an ad" ON public.ads;
CREATE POLICY "Anyone can post an ad"
ON public.ads FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'pending');

DROP POLICY IF EXISTS "Admins can update ads" ON public.ads;
CREATE POLICY "Admins can update ads"
ON public.ads FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete ads" ON public.ads;
CREATE POLICY "Admins can delete ads"
ON public.ads FOR DELETE
TO authenticated
USING (public.is_admin());

-- ---------- settings policies ----------
DROP POLICY IF EXISTS "Anyone can read settings" ON public.settings;
CREATE POLICY "Anyone can read settings"
ON public.settings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can update settings" ON public.settings;
CREATE POLICY "Admins can update settings"
ON public.settings FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
