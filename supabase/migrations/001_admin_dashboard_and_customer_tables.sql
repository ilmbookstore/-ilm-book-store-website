-- =============================================================================
-- Ilm Book Store: Complete Hardened & Non-Destructive Supabase Migration
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run without duplicates.
-- =============================================================================

-- 0. Audit existing RLS state & non-ilm policies (non-destructive)
DO $$
DECLARE
  tbl record;
  pol record;
BEGIN
  FOR tbl IN
    SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname IN ('books', 'categories', 'customers', 'orders', 'order_items', 'admin_users')
      AND c.relkind = 'r'
  LOOP
    RAISE NOTICE '[AUDIT] public.% | RLS enabled: %', tbl.table_name, tbl.rls_enabled;
  END LOOP;

  FOR pol IN
    SELECT schemaname, tablename, policyname, permissive, cmd, roles, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('books', 'categories', 'customers', 'orders', 'order_items', 'admin_users')
      AND policyname NOT LIKE 'ilm_%'
    ORDER BY tablename, policyname
  LOOP
    RAISE NOTICE '[EXISTING POLICY] %.% -> "%" (% | % | roles=%) | USING: % | WITH CHECK: %',
      pol.schemaname, pol.tablename, pol.policyname, pol.permissive, pol.cmd,
      pol.roles, COALESCE(pol.qual, '<none>'), COALESCE(pol.with_check, '<none>');

    IF pol.permissive = 'PERMISSIVE' AND (pol.qual = 'true' OR pol.with_check = 'true') THEN
      RAISE WARNING '[CONFLICT] Permissive policy "%" on public.% allows (true). Drop manually if unintended: DROP POLICY IF EXISTS % ON public.%;',
        pol.policyname, pol.tablename, quote_ident(pol.policyname), quote_ident(pol.tablename);
    END IF;
  END LOOP;
END $$;

