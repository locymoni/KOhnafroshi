/*
# V3: image uploads, seller follows, ad reports, featured ads, chat images

1. Plain-English explanation
   Upgrades the marketplace toward a production platform:
   - Real image uploads (multiple images per ad) via Supabase Storage.
   - Users can follow sellers and report ads for abuse.
   - Admins can feature (highlight) ads.
   - Chat messages support images and message status.

2. New Tables
   - `follows`: follower -> seller (PK (follower_id, seller_id)).
   - `reports`: ad abuse reports (reporter_id, ad_id, reason, status).

3. Modified Tables (additive only, no data loss)
   - `ads`: `images` jsonb (array of storage URLs, ordered), `is_featured`
     boolean default false (set by admin).
   - `messages`: `image_url` text null (chat photo), `seen_at` timestamptz null
     (delivered/seen state beyond is_read).

4. Storage
   - New PUBLIC bucket `ad-images` (anyone can GET/READ the image URLs so
     approved ads display; upload restricted to signed-in users; each user
     only deletes their own files by path prefix user_id/).
   - New bucket `chat-images` (public read; authenticated upload; own delete).
     Policies are created with a DO block since CREATE POLICY on storage
     buckets is per-bucket.

5. Security
   - RLS on follows + reports.
   - follows: anyone authenticated reads; owner manages own rows.
   - reports: reporters insert & read own; admins read/update all.
   - ads UPDATE policy stays: owner or admin (featured toggling covered).
   - messages SELECT already limited to participants/admins.
   - Grants: follows/reports to authenticated; messages now needs UPDATE on
     rows the user receives (mark seen) — scoped by a new policy.

6. Notes
   - Existing image_url column is kept and still used as fallback/cover.
*/

-- ---------- new columns ----------
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS seen_at timestamptz;

-- ---------- new tables ----------
CREATE TABLE IF NOT EXISTS public.follows (
  follower_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, seller_id)
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  ad_id uuid NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open', -- open | resolved
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS follows_seller_idx ON public.follows (seller_id);
CREATE INDEX IF NOT EXISTS reports_status_idx ON public.reports (status, created_at DESC);

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ---------- follows policies ----------
DROP POLICY IF EXISTS "Users can read follows" ON public.follows;
CREATE POLICY "Users can read follows"
ON public.follows FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can follow sellers" ON public.follows;
CREATE POLICY "Users can follow sellers"
ON public.follows FOR INSERT
TO authenticated
WITH CHECK (follower_id = auth.uid() AND follower_id <> seller_id AND NOT public.is_banned());

DROP POLICY IF EXISTS "Users can unfollow" ON public.follows;
CREATE POLICY "Users can unfollow"
ON public.follows FOR DELETE
TO authenticated
USING (follower_id = auth.uid());

-- ---------- reports policies ----------
DROP POLICY IF EXISTS "Users can read own reports" ON public.reports;
CREATE POLICY "Users can read own reports"
ON public.reports FOR SELECT
TO authenticated
USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users can report ads" ON public.reports;
CREATE POLICY "Users can report ads"
ON public.reports FOR INSERT
TO authenticated
WITH CHECK (reporter_id = auth.uid() AND NOT public.is_banned());

DROP POLICY IF EXISTS "Admins can resolve reports" ON public.reports;
CREATE POLICY "Admins can resolve reports"
ON public.reports FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ---------- messages: receivers mark seen ----------
DROP POLICY IF EXISTS "Receivers can mark seen" ON public.messages;
CREATE POLICY "Receivers can mark seen"
ON public.messages FOR UPDATE
TO authenticated
USING (receiver_id = auth.uid())
WITH CHECK (receiver_id = auth.uid());

-- ---------- grants ----------
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;

-- ---------- storage buckets ----------
INSERT INTO storage.buckets (id, name, public)
VALUES ('ad-images', 'ad-images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  -- public read of ad images
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Public read ad-images'
  ) THEN
    CREATE POLICY "Public read ad-images" ON storage.objects
    FOR SELECT TO anon, authenticated USING (bucket_id = 'ad-images');
  END IF;

  -- authenticated upload into ad-images under their own folder
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Auth upload ad-images'
  ) THEN
    CREATE POLICY "Auth upload ad-images" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ad-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  -- owner delete in ad-images
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Owner delete ad-images'
  ) THEN
    CREATE POLICY "Owner delete ad-images" ON storage.objects
    FOR DELETE TO authenticated USING (bucket_id = 'ad-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  -- public read of chat images
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Public read chat-images'
  ) THEN
    CREATE POLICY "Public read chat-images" ON storage.objects
    FOR SELECT TO anon, authenticated USING (bucket_id = 'chat-images');
  END IF;

  -- authenticated upload into chat-images under own folder
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Auth upload chat-images'
  ) THEN
    CREATE POLICY "Auth upload chat-images" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'chat-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;

  -- owner delete in chat-images
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'Owner delete chat-images'
  ) THEN
    CREATE POLICY "Owner delete chat-images" ON storage.objects
    FOR DELETE TO authenticated USING (bucket_id = 'chat-images' AND (storage.foldername(name))[1] = auth.uid()::text);
  END IF;
END $$;
