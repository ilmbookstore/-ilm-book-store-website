-- =============================================================================
-- Ilm Book Store: Customer Reviews Table & RLS Security Policies
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run without duplicates.
-- =============================================================================

-- 1. Create public.reviews table if it does not already exist
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL CHECK (char_length(trim(customer_name)) >= 2 AND char_length(customer_name) <= 100),
  customer_email text NOT NULL CHECK (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' AND char_length(customer_email) <= 160),
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_title text CHECK (review_title IS NULL OR char_length(review_title) <= 160),
  review_message text NOT NULL CHECK (char_length(trim(review_message)) >= 5 AND char_length(review_message) <= 2000),
  book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensure expected columns exist if an earlier reviews table existed
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS rating integer,
  ADD COLUMN IF NOT EXISTS review_title text,
  ADD COLUMN IF NOT EXISTS review_message text,
  ADD COLUMN IF NOT EXISTS book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 2. Performance index for storefront approved & admin pending queries
CREATE INDEX IF NOT EXISTS idx_ilm_reviews_status_featured_created
  ON public.reviews (status, is_featured DESC, created_at DESC);

-- 3. Automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.set_reviews_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_ilm_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_reviews_updated_at();

-- 4. Server-side insert guard: non-admin submissions are always pending & unfeatured
CREATE OR REPLACE FUNCTION public.enforce_public_review_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_active_admin() THEN
    NEW.status := 'pending';
    NEW.is_featured := false;
  END IF;

  NEW.customer_name := trim(NEW.customer_name);
  NEW.customer_email := lower(trim(NEW.customer_email));
  NEW.review_message := trim(NEW.review_message);
  IF NEW.review_title IS NOT NULL THEN
    NEW.review_title := NULLIF(trim(NEW.review_title), '');
  END IF;

  IF NEW.status <> 'approved' THEN
    NEW.is_featured := false;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_reviews_insert_guard ON public.reviews;
CREATE TRIGGER trg_ilm_reviews_insert_guard
  BEFORE INSERT ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_public_review_insert();

-- 5. Enable Row Level Security & locked-down privileges
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.reviews FROM PUBLIC;
GRANT SELECT, INSERT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;

-- Public storefront read policies: ONLY approved reviews visible (customer_email excluded via view below)
DROP POLICY IF EXISTS "ilm_admin_read_all_reviews" ON public.reviews;
CREATE POLICY "ilm_admin_read_all_reviews"
  ON public.reviews
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_public_submit_review" ON public.reviews;
CREATE POLICY "ilm_public_submit_review"
  ON public.reviews
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND is_featured = false
    AND char_length(trim(customer_name)) >= 2
    AND customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND rating BETWEEN 1 AND 5
    AND char_length(trim(review_message)) >= 5
  );

DROP POLICY IF EXISTS "ilm_admin_update_reviews" ON public.reviews;
CREATE POLICY "ilm_admin_update_reviews"
  ON public.reviews
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_reviews" ON public.reviews;
CREATE POLICY "ilm_admin_delete_reviews"
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- Restrictive guards preventing privilege escalation on public.reviews
DROP POLICY IF EXISTS "ilm_guard_reviews_select" ON public.reviews;
CREATE POLICY "ilm_guard_reviews_select"
  ON public.reviews
  AS RESTRICTIVE
  FOR SELECT
  TO anon, authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_reviews_update" ON public.reviews;
CREATE POLICY "ilm_guard_reviews_update"
  ON public.reviews
  AS RESTRICTIVE
  FOR UPDATE
  TO anon, authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_reviews_delete" ON public.reviews;
CREATE POLICY "ilm_guard_reviews_delete"
  ON public.reviews
  AS RESTRICTIVE
  FOR DELETE
  TO anon, authenticated
  USING (public.is_active_admin());

-- 6. Safe public view for approved reviews (never exposes customer_email or pending/rejected rows)
CREATE OR REPLACE VIEW public.approved_reviews AS
SELECT
  id,
  customer_name,
  rating,
  review_title,
  review_message,
  book_id,
  is_featured,
  created_at
FROM public.reviews
WHERE status = 'approved';

REVOKE ALL ON public.approved_reviews FROM PUBLIC;
GRANT SELECT ON public.approved_reviews TO anon, authenticated;
GRANT ALL ON public.approved_reviews TO service_role;