-- 1. Non-destructive extensions to books & safe unique identity indexes
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_new_arrival boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS new_arrival_order integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.admin_users GROUP BY user_id HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_admin_users_user_id ON public.admin_users (user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.customers WHERE auth_user_id IS NOT NULL GROUP BY auth_user_id HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_customers_auth_user_id ON public.customers (auth_user_id) WHERE auth_user_id IS NOT NULL;
  END IF;
END $$;

-- 2. Seed four starter categories without duplicates or requiring UNIQUE(slug)
INSERT INTO public.categories (name, slug, description, is_active)
SELECT v.name, v.slug, v.description, true
FROM (
  VALUES
    ('Children Islamic Books', 'children-islamic-books', 'Stories, activities, and Islamic learning for young readers.'),
    ('Prophets Stories', 'prophets-stories', 'Authentic stories of the Prophets for families and students.'),
    ('Quran Tafseer', 'quran-tafseer', 'Translations and scholarly commentaries on the Noble Quran.'),
    ('Urdu Novels', 'urdu-novels', 'Classic and contemporary Urdu Islamic fiction and literature.')
) AS v(name, slug, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.categories c
  WHERE lower(c.slug) = v.slug OR lower(trim(c.name)) = lower(v.name)
);

-- 3. Storefront config, wishlists, and cart_items tables
CREATE TABLE IF NOT EXISTS public.store_config (
  id text PRIMARY KEY DEFAULT 'main',
  announcements jsonb NOT NULL DEFAULT '["Delivery Across India — Free Shipping on Orders Above ₹999"]'::jsonb,
  cod_enabled boolean NOT NULL DEFAULT true,
  free_shipping_threshold numeric NOT NULL DEFAULT 999 CHECK (free_shipping_threshold >= 0),
  shipping_fee numeric NOT NULL DEFAULT 79 CHECK (shipping_fee >= 0),
  whatsapp_number text NOT NULL DEFAULT '919211583150',
  store_email text NOT NULL DEFAULT 'care@ilmbookstore.in',
  show_new_arrivals boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_config
  ADD COLUMN IF NOT EXISTS shipping_fee numeric NOT NULL DEFAULT 79 CHECK (shipping_fee >= 0);

INSERT INTO public.store_config (id) VALUES ('main') ON CONFLICT (id) DO NOTHING;
UPDATE public.store_config
SET whatsapp_number = '919211583150'
WHERE id = 'main' AND whatsapp_number = '919422009767';

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_ilm_wishlists_customer_id ON public.wishlists (customer_id);
CREATE INDEX IF NOT EXISTS idx_ilm_wishlists_book_id ON public.wishlists (book_id);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_ilm_cart_items_customer_id ON public.cart_items (customer_id);
CREATE INDEX IF NOT EXISTS idx_ilm_cart_items_book_id ON public.cart_items (book_id);

-- 4. Storage bucket for admin book & category uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('store-images', 'store-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 5. Recursion-safe admin helper (never queries via RLS recursion)
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.admin_users
      WHERE user_id = auth.uid() AND is_active = true
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO anon, authenticated, service_role;

-- 6. Trigger functions & execution order
-- 6a. Customers BEFORE UPDATE: prevent customer edits to immutable identity fields
CREATE OR REPLACE FUNCTION public.protect_customer_immutable_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'authenticated' AND NOT public.is_active_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Customers cannot modify immutable account identity fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_protect_customer_fields ON public.customers;
CREATE TRIGGER trg_ilm_protect_customer_fields
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_customer_immutable_fields();

-- 6b. Orders BEFORE INSERT: force safe initial status & zero total prior to line-item sum
CREATE OR REPLACE FUNCTION public.sanitize_customer_order_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF COALESCE(auth.role(), '') = 'authenticated' AND NOT public.is_active_admin() THEN
    NEW.order_status := 'Pending';
    IF NEW.payment_status IS DISTINCT FROM 'Pending COD' THEN
      NEW.payment_status := 'Pending';
    END IF;
    NEW.total_amount := 0;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_sanitize_customer_order_insert ON public.orders;
CREATE TRIGGER trg_ilm_sanitize_customer_order_insert
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sanitize_customer_order_insert();

-- 6c. Order Items BEFORE INSERT OR UPDATE: enforce real book unit_price & validate stock for customer writes

CREATE OR REPLACE FUNCTION public.enforce_order_item_price_and_total()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_book_price numeric;
  v_book_sale numeric;
  v_book_stock integer;
  v_book_active boolean;
BEGIN
  IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
    RAISE EXCEPTION 'Order item quantity must be greater than zero';
  END IF;

  IF COALESCE(auth.role(), '') = 'authenticated'
     AND NOT public.is_active_admin() THEN

    IF TG_OP = 'UPDATE' THEN
      IF NEW.order_id IS DISTINCT FROM OLD.order_id
         OR NEW.book_id IS DISTINCT FROM OLD.book_id THEN
        RAISE EXCEPTION 'Customers cannot reassign order items';
      END IF;
    END IF;

    SELECT b.price, b.sale_price, b.stock, b.is_active
    INTO v_book_price, v_book_sale, v_book_stock, v_book_active
    FROM public.books b
    WHERE b.id = NEW.book_id;

    IF NOT FOUND OR v_book_active IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Selected book is unavailable';
    END IF;

    IF TG_OP = 'INSERT' THEN
      IF COALESCE(v_book_stock, 0) < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for selected book';
      END IF;
    ELSIF TG_OP = 'UPDATE' AND NEW.quantity > OLD.quantity THEN
      IF COALESCE(v_book_stock, 0) < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for selected book';
      END IF;
    END IF;

    IF v_book_sale IS NOT NULL
       AND v_book_sale > 0
       AND v_book_sale < v_book_price THEN
      NEW.unit_price := v_book_sale;
    ELSE
      NEW.unit_price := v_book_price;
    END IF;

  END IF;

  RETURN NEW;
END;
$$;


DROP TRIGGER IF EXISTS trg_ilm_enforce_order_item_price ON public.order_items;
CREATE TRIGGER trg_ilm_enforce_order_item_price
  BEFORE INSERT OR UPDATE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_order_item_price_and_total();

-- 6d. Order Items AFTER INSERT/UPDATE/DELETE: recalculate orders.total_amount using store_config
CREATE OR REPLACE FUNCTION public.recalculate_order_total_from_items()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order_id public.order_items.order_id%TYPE;
  v_subtotal numeric;
  v_threshold numeric := 0;
  v_configured_shipping numeric := 0;
  v_shipping numeric := 0;
BEGIN
  IF COALESCE(auth.role(), '') = 'authenticated' AND NOT public.is_active_admin() THEN
    IF TG_OP = 'DELETE' THEN
      v_order_id := OLD.order_id;
    ELSE
      v_order_id := NEW.order_id;
    END IF;

    SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)
    INTO v_subtotal
    FROM public.order_items oi
    WHERE oi.order_id = v_order_id;

    SELECT sc.free_shipping_threshold, sc.shipping_fee
    INTO v_threshold, v_configured_shipping
    FROM public.store_config sc
    WHERE sc.id = 'main';

    IF NOT FOUND THEN
      v_threshold := 0;
      v_configured_shipping := 0;
    ELSE
      v_threshold := COALESCE(v_threshold, 0);
      v_configured_shipping := COALESCE(v_configured_shipping, 0);
    END IF;

    IF v_subtotal > 0 AND v_subtotal < v_threshold THEN
      v_shipping := v_configured_shipping;
    END IF;

    UPDATE public.orders
    SET total_amount = v_subtotal + v_shipping
    WHERE id = v_order_id;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_recalc_order_total ON public.order_items;
CREATE TRIGGER trg_ilm_recalc_order_total
  AFTER INSERT OR UPDATE OR DELETE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.recalculate_order_total_from_items();

REVOKE ALL ON FUNCTION public.protect_customer_immutable_fields() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sanitize_customer_order_insert() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.enforce_order_item_price_and_total() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.recalculate_order_total_from_items() FROM PUBLIC;

-- 7. Enable RLS & Least-Privilege Grants
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL ON public.books, public.categories, public.store_config FROM PUBLIC;
GRANT SELECT ON public.books, public.categories, public.store_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.books, public.categories, public.store_config TO authenticated;
GRANT ALL ON public.books, public.categories, public.store_config TO service_role;

REVOKE ALL ON public.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
GRANT ALL ON public.admin_users TO service_role;

REVOKE ALL ON public.customers FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;

REVOKE ALL ON public.wishlists, public.cart_items FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.wishlists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.wishlists, public.cart_items TO service_role;

REVOKE ALL ON public.orders, public.order_items FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders, public.order_items TO authenticated;
GRANT ALL ON public.orders, public.order_items TO service_role;

-- 8. Books & Categories Policies
DROP POLICY IF EXISTS "ilm_public_read_active_books" ON public.books;
CREATE POLICY "ilm_public_read_active_books" ON public.books FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_insert_books" ON public.books;
CREATE POLICY "ilm_admin_insert_books" ON public.books FOR INSERT TO authenticated WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_update_books" ON public.books;
CREATE POLICY "ilm_admin_update_books" ON public.books FOR UPDATE TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_delete_books" ON public.books;
CREATE POLICY "ilm_admin_delete_books" ON public.books FOR DELETE TO authenticated USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_books_write" ON public.books;
DROP POLICY IF EXISTS "ilm_guard_books_select" ON public.books;
CREATE POLICY "ilm_guard_books_select" ON public.books AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_books_insert" ON public.books;
CREATE POLICY "ilm_guard_books_insert" ON public.books AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_books_update" ON public.books;
CREATE POLICY "ilm_guard_books_update" ON public.books AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_books_delete" ON public.books;
CREATE POLICY "ilm_guard_books_delete" ON public.books AS RESTRICTIVE FOR DELETE TO anon, authenticated USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_public_read_active_categories" ON public.categories;
CREATE POLICY "ilm_public_read_active_categories" ON public.categories FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_insert_categories" ON public.categories;
CREATE POLICY "ilm_admin_insert_categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_update_categories" ON public.categories;
CREATE POLICY "ilm_admin_update_categories" ON public.categories FOR UPDATE TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_admin_delete_categories" ON public.categories;
CREATE POLICY "ilm_admin_delete_categories" ON public.categories FOR DELETE TO authenticated USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_categories_write" ON public.categories;
DROP POLICY IF EXISTS "ilm_guard_categories_select" ON public.categories;
CREATE POLICY "ilm_guard_categories_select" ON public.categories AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_categories_insert" ON public.categories;
CREATE POLICY "ilm_guard_categories_insert" ON public.categories AS RESTRICTIVE FOR INSERT TO anon, authenticated WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_categories_update" ON public.categories;
CREATE POLICY "ilm_guard_categories_update" ON public.categories AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_categories_delete" ON public.categories;
CREATE POLICY "ilm_guard_categories_delete" ON public.categories AS RESTRICTIVE FOR DELETE TO anon, authenticated USING (public.is_active_admin());

-- 9. Store Config Policies
DROP POLICY IF EXISTS "ilm_public_read_store_config" ON public.store_config;
CREATE POLICY "ilm_public_read_store_config" ON public.store_config FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "ilm_admin_write_store_config" ON public.store_config;
CREATE POLICY "ilm_admin_write_store_config" ON public.store_config FOR ALL TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- 10. Admin Users Policies (Self-read only; zero recursion)
DROP POLICY IF EXISTS "ilm_admin_read_self" ON public.admin_users;
CREATE POLICY "ilm_admin_read_self" ON public.admin_users FOR SELECT TO authenticated USING (user_id = auth.uid() AND is_active = true);
DROP POLICY IF EXISTS "ilm_guard_admin_users_read" ON public.admin_users;
CREATE POLICY "ilm_guard_admin_users_read" ON public.admin_users AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (user_id = auth.uid() AND is_active = true);

-- 11. Customers Policies (Strict owner isolation)
DROP POLICY IF EXISTS "ilm_customer_or_admin_read_customers" ON public.customers;
CREATE POLICY "ilm_customer_or_admin_read_customers" ON public.customers FOR SELECT TO authenticated USING (auth_user_id = auth.uid() OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_customers_read" ON public.customers;
CREATE POLICY "ilm_guard_customers_read" ON public.customers AS RESTRICTIVE FOR SELECT TO anon, authenticated USING (auth_user_id = auth.uid() OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_insert_own_record" ON public.customers;
CREATE POLICY "ilm_customer_insert_own_record" ON public.customers FOR INSERT TO authenticated
WITH CHECK (
  auth_user_id = auth.uid()
  AND (NULLIF(trim(COALESCE(email, '')), '') IS NULL OR lower(trim(email)) = lower(COALESCE(auth.jwt() ->> 'email', trim(email))))
);
DROP POLICY IF EXISTS "ilm_guard_customers_insert" ON public.customers;
CREATE POLICY "ilm_guard_customers_insert" ON public.customers AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (
  auth_user_id = auth.uid()
  AND (NULLIF(trim(COALESCE(email, '')), '') IS NULL OR lower(trim(email)) = lower(COALESCE(auth.jwt() ->> 'email', trim(email))))
);

DROP POLICY IF EXISTS "ilm_customer_or_admin_update_customers" ON public.customers;
CREATE POLICY "ilm_customer_or_admin_update_customers" ON public.customers FOR UPDATE TO authenticated USING (auth_user_id = auth.uid() OR public.is_active_admin()) WITH CHECK (auth_user_id = auth.uid() OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_customers_update" ON public.customers;
CREATE POLICY "ilm_guard_customers_update" ON public.customers AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING (auth_user_id = auth.uid() OR public.is_active_admin()) WITH CHECK (auth_user_id = auth.uid() OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_customers" ON public.customers;
CREATE POLICY "ilm_admin_delete_customers" ON public.customers FOR DELETE TO authenticated USING (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_customers_delete" ON public.customers;
CREATE POLICY "ilm_guard_customers_delete" ON public.customers AS RESTRICTIVE FOR DELETE TO anon, authenticated USING (public.is_active_admin());

-- 12. Wishlists Policies (Owner Read/Write, Admin Read-Only)
DROP POLICY IF EXISTS "ilm_customer_or_admin_read_wishlists" ON public.wishlists;
CREATE POLICY "ilm_customer_or_admin_read_wishlists" ON public.wishlists FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_wishlists_read" ON public.wishlists;
CREATE POLICY "ilm_guard_wishlists_read" ON public.wishlists AS RESTRICTIVE FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_insert_own_wishlist" ON public.wishlists;
CREATE POLICY "ilm_customer_insert_own_wishlist" ON public.wishlists FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "ilm_guard_wishlists_insert" ON public.wishlists;
CREATE POLICY "ilm_guard_wishlists_insert" ON public.wishlists AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS "ilm_customer_delete_own_wishlist" ON public.wishlists;
CREATE POLICY "ilm_customer_delete_own_wishlist" ON public.wishlists FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "ilm_guard_wishlists_delete" ON public.wishlists;
CREATE POLICY "ilm_guard_wishlists_delete" ON public.wishlists AS RESTRICTIVE FOR DELETE TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = wishlists.customer_id AND c.auth_user_id = auth.uid()));

-- 13. Cart Items Policies (Owner Read/Write, Admin Read-Only)
DROP POLICY IF EXISTS "ilm_customer_or_admin_read_cart_items" ON public.cart_items;
CREATE POLICY "ilm_customer_or_admin_read_cart_items" ON public.cart_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_cart_items_read" ON public.cart_items;
CREATE POLICY "ilm_guard_cart_items_read" ON public.cart_items AS RESTRICTIVE FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_insert_own_cart_items" ON public.cart_items;
CREATE POLICY "ilm_customer_insert_own_cart_items" ON public.cart_items FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "ilm_guard_cart_items_insert" ON public.cart_items;
CREATE POLICY "ilm_guard_cart_items_insert" ON public.cart_items AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS "ilm_customer_update_own_cart_items" ON public.cart_items;
CREATE POLICY "ilm_customer_update_own_cart_items" ON public.cart_items FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "ilm_guard_cart_items_update" ON public.cart_items;
CREATE POLICY "ilm_guard_cart_items_update" ON public.cart_items AS RESTRICTIVE FOR UPDATE TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));

DROP POLICY IF EXISTS "ilm_customer_delete_own_cart_items" ON public.cart_items;
CREATE POLICY "ilm_customer_delete_own_cart_items" ON public.cart_items FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));
DROP POLICY IF EXISTS "ilm_guard_cart_items_delete" ON public.cart_items;
CREATE POLICY "ilm_guard_cart_items_delete" ON public.cart_items AS RESTRICTIVE FOR DELETE TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.auth_user_id = auth.uid()));

