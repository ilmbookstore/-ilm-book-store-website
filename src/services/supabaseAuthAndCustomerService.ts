import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { AdminUser, CartItem, CustomerRecord, Order } from '../types';

function isMissingRelationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    Boolean(error.message && /relation .* does not exist/i.test(error.message))
  );
}

const ALLOWED_ADMIN_ROLES = new Set(['admin', 'owner', 'super_admin', 'superadmin']);

function isAllowedAdminRole(role: unknown): boolean {
  return typeof role === 'string' && ALLOWED_ADMIN_ROLES.has(role.trim().toLowerCase());
}

// ---------------------------------------------------------------------------
// Admin Authentication (Strictly verified against public.admin_users)
// ---------------------------------------------------------------------------

export async function checkCurrentAdminUser(): Promise<AdminUser | null> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    return null;
  }

  const user = session.user;
  const { data, error } = await supabase
    .from('admin_users')
    .select('id, user_id, full_name, role, is_active, created_at')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data || !isAllowedAdminRole(data.role)) {
    return null;
  }

  return {
    id: data.id,
    userId: data.user_id,
    fullName: data.full_name || user.email || 'Store Admin',
    email: user.email || '',
    role: data.role || 'admin',
    isActive: Boolean(data.is_active),
    createdAt: data.created_at,
  };
}

export async function signInAdminWithPassword(
  email: string,
  password: string,
): Promise<AdminUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || 'Invalid admin email or password.');
  }

  const { data: adminRow, error: adminError } = await supabase
    .from('admin_users')
    .select('id, user_id, full_name, role, is_active, created_at')
    .eq('user_id', data.user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (adminError) {
    await supabase.auth.signOut();
    throw new Error(
      `Admin verification failed (${adminError.message}). Ensure admin_users RLS policies are applied.`,
    );
  }

  if (!adminRow || !isAllowedAdminRole(adminRow.role)) {
    await supabase.auth.signOut();
    throw new Error(
      'Access denied. This account is not an authorised active administrator.',
    );
  }

  return {
    id: adminRow.id,
    userId: adminRow.user_id,
    fullName: adminRow.full_name || data.user.email || 'Store Admin',
    email: data.user.email || email.trim(),
    role: adminRow.role || 'admin',
    isActive: Boolean(adminRow.is_active),
    createdAt: adminRow.created_at,
  };
}

