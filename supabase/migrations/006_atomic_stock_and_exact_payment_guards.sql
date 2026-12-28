-- =============================================================================
-- Ilm Book Store: Atomic Stock Reservation, Exact Payment Amount Validation,
-- and Concurrency-Safe Checkout State Machine
-- Stage 1 Security Hardening Migration (Non-Destructive, Safe to Re-Run)
-- Run in Supabase Dashboard -> SQL Editor AFTER 005_razorpay_orders_tracking_notifications.sql.
-- =============================================================================

-- 1. Add explicit stock lifecycle state on orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stock_reserved boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS stock_state text NOT NULL DEFAULT 'none';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_ilm_orders_stock_state'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT chk_ilm_orders_stock_state
      CHECK (stock_state IN ('none', 'reserved', 'committed', 'released'));
  END IF;
END $$;

-- Backfill existing settled orders cleanly without modifying stock or totals
UPDATE public.orders
SET stock_state = 'committed',
    stock_reserved = false
WHERE stock_state = 'none'
  AND payment_status IN ('Paid', 'Pending COD');

-- 2. Helper: Release stale abandoned Razorpay 'Payment Pending' reservations
CREATE OR REPLACE FUNCTION public.release_expired_pending_order_reservations(
  p_older_than_minutes integer DEFAULT 30
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order record;
  v_item record;
  v_released_count integer := 0;
BEGIN
  FOR v_order IN
    SELECT id, order_status
    FROM public.orders
    WHERE stock_state = 'reserved'
      AND payment_status = 'Payment Pending'
      AND order_status = 'Payment Pending'
      AND created_at < now() - make_interval(mins => GREATEST(5, p_older_than_minutes))
    FOR UPDATE SKIP LOCKED
  LOOP
    FOR v_item IN
      SELECT oi.book_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = v_order.id
      ORDER BY oi.book_id ASC
    LOOP
      PERFORM 1 FROM public.books WHERE id = v_item.book_id FOR UPDATE;
      UPDATE public.books
      SET stock = COALESCE(stock, 0) + v_item.quantity
      WHERE id = v_item.book_id;
    END LOOP;

    UPDATE public.orders
    SET stock_state = 'released',
        stock_reserved = false,
        payment_status = 'Expired',
        order_status = 'Cancelled',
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
      'Cancelled',
      'Expired',
      'Released stock reservation after abandoned checkout timeout',
      'system:reservation_expiry'
    );

    v_released_count := v_released_count + 1;
  END LOOP;

  RETURN v_released_count;
END;
$$;