-- 14. Orders & Order Items Policies (service_role / Razorpay verification bypasses RLS cleanly)
DROP POLICY IF EXISTS "ilm_customer_or_admin_read_orders" ON public.orders;
CREATE POLICY "ilm_customer_or_admin_read_orders" ON public.orders FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = orders.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_orders_read" ON public.orders;
CREATE POLICY "ilm_guard_orders_read" ON public.orders AS RESTRICTIVE FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = orders.customer_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_create_own_orders" ON public.orders;
CREATE POLICY "ilm_customer_create_own_orders" ON public.orders FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.customers c WHERE c.id = orders.customer_id AND c.auth_user_id = auth.uid())
  AND order_status = 'Pending'
  AND payment_status IN ('Pending', 'Pending COD', 'Awaiting Payment')
);
DROP POLICY IF EXISTS "ilm_guard_orders_insert" ON public.orders;
CREATE POLICY "ilm_guard_orders_insert" ON public.orders AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_active_admin()
  OR (
    EXISTS (SELECT 1 FROM public.customers c WHERE c.id = orders.customer_id AND c.auth_user_id = auth.uid())
    AND order_status = 'Pending'
    AND payment_status IN ('Pending', 'Pending COD', 'Awaiting Payment')
  )
);

DROP POLICY IF EXISTS "ilm_admin_update_orders" ON public.orders;
CREATE POLICY "ilm_admin_update_orders" ON public.orders FOR UPDATE TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_orders_update" ON public.orders;
CREATE POLICY "ilm_guard_orders_update" ON public.orders AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_orders" ON public.orders;
CREATE POLICY "ilm_admin_delete_orders" ON public.orders FOR DELETE TO authenticated USING (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_orders_delete" ON public.orders;
CREATE POLICY "ilm_guard_orders_delete" ON public.orders AS RESTRICTIVE FOR DELETE TO anon, authenticated USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_or_admin_read_order_items" ON public.order_items;
CREATE POLICY "ilm_customer_or_admin_read_order_items" ON public.order_items FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o JOIN public.customers c ON c.id = o.customer_id WHERE o.id = order_items.order_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_order_items_read" ON public.order_items;
CREATE POLICY "ilm_guard_order_items_read" ON public.order_items AS RESTRICTIVE FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.orders o JOIN public.customers c ON c.id = o.customer_id WHERE o.id = order_items.order_id AND c.auth_user_id = auth.uid()) OR public.is_active_admin());

