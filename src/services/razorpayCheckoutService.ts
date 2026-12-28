import { supabase } from '../lib/supabase';

export interface CheckoutOrderPayload {
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  orderNote?: string;
  paymentMethod: 'Razorpay' | 'Cash on Delivery';
  items: Array<{ bookId: string; quantity: number }>;
}

export interface CreateOrderResponse {
  mode: 'razorpay' | 'cod';
  keyId?: string;
  razorpayOrderId?: string;
  failureToken?: string;
  amountPaise?: number;
  currency?: string;
  orderId: string;
  orderNumber: string;
  status?: string;
  paymentStatus?: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: Array<{
    bookId: string;
    title: string;
    author: string;
    unitPrice: number;
    quantity: number;
  }>;
}

export interface VerifyPaymentResponse {
  verified: boolean;
  already_paid?: boolean;
  order_id: string;
  order_number: string;
  payment_status: string;
  order_status: string;
  total_amount: number;
  subtotal_amount: number;
  shipping_fee: number;
  payment_method?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: Record<string, unknown>) => void) => void;
    };
  }
}

export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return digits;
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]\d{9}$/.test(digits.slice(1))) {
    return digits.slice(1);
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return null;
}

export function isValidIndianPincode(raw: string): boolean {
  return /^[1-9]\d{5}$/.test(raw.trim());
}

let scriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptPromise = null;
          reject(new Error('Failed to load Razorpay Checkout script.'));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Unable to load Razorpay Checkout. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

async function getOptionalAccessTokenHeader(): Promise<Record<string, string>> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch {
    // Guest checkout works without a session token
  }
  return {};
}

async function parseJsonApiResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(
        res.status === 404
          ? 'Checkout API endpoint is unavailable. Run Cloudflare Worker or deploy updated worker.js.'
          : 'Unexpected response from payment server.',
      );
    }
  }

  if (!res.ok) {
    throw new Error(String(parsed.error || `Request failed (${res.status})`));
  }
  return parsed as T;
}

export async function createCheckoutOrderOnServer(
  payload: CheckoutOrderPayload,
): Promise<CreateOrderResponse> {
  const authHeader = await getOptionalAccessTokenHeader();
  const res = await fetch('/api/checkout/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonApiResponse<CreateOrderResponse>(res);
}

export async function verifyRazorpayPaymentOnServer(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifyPaymentResponse> {
  const res = await fetch('/api/checkout/verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonApiResponse<VerifyPaymentResponse>(res);
}

export async function recordRazorpayFailureOnServer(payload: {
  razorpay_order_id: string;
  failure_token: string;
  razorpay_payment_id?: string;
  reason?: string;
}): Promise<void> {
  try {
    await fetch('/api/checkout/mark-failed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking audit log
  }
}
