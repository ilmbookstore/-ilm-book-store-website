-- =============================================================================
-- Ilm Book Store: Hero Trending Books Configuration & RLS Security
-- Non-destructive, idempotent migration. Run in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Create public.hero_trending_books table (exactly 4 hero slots: positions 1..4)
CREATE TABLE IF NOT EXISTS public.hero_trending_books (
  position integer PRIMARY KEY CHECK (position >= 1 AND position <= 4),
  book_id uuid NULL REFERENCES public.books(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid NULL
);

-- Ensure one book cannot occupy multiple hero positions at once,
-- while deferring constraint checks until transaction commit so slot swaps succeed atomically.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_ilm_hero_trending_book_id'
      AND conrelid = 'public.hero_trending_books'::regclass
  ) THEN
    ALTER TABLE public.hero_trending_books
      ADD CONSTRAINT uq_ilm_hero_trending_book_id
      UNIQUE (book_id)
      DEFERRABLE INITIALLY DEFERRED;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ilm_hero_trending_book_id
  ON public.hero_trending_books (book_id);

-- 2. Seed positions 1..4 with NULL (preserves the 4 default hero books until admin customizes)
INSERT INTO public.hero_trending_books (position, book_id)
VALUES
  (1, NULL),
  (2, NULL),
  (3, NULL),
  (4, NULL)
ON CONFLICT (position) DO NOTHING;

-- 3. Automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.set_hero_trending_books_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_hero_trending_books_updated_at ON public.hero_trending_books;
CREATE TRIGGER trg_ilm_hero_trending_books_updated_at
  BEFORE UPDATE ON public.hero_trending_books
  FOR EACH ROW
  EXECUTE FUNCTION public.set_hero_trending_books_updated_at();

-- 4. Enable Row Level Security & locked-down grants
ALTER TABLE public.hero_trending_books ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hero_trending_books FROM PUBLIC;
GRANT SELECT ON public.hero_trending_books TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hero_trending_books TO authenticated;
GRANT ALL ON public.hero_trending_books TO service_role;

-- Public storefront read access (returns only position, book_id, updated_at)
DROP POLICY IF EXISTS "ilm_public_read_hero_trending_books" ON public.hero_trending_books;
CREATE POLICY "ilm_public_read_hero_trending_books"
  ON public.hero_trending_books
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Authorised admin-only write policies
DROP POLICY IF EXISTS "ilm_admin_insert_hero_trending_books" ON public.hero_trending_books;
CREATE POLICY "ilm_admin_insert_hero_trending_books"
  ON public.hero_trending_books
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_update_hero_trending_books" ON public.hero_trending_books;
CREATE POLICY "ilm_admin_update_hero_trending_books"
  ON public.hero_trending_books
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_hero_trending_books" ON public.hero_trending_books;
CREATE POLICY "ilm_admin_delete_hero_trending_books"
  ON public.hero_trending_books
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- Restrictive write guards ensuring anon/non-admin users can never mutate hero slots
DROP POLICY IF EXISTS "ilm_guard_hero_trending_books_insert" ON public.hero_trending_books;
CREATE POLICY "ilm_guard_hero_trending_books_insert"
  ON public.hero_trending_books
  AS RESTRICTIVE
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_hero_trending_books_update" ON public.hero_trending_books;
CREATE POLICY "ilm_guard_hero_trending_books_update"
  ON public.hero_trending_books
  AS RESTRICTIVE
  FOR UPDATE
  TO anon, authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_hero_trending_books_delete" ON public.hero_trending_books;
CREATE POLICY "ilm_guard_hero_trending_books_delete"
  ON public.hero_trending_books
  AS RESTRICTIVE
  FOR DELETE
  TO anon, authenticated
  USING (public.is_active_admin());

-- 5. Atomic RPC for saving all 4 hero positions safely without swap collisions
CREATE OR REPLACE FUNCTION public.save_hero_trending_books(p_slots jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_slot jsonb;
  v_pos integer;
  v_book_id uuid;
  v_seen_positions integer[] := ARRAY[]::integer[];
  v_seen_books uuid[] := ARRAY[]::uuid[];
BEGIN
  IF NOT public.is_active_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Active administrator account required.' USING ERRCODE = '42501';
  END IF;

  IF p_slots IS NULL OR jsonb_typeof(p_slots) <> 'array' OR jsonb_array_length(p_slots) <> 4 THEN
    RAISE EXCEPTION 'Exactly four hero book positions (1 to 4) must be provided.' USING ERRCODE = '22023';
  END IF;

  FOR v_slot IN SELECT * FROM jsonb_array_elements(p_slots)
  LOOP
    v_pos := (v_slot->>'position')::integer;
    IF v_pos IS NULL OR v_pos < 1 OR v_pos > 4 THEN
      RAISE EXCEPTION 'Invalid hero position: %. Expected 1 to 4.', v_pos USING ERRCODE = '22023';
    END IF;
    IF v_pos = ANY(v_seen_positions) THEN
      RAISE EXCEPTION 'Duplicate hero position: %.', v_pos USING ERRCODE = '22023';
    END IF;
    v_seen_positions := array_append(v_seen_positions, v_pos);

    IF v_slot->>'bookId' IS NOT NULL AND trim(v_slot->>'bookId') <> '' THEN
      v_book_id := (v_slot->>'bookId')::uuid;
      IF v_book_id = ANY(v_seen_books) THEN
        RAISE EXCEPTION 'The same book cannot occupy multiple hero positions.' USING ERRCODE = '23505';
      END IF;
      IF NOT EXISTS (SELECT 1 FROM public.books WHERE id = v_book_id) THEN
        RAISE EXCEPTION 'Selected catalogue book does not exist (%).', v_book_id USING ERRCODE = '23503';
      END IF;
      v_seen_books := array_append(v_seen_books, v_book_id);
    ELSE
      v_book_id := NULL;
    END IF;

    INSERT INTO public.hero_trending_books (position, book_id, updated_at, updated_by)
    VALUES (v_pos, v_book_id, now(), auth.uid())
    ON CONFLICT (position) DO UPDATE
      SET book_id = EXCLUDED.book_id,
          updated_at = now(),
          updated_by = auth.uid();
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.save_hero_trending_books(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_hero_trending_books(jsonb) TO authenticated, service_role;
