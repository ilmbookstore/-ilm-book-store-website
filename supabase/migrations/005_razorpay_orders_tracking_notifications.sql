-- =============================================================================
-- Ilm Book Store: Razorpay Checkout, Payment Verification, Webhooks & Tracking
-- Stage 1 Non-Destructive Migration
-- Run in Supabase Dashboard -> SQL Editor. Safe to re-run without duplicates.
-- =============================================================================

-- 1. Extend public.orders non-destructively for Razorpay, guest checkout & tracking
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS customer_phone text,
  ADD COLUMN IF NOT EXISTS order_note text,
  ADD COLUMN IF NOT EXISTS subtotal_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_fee numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS razorpay_order_id text,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS courier_name text,
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS tracking_url text,
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS shipped_at timestamptz,
  ADD COLUMN IF NOT EXISTS out_for_delivery_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Allow guest checkout orders without forcing a Supabase Auth customer_id row
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND column_name = 'customer_id'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.orders ALTER COLUMN customer_id DROP NOT NULL;
  END IF;
END $$;

-- Store historical snapshot names on order_items without breaking existing columns
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS book_title text,
  ADD COLUMN IF NOT EXISTS book_author text;

-- Safe unique indexes for order_number and Razorpay IDs (skip if legacy duplicates exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE order_number IS NOT NULL GROUP BY order_number HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_orders_order_number_unique
      ON public.orders (order_number)
      WHERE order_number IS NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE razorpay_order_id IS NOT NULL GROUP BY razorpay_order_id HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_orders_razorpay_order_id_unique
      ON public.orders (razorpay_order_id)
      WHERE razorpay_order_id IS NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE razorpay_payment_id IS NOT NULL GROUP BY razorpay_payment_id HAVING count(*) > 1) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_orders_razorpay_payment_id_unique
      ON public.orders (razorpay_payment_id)
      WHERE razorpay_payment_id IS NOT NULL;
  END IF;
END $$;

-- Keep orders.updated_at automatically maintained on updates
CREATE OR REPLACE FUNCTION public.set_orders_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_ilm_orders_updated_at ON public.orders;
CREATE TRIGGER trg_ilm_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_orders_updated_at();

-- 2. Order Status History Timeline Table
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  payment_status text,
  note text,
  changed_by text NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ilm_order_status_history_order_id
  ON public.order_status_history (order_id, created_at ASC);

ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_status_history FROM PUBLIC;
GRANT SELECT, INSERT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;

