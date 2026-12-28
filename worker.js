const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

function getSupabaseUrl(env) {
  return String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
}

function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return null;
}

function isValidIndianPincode(raw) {
  return /^[1-9]\d{5}$/.test(String(raw || '').trim());
}

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(raw || '').trim());
}

function generateOrderNumber() {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const sixDigits = 100000 + (bytes[0] % 900000);
  return `ILM-${sixDigits}`;
}

function bufferToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (cleanA.length === 0 || cleanA.length !== cleanB.length) return false;
  let diff = 0;
  for (let i = 0; i < cleanA.length; i += 1) {
    diff |= cleanA.charCodeAt(i) ^ cleanB.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return bufferToHex(signature);
}

async function supabaseServiceFetch(env, path, init = {}) {
  const baseUrl = getSupabaseUrl(env);
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) {
    throw new Error('Server configuration error: Supabase service credentials are missing.');
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    ...(init.headers || {}),
  };

  const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers,
  });

  const text = await res.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
  }

  if (!res.ok) {
    const errMsg = parsed?.message || parsed?.error_description || text || `Supabase HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return parsed;
}

async function resolveOptionalAuthenticatedCustomerId(request, env) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const baseUrl = getSupabaseUrl(env);
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceKey) return null;

  try {
    const userRes = await fetch(`${baseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) return null;
    const authUser = await userRes.json();
    if (!authUser?.id) return null;

    const customers = await supabaseServiceFetch(
      env,
      `customers?select=id&auth_user_id=eq.${encodeURIComponent(authUser.id)}&limit=1`,
    );
    return Array.isArray(customers) && customers[0]?.id ? String(customers[0].id) : null;
  } catch {
    return null;
  }
}

async function razorpayFetch(env, path, init = {}) {
  const keyId = String(env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured on the Cloudflare Worker.');
  }

  if (!keyId.startsWith('rzp_live_') && !keyId.startsWith('rzp_test_')) {
    throw new Error(
      'Invalid RAZORPAY_KEY_ID format configured in Cloudflare Worker Secrets.',
    );
  }

  const basicAuth = btoa(`${keyId}:${keySecret}`);
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error?.description || data?.message || `Razorpay API error (${res.status})`,
    );
  }
  return data;
}