REVOKE ALL ON FUNCTION public.release_expired_pending_order_reservations(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.release_expired_pending_order_reservations(integer) TO service_role;

-- 3. Atomic Checkout Order Creation + Stock Lock/Reservation (service_role only)
CREATE OR REPLACE FUNCTION public.create_checkout_order_atomic(
  p_order_number text,
  p_customer_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_order_note text,
  p_order_status text,
  p_payment_status text,
  p_payment_method text,
  p_stock_state text,
  p_subtotal_amount numeric,
  p_shipping_fee numeric,
  p_total_amount numeric,
  p_shipping_address jsonb,
  p_items jsonb,
  p_history_note text,
  p_changed_by text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item record;
  v_book record;
  v_qty integer;
  v_is_reserved boolean;
BEGIN
  IF p_stock_state NOT IN ('reserved', 'committed') THEN
    RAISE EXCEPTION 'Invalid initial stock state: %', p_stock_state;
  END IF;

  -- Reclaim expired abandoned Payment Pending reservations first
  PERFORM public.release_expired_pending_order_reservations(30);

  -- Lock books in deterministic ID order to prevent deadlocks under concurrency
  FOR v_item IN
    SELECT
      (elem->>'book_id')::uuid AS book_id,
      GREATEST(1, COALESCE((elem->>'quantity')::integer, 0)) AS quantity,
      COALESCE((elem->>'unit_price')::numeric, 0) AS unit_price,
      elem->>'book_title' AS book_title,
      elem->>'book_author' AS book_author
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY (elem->>'book_id')::uuid ASC
  LOOP
    SELECT id, title, stock, is_active
    INTO v_book
    FROM public.books
    WHERE id = v_item.book_id
    FOR UPDATE;

    IF NOT FOUND OR v_book.is_active IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Book "%" is no longer available.', COALESCE(v_item.book_title, v_item.book_id::text);
    END IF;

    v_qty := v_item.quantity;
    IF COALESCE(v_book.stock, 0) < v_qty THEN
      IF COALESCE(v_book.stock, 0) <= 0 THEN
        RAISE EXCEPTION '"%" is currently out of stock.', v_book.title;
      ELSE
        RAISE EXCEPTION 'Only % copy(ies) of "%" available in stock.', v_book.stock, v_book.title;
      END IF;
    END IF;

    UPDATE public.books
    SET stock = stock - v_qty
    WHERE id = v_book.id;
  END LOOP;

  v_is_reserved := (p_stock_state = 'reserved');

  INSERT INTO public.orders (
    order_number,
    customer_id,
    customer_name,
    customer_email,
    customer_phone,
    order_note,
    order_status,
    payment_status,
    payment_method,
    stock_reserved,
    stock_state,
    subtotal_amount,
    shipping_fee,
    total_amount,
    currency,
    shipping_address
  )
  VALUES (
    trim(p_order_number),
    p_customer_id,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(p_customer_phone),
    NULLIF(trim(COALESCE(p_order_note, '')), ''),
    p_order_status,
    p_payment_status,
    p_payment_method,
    v_is_reserved,
    p_stock_state,
    p_subtotal_amount,
    p_shipping_fee,
    p_total_amount,
    'INR',
    p_shipping_address
  )
  RETURNING * INTO v_order;

  INSERT INTO public.order_items (
    order_id,
    book_id,
    book_title,
    book_author,
    quantity,
    unit_price
  )
  SELECT
    v_order.id,
    (elem->>'book_id')::uuid,
    elem->>'book_title',
    elem->>'book_author',
    GREATEST(1, (elem->>'quantity')::integer),
    (elem->>'unit_price')::numeric
  FROM jsonb_array_elements(p_items) AS elem;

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
    NULL,
    v_order.order_status,
    v_order.payment_status,
    p_history_note,
    COALESCE(NULLIF(trim(p_changed_by), ''), 'checkout')
  );

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'order_status', v_order.order_status,
    'payment_status', v_order.payment_status,
    'stock_state', v_order.stock_state
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_checkout_order_atomic(text, uuid, text, text, text, text, text, text, text, text, numeric, numeric, numeric, jsonb, jsonb, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_checkout_order_atomic(text, uuid, text, text, text, text, text, text, text, text, numeric, numeric, numeric, jsonb, jsonb, text, text) TO service_role;

-- 4. Rollback Helper when Razorpay Order API creation fails before opening checkout
CREATE OR REPLACE FUNCTION public.rollback_uninitialized_checkout_order(
  p_order_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item record;
BEGIN
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_order.payment_status = 'Paid' OR v_order.razorpay_order_id IS NOT NULL THEN
    RETURN;
  END IF;

  IF v_order.stock_state = 'reserved' THEN
    FOR v_item IN
      SELECT oi.book_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = v_order.id
      ORDER BY oi.book_id ASC
    LOOP
      PERFORM 1 FROM public.books WHERE id = v_item.book_id FOR UPDATE;
      UPDATE public.books
      SET stock = COALESCE(stock, 0) + v_item.quantity
      WHERE id = v_item.book_id;
    END LOOP;
  END IF;

  DELETE FROM public.orders WHERE id = v_order.id;
END;
$$;

REVOKE ALL ON FUNCTION public.rollback_uninitialized_checkout_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rollback_uninitialized_checkout_order(uuid) TO service_role;

-- 5. Hardened Payment Confirmation RPC:
--    * Exact paise equality check (rejects both underpayments and overpayments)
--    * Respects stock_state ('reserved' -> 'committed' without double deduction)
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
  v_expected_currency text;
  v_event_inserted integer := 0;
  v_item record;
  v_book_stock integer;
  v_next_order_status text;
BEGIN
  IF COALESCE(trim(p_razorpay_order_id), '') = '' OR COALESCE(trim(p_razorpay_payment_id), '') = '' THEN
    RAISE EXCEPTION 'Missing Razorpay order or payment identifier';
  END IF;

  -- Lock target order row so verify + webhook serialize safely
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
    RETURN jsonb_build_object(
      'ok', true,
      'already_paid', false,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'payment_status', v_order.payment_status,
      'order_status', v_order.order_status
    );
  END IF;

  -- Exact paise & currency validation (reject both underpayments and overpayments)
  v_expected_paise := ROUND(COALESCE(v_order.total_amount, 0) * 100)::integer;
  v_expected_currency := UPPER(COALESCE(v_order.currency, 'INR'));

  IF UPPER(COALESCE(p_currency, '')) <> v_expected_currency
     OR p_amount_paise IS NULL
     OR p_amount_paise <> v_expected_paise THEN
    UPDATE public.payment_events
    SET status = 'amount_or_currency_mismatch'
    WHERE event_key = p_event_key;

    RAISE EXCEPTION 'Payment amount/currency mismatch for order % (expected % % paise, got % %)',
      v_order.order_number, v_expected_paise, v_expected_currency, COALESCE(p_amount_paise, 0), COALESCE(p_currency, '');
  END IF;

  -- Finalize stock cleanly without ever deducting twice
  IF v_order.stock_state IN ('none', 'released') THEN
    FOR v_item IN
      SELECT oi.book_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = v_order.id
      ORDER BY oi.book_id ASC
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
  END IF;

  v_next_order_status := CASE
    WHEN v_order.order_status IN ('Pending', 'Payment Pending', 'Cancelled') THEN 'Confirmed'
    ELSE v_order.order_status
  END;

  UPDATE public.orders
  SET payment_status = 'Paid',
      order_status = v_next_order_status,
      razorpay_payment_id = trim(p_razorpay_payment_id),
      payment_method = COALESCE(NULLIF(trim(p_payment_method), ''), payment_method, 'Razorpay'),
      stock_reserved = false,
      stock_state = 'committed',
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

-- 6. Hardened Failure Recorder: Releases reserved stock atomically ONCE (never touches Paid orders)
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
  v_item record;
  v_stock_released boolean := false;
  v_event_inserted integer := 0;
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

  GET DIAGNOSTICS v_event_inserted = ROW_COUNT;

  IF v_order.payment_status = 'Paid' OR v_order.stock_state = 'committed' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'reason', 'already_paid',
      'order_id', v_order.id,
      'order_number', v_order.order_number
    );
  END IF;

  -- Release reserved stock at most once across dismissals / failures / webhooks
  IF v_order.stock_state = 'reserved' THEN
    FOR v_item IN
      SELECT oi.book_id, oi.quantity
      FROM public.order_items oi
      WHERE oi.order_id = v_order.id
      ORDER BY oi.book_id ASC
    LOOP
      PERFORM 1 FROM public.books WHERE id = v_item.book_id FOR UPDATE;
      UPDATE public.books
      SET stock = COALESCE(stock, 0) + v_item.quantity
      WHERE id = v_item.book_id;
    END LOOP;
    v_stock_released := true;
  END IF;

  IF v_order.payment_status <> 'Failed' OR v_stock_released THEN
    UPDATE public.orders
    SET payment_status = 'Failed',
        stock_reserved = false,
        stock_state = CASE
          WHEN stock_state = 'reserved' THEN 'released'
          ELSE stock_state
        END,
        updated_at = now()
    WHERE id = v_order.id;

    IF v_event_inserted = 1 OR v_stock_released THEN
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
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'stock_released', v_stock_released
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_razorpay_payment_failure(text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_razorpay_payment_failure(text, text, text, text, text, jsonb) TO service_role;