DROP POLICY IF EXISTS "ilm_customer_or_admin_read_order_history" ON public.order_status_history;
CREATE POLICY "ilm_customer_or_admin_read_order_history"
  ON public.order_status_history
  FOR SELECT
  TO authenticated
  USING (
    public.is_active_admin()
    OR EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_status_history.order_id
        AND c.auth_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ilm_guard_order_history_read" ON public.order_status_history;
CREATE POLICY "ilm_guard_order_history_read"
  ON public.order_status_history
  AS RESTRICTIVE
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_active_admin()
    OR EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.customers c ON c.id = o.customer_id
      WHERE o.id = order_status_history.order_id
        AND c.auth_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ilm_admin_insert_order_history" ON public.order_status_history;
CREATE POLICY "ilm_admin_insert_order_history"
  ON public.order_status_history
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_order_history_insert" ON public.order_status_history;
CREATE POLICY "ilm_guard_order_history_insert"
  ON public.order_status_history
  AS RESTRICTIVE
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (public.is_active_admin());

-- 3. Payment & Webhook Idempotency Events Table
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL UNIQUE,
  event_type text NOT NULL,
  razorpay_order_id text,
  razorpay_payment_id text,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  amount_paise integer,
  currency text,
  status text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ilm_payment_events_rzp_order
  ON public.payment_events (razorpay_order_id);

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.payment_events FROM PUBLIC;
GRANT SELECT ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;

DROP POLICY IF EXISTS "ilm_admin_read_payment_events" ON public.payment_events;
CREATE POLICY "ilm_admin_read_payment_events"
  ON public.payment_events
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_payment_events_select" ON public.payment_events;
CREATE POLICY "ilm_guard_payment_events_select"
  ON public.payment_events
  AS RESTRICTIVE
  FOR SELECT
  TO anon, authenticated
  USING (public.is_active_admin());

-- 4. Notification Logs & Duplicate Prevention Table (Email, SMS, WhatsApp)
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp')),
  event_type text NOT NULL,
  recipient text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  provider text,
  provider_message_id text,
  error_message text,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ilm_notification_sent_once
  ON public.notification_logs (order_id, channel, event_type)
  WHERE status = 'sent';

ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notification_logs FROM PUBLIC;
GRANT SELECT ON public.notification_logs TO authenticated;
GRANT ALL ON public.notification_logs TO service_role;

DROP POLICY IF EXISTS "ilm_admin_read_notification_logs" ON public.notification_logs;
CREATE POLICY "ilm_admin_read_notification_logs"
  ON public.notification_logs
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

DROP POLICY IF EXISTS "ilm_guard_notification_logs_select" ON public.notification_logs;
CREATE POLICY "ilm_guard_notification_logs_select"
  ON public.notification_logs
  AS RESTRICTIVE
  FOR SELECT
  TO anon, authenticated
  USING (public.is_active_admin());

-- 5. Transactional, Idempotent Razorpay Payment Confirmation RPC (service_role only)
CREATE OR REPLACE FUNCTION public.confirm_razorpay_order_payment(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_payment_method text,
  p_amount_paise integer,
  p_currency text,
  p_event_key text,
  p_event_type text,
  p_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_expected_paise integer;
  v_event_inserted integer := 0;
  v_item record;
  v_book_stock integer;
  v_next_order_status text;
BEGIN
  IF COALESCE(trim(p_razorpay_order_id), '') = '' OR COALESCE(trim(p_razorpay_payment_id), '') = '' THEN
    RAISE EXCEPTION 'Missing Razorpay order or payment identifier';
  END IF;

  -- Lock target order first so concurrent verify + webhook serialize safely
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE razorpay_order_id = trim(p_razorpay_order_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Matching order not found for Razorpay order ID %', p_razorpay_order_id;
  END IF;

  -- Idempotency check by event_key
  INSERT INTO public.payment_events (
    event_key,
    event_type,
    razorpay_order_id,
    razorpay_payment_id,
    order_id,
    amount_paise,
    currency,
    status,
    payload
  )
  VALUES (
    p_event_key,
    p_event_type,
    trim(p_razorpay_order_id),
    trim(p_razorpay_payment_id),
    v_order.id,
    p_amount_paise,
    UPPER(COALESCE(p_currency, '')),
    'processing',
    p_payload
  )
  ON CONFLICT (event_key) DO NOTHING;

  GET DIAGNOSTICS v_event_inserted = ROW_COUNT;

  IF v_order.payment_status = 'Paid' THEN
    IF v_event_inserted = 1 THEN
      UPDATE public.payment_events
      SET status = 'duplicate_ignored'
      WHERE event_key = p_event_key;
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'already_paid', true,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'payment_status', v_order.payment_status,
      'order_status', v_order.order_status,
      'total_amount', v_order.total_amount,
      'subtotal_amount', v_order.subtotal_amount,
      'shipping_fee', v_order.shipping_fee,
      'customer_name', COALESCE(v_order.customer_name, v_order.shipping_address->>'customerName'),
      'customer_email', COALESCE(v_order.customer_email, v_order.shipping_address->>'customerEmail'),
      'customer_phone', COALESCE(v_order.customer_phone, v_order.shipping_address->>'phone'),
      'payment_method', COALESCE(v_order.payment_method, p_payment_method, 'Razorpay'),
      'razorpay_order_id', v_order.razorpay_order_id,
      'razorpay_payment_id', v_order.razorpay_payment_id,
      'paid_at', v_order.paid_at,
      'shipping_address', v_order.shipping_address
    );
  END IF;

  IF v_event_inserted = 0 THEN
    -- Same event_key already recorded; re-read settled state
    RETURN jsonb_build_object(
      'ok', true,
      'already_paid', v_order.payment_status = 'Paid',
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'payment_status', v_order.payment_status,
      'order_status', v_order.order_status
    );
  END IF;

  -- Verify currency and exact paise amount match
  v_expected_paise := ROUND(COALESCE(v_order.total_amount, 0) * 100)::integer;
  IF UPPER(COALESCE(p_currency, '')) <> 'INR' OR p_amount_paise IS NULL OR p_amount_paise < v_expected_paise THEN
    UPDATE public.payment_events
    SET status = 'amount_or_currency_mismatch'
    WHERE event_key = p_event_key;

    RAISE EXCEPTION 'Payment amount/currency mismatch for order % (expected % INR paise, got % %)',
      v_order.order_number, v_expected_paise, COALESCE(p_amount_paise, 0), COALESCE(p_currency, '');
  END IF;

  -- Deduct inventory atomically once upon confirmed payment
  FOR v_item IN
    SELECT oi.book_id, oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = v_order.id
  LOOP
    SELECT stock INTO v_book_stock
    FROM public.books
    WHERE id = v_item.book_id
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.books
      SET stock = GREATEST(0, COALESCE(stock, 0) - v_item.quantity)
      WHERE id = v_item.book_id;
    END IF;
  END LOOP;

  v_next_order_status := CASE
    WHEN v_order.order_status IN ('Pending', 'Payment Pending') THEN 'Confirmed'
    ELSE v_order.order_status
  END;

  UPDATE public.orders
  SET payment_status = 'Paid',
      order_status = v_next_order_status,
      razorpay_payment_id = trim(p_razorpay_payment_id),
      payment_method = COALESCE(NULLIF(trim(p_payment_method), ''), payment_method, 'Razorpay'),
      paid_at = COALESCE(paid_at, now()),
      updated_at = now()
  WHERE id = v_order.id
  RETURNING * INTO v_order;

  UPDATE public.payment_events
  SET status = 'confirmed'
  WHERE event_key = p_event_key;

  INSERT INTO public.order_status_history (
    order_id,
    old_status,
    new_status,
    payment_status,
    note,
    changed_by
  )
  VALUES (
    v_order.id,
    'Payment Pending',
    v_order.order_status,
    'Paid',
    'Razorpay payment verified (' || trim(p_razorpay_payment_id) || ')',
    'razorpay:' || p_event_type
  );

  RETURN jsonb_build_object(
    'ok', true,
    'already_paid', false,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status,
    'total_amount', v_order.total_amount,
    'subtotal_amount', v_order.subtotal_amount,
    'shipping_fee', v_order.shipping_fee,
    'customer_name', COALESCE(v_order.customer_name, v_order.shipping_address->>'customerName'),
    'customer_email', COALESCE(v_order.customer_email, v_order.shipping_address->>'customerEmail'),
    'customer_phone', COALESCE(v_order.customer_phone, v_order.shipping_address->>'phone'),
    'payment_method', v_order.payment_method,
    'razorpay_order_id', v_order.razorpay_order_id,
    'razorpay_payment_id', v_order.razorpay_payment_id,
    'paid_at', v_order.paid_at,
    'shipping_address', v_order.shipping_address
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_razorpay_order_payment(text, text, text, integer, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_razorpay_order_payment(text, text, text, integer, text, text, text, jsonb) TO service_role;

-- 6. Safe Payment Failure / Cancellation Recorder (never overwrites Paid orders)
CREATE OR REPLACE FUNCTION public.record_razorpay_payment_failure(
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_reason text,
  p_event_key text,
  p_event_type text,
  p_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE razorpay_order_id = trim(p_razorpay_order_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'order_not_found');
  END IF;

  INSERT INTO public.payment_events (
    event_key,
    event_type,
    razorpay_order_id,
    razorpay_payment_id,
    order_id,
    status,
    payload
  )
  VALUES (
    p_event_key,
    p_event_type,
    trim(p_razorpay_order_id),
    NULLIF(trim(COALESCE(p_razorpay_payment_id, '')), ''),
    v_order.id,
    'failed',
    p_payload
  )
  ON CONFLICT (event_key) DO NOTHING;

  IF v_order.payment_status <> 'Paid' THEN
    UPDATE public.orders
    SET payment_status = 'Failed',
        updated_at = now()
    WHERE id = v_order.id;

    INSERT INTO public.order_status_history (
      order_id,
      old_status,
      new_status,
      payment_status,
      note,
      changed_by
    )
    VALUES (
      v_order.id,
      v_order.order_status,
      v_order.order_status,
      'Failed',
      COALESCE(NULLIF(trim(p_reason), ''), 'Payment failed or was cancelled'),
      'razorpay:' || p_event_type
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'order_id', v_order.id, 'order_number', v_order.order_number);
END;
$$;

REVOKE ALL ON FUNCTION public.record_razorpay_payment_failure(text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_razorpay_payment_failure(text, text, text, text, text, jsonb) TO service_role;
