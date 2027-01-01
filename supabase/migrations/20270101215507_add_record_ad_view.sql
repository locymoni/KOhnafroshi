/*
# Add record_ad_view function

1. Plain-English explanation
   Anyone (including guests) viewing an ad detail page should record a view
   and bump the ad's views counter. This SECURITY DEFINER function does both
   atomically, so the public cannot write to ads directly.

2. New Functions
   - `record_ad_view(p_ad_id uuid)`: inserts a row into ad_views and
     increments ads.views_count. Returns void.

3. Security
   - EXECUTE granted to anon + authenticated; revoked from PUBLIC.
   - No other privilege widened.
*/

CREATE OR REPLACE FUNCTION public.record_ad_view(p_ad_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.ad_views (ad_id) VALUES (p_ad_id);
  UPDATE public.ads SET views_count = views_count + 1 WHERE id = p_ad_id;
$$;

REVOKE EXECUTE ON FUNCTION public.record_ad_view(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_ad_view(uuid) TO anon, authenticated;