export async function signOutSupabase(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

// ---------------------------------------------------------------------------
// Customer Authentication & Profile
// ---------------------------------------------------------------------------

export async function ensureCustomerRecord(
  authUser: User,
  overrides?: { fullName?: string; phone?: string },
): Promise<CustomerRecord> {
  const { data: existing, error: fetchError } = await supabase
    .from('customers')
    .select('id, auth_user_id, email, full_name, phone, created_at')
    .eq('auth_user_id', authUser.id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Unable to load customer profile: ${fetchError.message}`);
  }

  if (existing) {
    return {
      id: existing.id,
      authUserId: existing.auth_user_id,
      email: existing.email || authUser.email || '',
      fullName: existing.full_name || '',
      phone: existing.phone || '',
      createdAt: existing.created_at,
    };
  }

  const metadataName =
    typeof authUser.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : '';
  const metadataPhone =
    typeof authUser.user_metadata?.phone === 'string'
      ? authUser.user_metadata.phone
      : '';

  const payload = {
    auth_user_id: authUser.id,
    email: authUser.email || '',
    full_name:
      overrides?.fullName?.trim() ||
      metadataName ||
      (authUser.email ? authUser.email.split('@')[0] : 'Customer'),
    phone: overrides?.phone?.trim() || metadataPhone || '',
  };

  const { data: created, error: insertError } = await supabase
    .from('customers')
    .insert(payload)
    .select('id, auth_user_id, email, full_name, phone, created_at')
    .single();

  if (insertError) {
    throw new Error(`Unable to create customer profile: ${insertError.message}`);
  }

  return {
    id: created.id,
    authUserId: created.auth_user_id,
    email: created.email || '',
    fullName: created.full_name || '',
    phone: created.phone || '',
    createdAt: created.created_at,
  };
}

export async function signInCustomerWithPassword(
  email: string,
  password: string,
): Promise<{ user: User; customer: CustomerRecord }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    throw new Error(error?.message || 'Invalid email or password.');
  }

  const customer = await ensureCustomerRecord(data.user);
  return { user: data.user, customer };
}

export async function signUpCustomerWithPassword(params: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}): Promise<{ user: User | null; customer: CustomerRecord | null; needsEmailConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        phone: params.phone?.trim() || '',
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data.session || !data.user) {
    return {
      user: data.user ?? null,
      customer: null,
      needsEmailConfirmation: true,
    };
  }

  const customer = await ensureCustomerRecord(data.user, {
    fullName: params.fullName,
    phone: params.phone,
  });

  return {
    user: data.user,
    customer,
    needsEmailConfirmation: false,
  };
}

export async function updateCustomerRecord(
  customerId: string,
  updates: { fullName: string; phone: string },
): Promise<CustomerRecord> {
  const { data, error } = await supabase
    .from('customers')
    .update({
      full_name: updates.fullName.trim(),
      phone: updates.phone.trim(),
    })
    .eq('id', customerId)
    .select('id, auth_user_id, email, full_name, phone, created_at')
    .single();

  if (error) {
    throw new Error(`Unable to update customer details: ${error.message}`);
  }

  return {
    id: data.id,
    authUserId: data.auth_user_id,
    email: data.email || '',
    fullName: data.full_name || '',
    phone: data.phone || '',
    createdAt: data.created_at,
  };
}

// ---------------------------------------------------------------------------
// Customer Wishlists (Authenticated customer only via RLS)
// ---------------------------------------------------------------------------

export async function fetchCustomerWishlistBookIds(
  customerId: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('wishlists')
    .select('book_id')
    .eq('customer_id', customerId);

  if (error) {
    if (isMissingRelationError(error)) return [];
    throw new Error(`Unable to load wishlist: ${error.message}`);
  }

  return (data ?? []).map((row) => String(row.book_id));
}

export async function addCustomerWishlistItem(
  customerId: string,
  bookId: string,
): Promise<void> {
  const { error } = await supabase
    .from('wishlists')
    .upsert({ customer_id: customerId, book_id: bookId }, { onConflict: 'customer_id,book_id' });

  if (error) {
    throw new Error(`Unable to save wishlist item: ${error.message}`);
  }
}

export async function removeCustomerWishlistItem(
  customerId: string,
  bookId: string,
): Promise<void> {
  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('customer_id', customerId)
    .eq('book_id', bookId);

  if (error) {
    throw new Error(`Unable to remove wishlist item: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Customer Cart (Authenticated customer DB sync)
// ---------------------------------------------------------------------------

export async function fetchCustomerCartItems(customerId: string): Promise<CartItem[]> {
  const { data, error } = await supabase
    .from('cart_items')
    .select('book_id, quantity')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: true });

  if (error) {
    if (isMissingRelationError(error)) return [];
    throw new Error(`Unable to load saved cart: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    bookId: String(row.book_id),
    quantity: Math.max(1, Number(row.quantity ?? 1)),
  }));
}

export async function upsertCustomerCartItem(
  customerId: string,
  bookId: string,
  quantity: number,
): Promise<void> {
  if (quantity <= 0) {
    await removeCustomerCartItem(customerId, bookId);
    return;
  }

  const { error } = await supabase
    .from('cart_items')
    .upsert(
      {
        customer_id: customerId,
        book_id: bookId,
        quantity,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'customer_id,book_id' },
    );

  if (error && !isMissingRelationError(error)) {
    throw new Error(`Unable to sync cart item: ${error.message}`);
  }
}

export async function removeCustomerCartItem(
  customerId: string,
  bookId: string,
): Promise<void> {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('customer_id', customerId)
    .eq('book_id', bookId);

  if (error && !isMissingRelationError(error)) {
    throw new Error(`Unable to remove cart item: ${error.message}`);
  }
}

export async function clearCustomerCart(customerId: string): Promise<void> {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('customer_id', customerId);

  if (error && !isMissingRelationError(error)) {
    throw new Error(`Unable to clear cart: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Customer Orders in Supabase
// ---------------------------------------------------------------------------

function parseShippingAddress(raw: unknown): {
  customerName?: string;
  customerEmail?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  paymentMethod?: string;
} {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? parsed : { address: raw };
    } catch {
      return { address: raw };
    }
  }
  if (typeof raw === 'object') {
    return raw as Record<string, string>;
  }
  return {};
}

export async function createSupabaseOrder(params: {
  customerId: string;
  orderNumber: string;
  paymentMethod: string;
  totalAmount: number;
  shippingAddress: {
    customerName: string;
    customerEmail: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: string;
  };
  items: Array<{ bookId: string; quantity: number; unitPrice: number }>;
}): Promise<string> {
  const paymentStatus =
    params.paymentMethod === 'Cash on Delivery' ? 'Pending COD' : 'Pending';
  const { data: orderRow, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_number: params.orderNumber,
      customer_id: params.customerId,
      order_status: 'Pending',
      payment_status: paymentStatus,
      total_amount: params.totalAmount,
      shipping_address: params.shippingAddress,
    })
    .select('id')
    .single();

  if (orderError || !orderRow) {
    throw new Error(orderError?.message || 'Unable to save order in database.');
  }

  if (params.items.length > 0) {
    const itemPayload = params.items.map((item) => ({
      order_id: orderRow.id,
      book_id: item.bookId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    }));

    const { error: itemsError } = await supabase.from('order_items').insert(itemPayload);
    if (itemsError) {
      throw new Error(`Order created, but failed to save line items: ${itemsError.message}`);
    }
  }

  return orderRow.id;
}

export async function fetchCustomerOrdersFromSupabase(
  customer: CustomerRecord,
): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_number, order_status, payment_status, total_amount, shipping_address, created_at, order_items(id, book_id, quantity, unit_price, books(title, author))',
    )
    .eq('customer_id', customer.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Unable to load customer orders: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const addr = parseShippingAddress(row.shipping_address);
    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    const mappedItems = rawItems.map((item) => {
      const bookObj = Array.isArray(item.books) ? item.books[0] : item.books;
      return {
        bookId: String(item.book_id),
        title: bookObj?.title || 'Book',
        author: bookObj?.author || '',
        price: Number(item.unit_price ?? 0),
        quantity: Number(item.quantity ?? 1),
      };
    });
    const subtotal = mappedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const total = Number(row.total_amount ?? subtotal);

    return {
      id: String(row.id),
      orderNumber: String(row.order_number || row.id),
      userId: customer.authUserId,
      customerName: addr.customerName || customer.fullName,
      customerEmail: addr.customerEmail || customer.email,
      phone: addr.phone || customer.phone,
      address: addr.address || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      paymentMethod:
        addr.paymentMethod === 'Cash on Delivery' || row.payment_status === 'Pending COD'
          ? 'Cash on Delivery'
          : 'UPI / Card',
      items: mappedItems,
      subtotal,
      shippingFee: Math.max(0, total - subtotal),
      total,
      status: (row.order_status || 'Pending') as Order['status'],
      createdAt: String(row.created_at),
      updatedAt: String(row.created_at),
    };
  });
}