DROP POLICY IF EXISTS "ilm_customer_insert_own_order_items" ON public.order_items;
CREATE POLICY "ilm_customer_insert_own_order_items" ON public.order_items FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o JOIN public.customers c ON c.id = o.customer_id
    WHERE o.id = order_items.order_id
      AND c.auth_user_id = auth.uid()
      AND o.order_status = 'Pending'
      AND o.payment_status IN ('Pending', 'Pending COD', 'Awaiting Payment')
  )
);
DROP POLICY IF EXISTS "ilm_guard_order_items_insert" ON public.order_items;
CREATE POLICY "ilm_guard_order_items_insert" ON public.order_items AS RESTRICTIVE FOR INSERT TO anon, authenticated
WITH CHECK (
  public.is_active_admin()
  OR EXISTS (
    SELECT 1 FROM public.orders o JOIN public.customers c ON c.id = o.customer_id
    WHERE o.id = order_items.order_id
      AND c.auth_user_id = auth.uid()
      AND o.order_status = 'Pending'
      AND o.payment_status IN ('Pending', 'Pending COD', 'Awaiting Payment')
  )
);

DROP POLICY IF EXISTS "ilm_admin_update_order_items" ON public.order_items;
CREATE POLICY "ilm_admin_update_order_items" ON public.order_items FOR UPDATE TO authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_order_items_update" ON public.order_items;
CREATE POLICY "ilm_guard_order_items_update" ON public.order_items AS RESTRICTIVE FOR UPDATE TO anon, authenticated USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_admin_delete_order_items" ON public.order_items;
CREATE POLICY "ilm_admin_delete_order_items" ON public.order_items FOR DELETE TO authenticated USING (public.is_active_admin());
DROP POLICY IF EXISTS "ilm_guard_order_items_delete" ON public.order_items;
CREATE POLICY "ilm_guard_order_items_delete" ON public.order_items AS RESTRICTIVE FOR DELETE TO anon, authenticated USING (public.is_active_admin());