async function handleCreateCheckoutOrder(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  const customerName = String(body.customerName || '').trim();
  const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
  const normalizedPhone = normalizeIndianPhone(body.phone);
  const address = String(body.address || '').trim();
  const area = String(body.area || '').trim();
  const city = String(body.city || '').trim();
  const state = String(body.state || '').trim();
  const pincode = String(body.pincode || '').trim();
  const orderNote = String(body.orderNote || '').trim().slice(0, 500);
  const requestedPaymentMethod =
    body.paymentMethod === 'Cash on Delivery' ? 'Cash on Delivery' : 'Razorpay';

  if (customerName.length < 2 || customerName.length > 120) {
    return jsonResponse({ error: 'Please enter a valid full name.' }, 400);
  }
  if (!isValidEmail(customerEmail)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }
  if (!normalizedPhone) {
    return jsonResponse(
      { error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).' },
      400,
    );
  }
  if (address.length < 4) {
    return jsonResponse({ error: 'Please enter your house/flat number and street.' }, 400);
  }
  if (area.length < 2) {
    return jsonResponse({ error: 'Please enter your area or locality.' }, 400);
  }
  if (city.length < 2 || state.length < 2) {
    return jsonResponse({ error: 'Please enter both city and state.' }, 400);
  }
  if (!isValidIndianPincode(pincode)) {
    return jsonResponse({ error: 'Please enter a valid 6-digit Indian PIN code.' }, 400);
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    return jsonResponse({ error: 'Your shopping cart is empty.' }, 400);
  }

  // Merge duplicate book IDs cleanly
  const qtyByBookId = new Map();
  for (const item of rawItems) {
    const bookId = String(item?.bookId || '').trim();
    const qty = Math.floor(Number(item?.quantity || 0));
    if (!/^[0-9a-f-]{36}$/i.test(bookId) || qty <= 0 || qty > 50) {
      return jsonResponse({ error: 'Invalid cart item or quantity.' }, 400);
    }
    qtyByBookId.set(bookId, (qtyByBookId.get(bookId) || 0) + qty);
  }

  const bookIds = Array.from(qtyByBookId.keys());
  const inClause = `(${bookIds.map((id) => `"${id}"`).join(',')})`;
  const dbBooks = await supabaseServiceFetch(
    env,
    `books?select=id,title,author,price,sale_price,stock,is_active&id=in.${encodeURIComponent(inClause)}`,
  );

  const bookMap = new Map((dbBooks || []).map((b) => [String(b.id), b]));
  const verifiedItems = [];
  let subtotal = 0;

  for (const [bookId, qty] of qtyByBookId.entries()) {
    const book = bookMap.get(bookId);
    if (!book || book.is_active !== true) {
      return jsonResponse({ error: 'One or more books in your cart are no longer available.' }, 400);
    }
    const regularPrice = Number(book.price ?? 0);
    const salePrice = book.sale_price !== null && book.sale_price !== undefined ? Number(book.sale_price) : null;
    const effectivePrice =
      salePrice !== null && !Number.isNaN(salePrice) && salePrice > 0 && salePrice < regularPrice
        ? salePrice
        : regularPrice;

    if (!Number.isFinite(effectivePrice) || effectivePrice <= 0) {
      return jsonResponse(
        { error: `"${book.title}" does not have an active selling price yet.` },
        400,
      );
    }

    const availableStock = Math.max(0, Number(book.stock ?? 0));
    if (availableStock < qty) {
      return jsonResponse(
        {
          error:
            availableStock === 0
              ? `"${book.title}" is currently out of stock.`
              : `Only ${availableStock} cop${availableStock === 1 ? 'y' : 'ies'} of "${book.title}" available in stock.`,
        },
        400,
      );
    }

    subtotal += effectivePrice * qty;
    verifiedItems.push({
      bookId,
      title: String(book.title),
      author: String(book.author || 'Unknown Author'),
      unitPrice: Number(effectivePrice.toFixed(2)),
      quantity: qty,
      stockBefore: availableStock,
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  // Fetch authoritative shipping rules from Supabase store_config
  const configs = await supabaseServiceFetch(
    env,
    'store_config?select=cod_enabled,free_shipping_threshold,shipping_fee&id=eq.main&limit=1',
  );
  const storeCfg = Array.isArray(configs) && configs[0] ? configs[0] : {};
  const codEnabled = storeCfg.cod_enabled !== false;
  const freeThreshold = Number(storeCfg.free_shipping_threshold ?? 999);
  const configuredShipping = Number(storeCfg.shipping_fee ?? 79);

  if (requestedPaymentMethod === 'Cash on Delivery' && !codEnabled) {
    return jsonResponse(
      { error: 'Cash on Delivery is currently disabled. Please pay online via Razorpay.' },
      400,
    );
  }

  const shippingFee =
    subtotal > 0 && subtotal < freeThreshold ? Number(configuredShipping.toFixed(2)) : 0;
  const totalAmount = Number((subtotal + shippingFee).toFixed(2));
  const amountPaise = Math.round(totalAmount * 100);

  if (amountPaise <= 0) {
    return jsonResponse({ error: 'Order total must be greater than zero.' }, 400);
  }

  const customerId = await resolveOptionalAuthenticatedCustomerId(request, env);
  const orderNumber = generateOrderNumber();
  const formattedPhone = `+91 ${normalizedPhone}`;
  const fullStreetAddress = `${address}, ${area}`;
  const rpcItemsPayload = verifiedItems.map((i) => ({
    book_id: i.bookId,
    book_title: i.title,
    book_author: i.author,
    quantity: i.quantity,
    unit_price: i.unitPrice,
  }));

  const shippingSnapshot = {
    customerName,
    customerEmail,
    phone: formattedPhone,
    address: fullStreetAddress,
    street: address,
    area,
    city,
    state,
    pincode,
    orderNote: orderNote || undefined,
    paymentMethod: requestedPaymentMethod === 'Cash on Delivery' ? 'Cash on Delivery' : 'UPI / Card',
  };

  if (requestedPaymentMethod === 'Cash on Delivery') {
    const atomicCod = await supabaseServiceFetch(env, 'rpc/create_checkout_order_atomic', {
      method: 'POST',
      body: JSON.stringify({
        p_order_number: orderNumber,
        p_customer_id: customerId,
        p_customer_name: customerName,
        p_customer_email: customerEmail,
        p_customer_phone: formattedPhone,
        p_order_note: orderNote || null,
        p_order_status: 'Confirmed',
        p_payment_status: 'Pending COD',
        p_payment_method: 'Cash on Delivery',
        p_stock_state: 'committed',
        p_subtotal_amount: subtotal,
        p_shipping_fee: shippingFee,
        p_total_amount: totalAmount,
        p_shipping_address: shippingSnapshot,
        p_items: rpcItemsPayload,
        p_history_note: 'Cash on Delivery order placed via checkout',
        p_changed_by: customerId ? 'customer:cod' : 'guest:cod',
      }),
    });

    return jsonResponse({
      mode: 'cod',
      orderId: atomicCod.order_id,
      orderNumber: atomicCod.order_number || orderNumber,
      status: 'Confirmed',
      paymentStatus: 'Pending COD',
      subtotal,
      shippingFee,
      total: totalAmount,
      shippingSnapshot,
      items: verifiedItems,
    });
  }

  // Reserve stock atomically in Postgres FIRST so concurrent buyers cannot oversell last unit
  const keySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();
  const keyId = String(env.RAZORPAY_KEY_ID || '').trim();
  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials are not configured on the Cloudflare Worker.');
  }

  const atomicPending = await supabaseServiceFetch(env, 'rpc/create_checkout_order_atomic', {
    method: 'POST',
    body: JSON.stringify({
      p_order_number: orderNumber,
      p_customer_id: customerId,
      p_customer_name: customerName,
      p_customer_email: customerEmail,
      p_customer_phone: formattedPhone,
      p_order_note: orderNote || null,
      p_order_status: 'Payment Pending',
      p_payment_status: 'Payment Pending',
      p_payment_method: 'Razorpay',
      p_stock_state: 'reserved',
      p_subtotal_amount: subtotal,
      p_shipping_fee: shippingFee,
      p_total_amount: totalAmount,
      p_shipping_address: shippingSnapshot,
      p_items: rpcItemsPayload,
      p_history_note: 'Reserved stock for pending Razorpay checkout',
      p_changed_by: 'checkout',
    }),
  });

  const createdOrderId = String(atomicPending.order_id);
  let rzpOrder;
  try {
    rzpOrder = await razorpayFetch(env, 'orders', {
      method: 'POST',
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: orderNumber,
        payment_capture: 1,
        notes: {
          order_id: createdOrderId,
          order_number: orderNumber,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: formattedPhone,
          pincode,
        },
      }),
    });

    await supabaseServiceFetch(env, `orders?id=eq.${encodeURIComponent(createdOrderId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        razorpay_order_id: rzpOrder.id,
      }),
    });

    await supabaseServiceFetch(env, 'order_status_history', {
      method: 'POST',
      body: JSON.stringify({
        order_id: createdOrderId,
        old_status: 'Payment Pending',
        new_status: 'Payment Pending',
        payment_status: 'Payment Pending',
        note: `Awaiting Razorpay payment (${rzpOrder.id})`,
        changed_by: 'checkout',
      }),
    });
  } catch (err) {
    // Release stock reservation atomically if Razorpay order initialization failed
    await supabaseServiceFetch(env, 'rpc/rollback_uninitialized_checkout_order', {
      method: 'POST',
      body: JSON.stringify({ p_order_id: createdOrderId }),
    }).catch(() => {});
    throw err;
  }

  const failureToken = await computeHmacSha256Hex(
    keySecret,
    `fail:${createdOrderId}:${rzpOrder.id}`,
  );

  return jsonResponse({
    mode: 'razorpay',
    keyId,
    razorpayOrderId: rzpOrder.id,
    failureToken,
    amountPaise,
    currency: 'INR',
    orderId: createdOrderId,
    orderNumber,
    subtotal,
    shippingFee,
    total: totalAmount,
    shippingSnapshot,
    items: verifiedItems,
  });
}

async function handleVerifyPayment(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  const razorpayOrderId = String(body.razorpay_order_id || '').trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
  const razorpaySignature = String(body.razorpay_signature || '').trim();

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return jsonResponse({ error: 'Missing Razorpay verification parameters.' }, 400);
  }

  const keySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return jsonResponse({ error: 'Razorpay verification secret is missing on server.' }, 500);
  }

  const expectedSignature = await computeHmacSha256Hex(
    keySecret,
    `${razorpayOrderId}|${razorpayPaymentId}`,
  );
  if (!timingSafeEqualHex(expectedSignature, razorpaySignature)) {
    return jsonResponse({ error: 'Invalid payment signature. Verification failed.' }, 400);
  }

  // Load original order before capturing/confirming so amount and currency are verified first
  const orderRows = await supabaseServiceFetch(
    env,
    `orders?select=id,order_number,total_amount,currency,payment_status&razorpay_order_id=eq.${encodeURIComponent(razorpayOrderId)}&limit=1`,
  );
  const existingOrder = Array.isArray(orderRows) ? orderRows[0] : null;
  if (!existingOrder) {
    return jsonResponse({ error: 'Matching order record not found.' }, 404);
  }

  const expectedPaise = Math.round(Number(existingOrder.total_amount ?? 0) * 100);
  const expectedCurrency = String(existingOrder.currency || 'INR').toUpperCase();

  // Query Razorpay directly to confirm payment belongs to order, matches expected amount/currency, and is captured
  let payment = await razorpayFetch(env, `payments/${encodeURIComponent(razorpayPaymentId)}`);
  if (payment.order_id !== razorpayOrderId) {
    return jsonResponse({ error: 'Razorpay payment does not match order reference.' }, 400);
  }

  if (
    String(payment.currency || '').toUpperCase() !== expectedCurrency ||
    Number(payment.amount ?? 0) !== expectedPaise
  ) {
    return jsonResponse(
      { error: 'Payment amount or currency does not match the original order.' },
      400,
    );
  }

  if (payment.status === 'authorized') {
    payment = await razorpayFetch(env, `payments/${encodeURIComponent(razorpayPaymentId)}/capture`, {
      method: 'POST',
      body: JSON.stringify({
        amount: expectedPaise,
        currency: expectedCurrency,
      }),
    });
  }

  if (payment.status !== 'captured') {
    return jsonResponse(
      { error: `Payment status is "${payment.status}". Payment has not been captured.` },
      400,
    );
  }

  const confirmation = await supabaseServiceFetch(env, 'rpc/confirm_razorpay_order_payment', {
    method: 'POST',
    body: JSON.stringify({
      p_razorpay_order_id: razorpayOrderId,
      p_razorpay_payment_id: razorpayPaymentId,
      p_payment_method: String(payment.method || 'Razorpay'),
      p_amount_paise: Number(payment.amount ?? 0),
      p_currency: String(payment.currency || ''),
      p_event_key: `verify:${razorpayPaymentId}`,
      p_event_type: 'checkout.verify',
      p_payload: {
        payment_id: razorpayPaymentId,
        order_id: razorpayOrderId,
        method: payment.method || null,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
      },
    }),
  });

  return jsonResponse({
    verified: true,
    ...confirmation,
  });
}

async function handleMarkPaymentFailed(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request payload.' }, 400);
  }

  const razorpayOrderId = String(body.razorpay_order_id || '').trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
  const failureToken = String(body.failure_token || '').trim();
  const reason = String(body.reason || 'Payment failed or cancelled by customer').slice(0, 300);

  if (!razorpayOrderId || !failureToken) {
    return jsonResponse({ error: 'Unauthorized or incomplete failure notification.' }, 401);
  }

  const keySecret = String(env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) {
    return jsonResponse({ error: 'Server payment secret is not configured.' }, 500);
  }

  const orderRows = await supabaseServiceFetch(
    env,
    `orders?select=id,payment_status,razorpay_order_id&razorpay_order_id=eq.${encodeURIComponent(razorpayOrderId)}&limit=1`,
  );
  const existingOrder = Array.isArray(orderRows) ? orderRows[0] : null;
  if (!existingOrder) {
    return jsonResponse({ error: 'Matching order not found.' }, 404);
  }

  const expectedToken = await computeHmacSha256Hex(
    keySecret,
    `fail:${existingOrder.id}:${razorpayOrderId}`,
  );
  if (!timingSafeEqualHex(expectedToken, failureToken)) {
    return jsonResponse({ error: 'Invalid failure verification token.' }, 403);
  }

  if (existingOrder.payment_status === 'Paid') {
    return jsonResponse({ ok: false, reason: 'already_paid' }, 409);
  }

  // Verify with Razorpay API when a payment ID is supplied so spoofed/captured IDs cannot mark failed
  if (razorpayPaymentId) {
    const payment = await razorpayFetch(env, `payments/${encodeURIComponent(razorpayPaymentId)}`);
    if (payment.order_id !== razorpayOrderId) {
      return jsonResponse({ error: 'Payment reference does not match order.' }, 400);
    }
    if (payment.status === 'captured' || payment.status === 'authorized') {
      return jsonResponse({ error: 'Payment has succeeded and cannot be marked failed.' }, 409);
    }
  }

  const eventKey = razorpayPaymentId
    ? `client-fail:${razorpayPaymentId}`
    : `client-cancel:${razorpayOrderId}`;

  const result = await supabaseServiceFetch(env, 'rpc/record_razorpay_payment_failure', {
    method: 'POST',
    body: JSON.stringify({
      p_razorpay_order_id: razorpayOrderId,
      p_razorpay_payment_id: razorpayPaymentId || null,
      p_reason: reason,
      p_event_key: eventKey,
      p_event_type: 'checkout.client_failure',
      p_payload: { reason, razorpay_payment_id: razorpayPaymentId || null },
    }),
  });

  return jsonResponse(result);
}

async function handleRazorpayWebhook(request, env) {
  const webhookSecret = String(env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    return jsonResponse({ error: 'Razorpay webhook secret is not configured.' }, 500);
  }

  const signature = request.headers.get('x-razorpay-signature') || '';
  const rawBody = await request.text();
  if (!signature || !rawBody) {
    return jsonResponse({ error: 'Missing webhook signature or body.' }, 400);
  }

  const expectedSignature = await computeHmacSha256Hex(webhookSecret, rawBody);
  if (!timingSafeEqualHex(expectedSignature, signature)) {
    return jsonResponse({ error: 'Invalid webhook signature.' }, 400);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Malformed webhook JSON.' }, 400);
  }

  const eventName = String(event?.event || 'unknown');
  const eventIdHeader = request.headers.get('x-razorpay-event-id');
  const paymentEntity = event?.payload?.payment?.entity || null;
  const orderEntity = event?.payload?.order?.entity || null;

  const razorpayOrderId = String(
    paymentEntity?.order_id || orderEntity?.id || '',
  ).trim();
  const razorpayPaymentId = String(paymentEntity?.id || '').trim();

  if (!razorpayOrderId) {
    return jsonResponse({ received: true, ignored: 'missing_order_id' });
  }

  const eventKey = eventIdHeader
    ? `wh:${eventIdHeader}`
    : `wh:${eventName}:${razorpayPaymentId || razorpayOrderId}`;

  if (eventName === 'payment.captured' || eventName === 'order.paid') {
    if (!razorpayPaymentId || !paymentEntity) {
      return jsonResponse({ received: true, ignored: 'missing_payment_entity' });
    }
    if (paymentEntity.order_id && paymentEntity.order_id !== razorpayOrderId) {
      return jsonResponse({ error: 'Webhook payment order mismatch.' }, 400);
    }
    if (paymentEntity.status && paymentEntity.status !== 'captured' && paymentEntity.captured !== true) {
      return jsonResponse({ received: true, ignored: `payment_status_${paymentEntity.status}` });
    }

    const confirmation = await supabaseServiceFetch(env, 'rpc/confirm_razorpay_order_payment', {
      method: 'POST',
      body: JSON.stringify({
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId,
        p_payment_method: String(paymentEntity.method || 'Razorpay'),
        p_amount_paise: Number(paymentEntity.amount ?? 0),
        p_currency: String(paymentEntity.currency || ''),
        p_event_key: eventKey,
        p_event_type: eventName,
        p_payload: event,
      }),
    });

    return jsonResponse({ received: true, confirmation });
  }

  if (eventName === 'payment.failed') {
    const reason =
      paymentEntity?.error_description ||
      paymentEntity?.error_reason ||
      'Razorpay webhook reported payment failure';
    const result = await supabaseServiceFetch(env, 'rpc/record_razorpay_payment_failure', {
      method: 'POST',
      body: JSON.stringify({
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_payment_id: razorpayPaymentId || null,
        p_reason: String(reason),
        p_event_key: eventKey,
        p_event_type: eventName,
        p_payload: event,
      }),
    });
    return jsonResponse({ received: true, result });
  }

  return jsonResponse({ received: true, ignored: eventName });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    try {
      if (url.pathname === '/api/checkout/create-order' && request.method === 'POST') {
        return await handleCreateCheckoutOrder(request, env);
      }
      if (url.pathname === '/api/checkout/verify-payment' && request.method === 'POST') {
        return await handleVerifyPayment(request, env);
      }
      if (url.pathname === '/api/checkout/mark-failed' && request.method === 'POST') {
        return await handleMarkPaymentFailed(request, env);
      }
      if (url.pathname === '/api/webhooks/razorpay' && request.method === 'POST') {
        return await handleRazorpayWebhook(request, env);
      }
      if (url.pathname.startsWith('/api/')) {
        return jsonResponse({ error: 'API route not found.' }, 404);
      }
    } catch (err) {
      return jsonResponse(
        { error: err instanceof Error ? err.message : 'Internal server error.' },
        500,
      );
    }

    return env.ASSETS.fetch(request);
  },
};
