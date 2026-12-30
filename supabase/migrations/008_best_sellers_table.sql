-- =============================================================================
-- Ilm Book Store: Best Sellers Collection Table & RLS Security Policies
-- Non-destructive, idempotent migration. Run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Create public.best_sellers table referencing public.books
CREATE TABLE IF NOT EXISTS public.best_sellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL UNIQUE REFERENCES public.books(id) ON DELETE CASCADE,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast active Best Sellers queries ordered by display_order
CREATE INDEX IF NOT EXISTS idx_ilm_best_sellers_active_order
  ON public.best_sellers (is_active, display_order ASC, created_at ASC);

-- 2. Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_best_sellers_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_best_sellers_updated_at ON public.best_sellers;
CREATE TRIGGER trg_ilm_best_sellers_updated_at
  BEFORE UPDATE ON public.best_sellers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_best_sellers_updated_at();

-- 3. Enable Row Level Security & locked-down privileges
ALTER TABLE public.best_sellers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.best_sellers FROM PUBLIC;
GRANT SELECT ON public.best_sellers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.best_sellers TO authenticated;
GRANT ALL ON public.best_sellers TO service_role;

-- Public visitors can ONLY read active Best Sellers; active admins can view all
DROP POLICY IF EXISTS "ilm_public_read_active_best_sellers" ON public.best_sellers;
CREATE POLICY "ilm_public_read_active_best_sellers"
  ON public.best_sellers
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_active_admin());

-- Only active admins can insert, update, or delete Best Sellers
DROP POLICY IF EXISTS "ilm_admin_insert_best_sellers" ON public.best_sellers;
CREATE POLICY "ilm_admin_insert_best_sellers"
  ON public.best_sellers
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_update_best_sellers" ON public.best_sellers;
CREATE POLICY "ilm_admin_update_best_sellers"
  ON public.best_sellers
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_best_sellers" ON public.best_sellers;
CREATE POLICY "ilm_admin_delete_best_sellers"
  ON public.best_sellers
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- Restrictive guards preventing anon/non-admin writes
DROP POLICY IF EXISTS "ilm_guard_best_sellers_insert" ON public.best_sellers;
CREATE POLICY "ilm_guard_best_sellers_insert"
  ON public.best_sellers
  AS RESTRICTIVE
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_best_sellers_update" ON public.best_sellers;
CREATE POLICY "ilm_guard_best_sellers_update"
  ON public.best_sellers
  AS RESTRICTIVE
  FOR UPDATE
  TO anon, authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_best_sellers_delete" ON public.best_sellers;
CREATE POLICY "ilm_guard_best_sellers_delete"
  ON public.best_sellers
  AS RESTRICTIVE
  FOR DELETE
  TO anon, authenticated
  USING (public.is_active_admin());