-- 15. Storage Bucket Policies ('store-images' Only)
DROP POLICY IF EXISTS "ilm_public_read_store_images" ON storage.objects;
CREATE POLICY "ilm_public_read_store_images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'store-images');

DROP POLICY IF EXISTS "ilm_admin_upload_store_images" ON storage.objects;
CREATE POLICY "ilm_admin_upload_store_images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'store-images' AND public.is_active_admin() AND (name LIKE 'books/%' OR name LIKE 'categories/%'));

DROP POLICY IF EXISTS "ilm_admin_update_store_images" ON storage.objects;
CREATE POLICY "ilm_admin_update_store_images" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'store-images' AND public.is_active_admin())
WITH CHECK (bucket_id = 'store-images' AND public.is_active_admin() AND (name LIKE 'books/%' OR name LIKE 'categories/%'));

DROP POLICY IF EXISTS "ilm_admin_delete_store_images" ON storage.objects;
CREATE POLICY "ilm_admin_delete_store_images" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'store-images' AND public.is_active_admin());

-- =============================================================================
-- End of migration. Create your admin user manually in Authentication -> Users
-- and then register it in public.admin_users:
--   INSERT INTO public.admin_users (user_id, full_name, role, is_active)
--   VALUES ('<ADMIN_AUTH_USER_UUID>', 'Store Administrator', 'owner', true);
-- =============================================================================
