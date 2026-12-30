import { supabase } from '../lib/supabase';
import type {
  AdminCartRecord,
  AdminCustomerSummary,
  AdminOrderRecord,
  AdminWishlistRecord,
  BestSellerRecord,
  Book,
  Category,
  CustomerReview,
  CustomerReviewStatus,
  HeroTrendingSlot,
  StoreConfig,
} from '../types';

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------------------------------------------------------------------------
// Storage Image Uploads (store-images bucket, Admin RLS enforced)
// ---------------------------------------------------------------------------

export async function uploadStoreImage(
  file: File,
  folder: 'books' | 'categories',
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeBase = slugify(file.name.replace(/\.[^/.]+$/, '')) || 'image';
  const filePath = `${folder}/${Date.now()}-${safeBase}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('store-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Image upload failed: ${uploadError.message}. Verify the "store-images" bucket and admin storage policies exist in Supabase.`,
    );
  }

  const { data } = supabase.storage.from('store-images').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    throw new Error('Image uploaded, but could not generate public URL.');
  }
  return data.publicUrl;
}

// ---------------------------------------------------------------------------
// Admin Books CRUD (All books, active + inactive)
// ---------------------------------------------------------------------------

export interface AdminBookInput {
  id?: string;
  title: string;
  author: string;
  publisher: string;
  language: string;
  categoryId: string | null;
  description: string;
  sellingPrice: number;
  originalPrice: number;
  stock: number;
  isbn: string;
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  newArrivalOrder: number;
}

export async function fetchAllBooksForAdmin(): Promise<Book[]> {
  const { data, error } = await supabase
    .from('books')
    .select(
      'id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, is_featured, is_new_arrival, new_arrival_order, image_url, created_at, categories(id, name, slug, is_active)',
    )
    .order('created_at', { ascending: false });

  if (error) {
    // Fallback if extended columns have not been migrated yet
    if (error.code === '42703' || error.code === 'PGRST204') {
      const base = await supabase
        .from('books')
        .select(
          'id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active)',
        )
        .order('created_at', { ascending: false });
      if (base.error) throw new Error(base.error.message);
      return (base.data ?? []).map((row) => mapAdminBookRow(row));
    }
    throw new Error(`Failed to fetch admin books: ${error.message}`);
  }

  return (data ?? []).map((row) => mapAdminBookRow(row));
}

function mapAdminBookRow(row: Record<string, unknown>): Book {
  const regularPrice = Number(row.price ?? 0);
  const rawSalePrice =
    row.sale_price !== null && row.sale_price !== undefined ? Number(row.sale_price) : null;
  const hasDiscount =
    rawSalePrice !== null &&
    !Number.isNaN(rawSalePrice) &&
    rawSalePrice > 0 &&
    rawSalePrice < regularPrice;
  const catRel = row.categories as
    | { id?: string; name?: string; slug?: string }
    | Array<{ id?: string; name?: string; slug?: string }>
    | null;
  const joinedCat = Array.isArray(catRel) ? catRel[0] : catRel;

  return {
    id: String(row.id),
    title: String(row.title || ''),
    slug: row.slug ? String(row.slug) : null,
    author: String(row.author || ''),
    publisher: String(row.publisher || 'Ilm Book Store'),
    language: String(row.language || 'English'),
    categoryId: row.category_id ? String(row.category_id) : null,
    category: joinedCat?.name || 'Uncategorized',
    categorySlug: joinedCat?.slug || null,
    price: hasDiscount ? rawSalePrice! : regularPrice,
    originalPrice: regularPrice,
    salePrice: rawSalePrice,
    stock: Math.max(0, Number(row.stock ?? 0)),
    isbn: String(row.isbn || ''),
    description: String(row.description || ''),
    imageUrl: row.image_url ? String(row.image_url) : null,
    isActive: row.is_active !== false,
    isFeatured: Boolean(row.is_featured),
    isFeaturedQuran: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    newArrivalOrder: Number(row.new_arrival_order ?? 0),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.created_at || ''),
  };
}

export async function saveBookForAdmin(input: AdminBookInput): Promise<void> {
  const selling = Math.max(0, Number(input.sellingPrice));
  const original = Math.max(selling, Number(input.originalPrice || selling));
  const salePrice = selling < original ? selling : null;
  const baseSlug = slugify(input.title) || `book-${Date.now()}`;

  const payload = {
    title: input.title.trim(),
    slug: input.id ? undefined : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`,
    author: input.author.trim(),
    publisher: input.publisher.trim() || 'Ilm Book Store',
    language: input.language.trim() || 'English',
    category_id: input.categoryId || null,
    description: input.description.trim(),
    price: original,
    sale_price: salePrice,
    stock: Math.max(0, Math.floor(Number(input.stock || 0))),
    isbn: input.isbn.trim() || null,
    image_url: input.imageUrl?.trim() || null,
    is_active: Boolean(input.isActive),
    is_featured: Boolean(input.isFeatured),
    is_new_arrival: Boolean(input.isNewArrival),
    new_arrival_order: Math.max(0, Math.floor(Number(input.newArrivalOrder || 0))),
  };

  if (input.id) {
    const { slug: _ignoreSlug, ...updatePayload } = payload;
    const { error } = await supabase.from('books').update(updatePayload).eq('id', input.id);
    if (error) {
      throw new Error(`Failed to update book: ${error.message}`);
    }
  } else {
    const { error } = await supabase.from('books').insert(payload);
    if (error) {
      throw new Error(`Failed to add book: ${error.message}`);
    }
  }
}

export async function patchBookFlagsForAdmin(
  bookId: string,
  updates: Partial<{
    is_active: boolean;
    is_featured: boolean;
    is_new_arrival: boolean;
    new_arrival_order: number;
    category_id: string | null;
  }>,
): Promise<void> {
  const { error } = await supabase.from('books').update(updates).eq('id', bookId);
  if (error) {
    throw new Error(`Failed to update book setting: ${error.message}`);
  }
}

export async function deleteBookForAdmin(bookId: string): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', bookId);
  if (error) {
    throw new Error(
      `Failed to delete book: ${error.message}. If the book is referenced by existing orders, deactivate the listing instead.`,
    );
  }
}

// ---------------------------------------------------------------------------
// Admin Categories CRUD
// ---------------------------------------------------------------------------

export async function fetchAllCategoriesForAdmin(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, image_url, is_active, created_at')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch categories: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description ? String(row.description) : null,
    imageUrl: row.image_url ? String(row.image_url) : null,
    isActive: row.is_active !== false,
    createdAt: String(row.created_at || ''),
  }));
}

export async function saveCategoryForAdmin(input: {
  id?: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
}): Promise<void> {
  const cleanName = input.name.trim();
  const cleanSlug = slugify(cleanName);
  if (!cleanName || !cleanSlug) {
    throw new Error('Category name is required.');
  }

  if (input.id) {
    const { error } = await supabase
      .from('categories')
      .update({
        name: cleanName,
        slug: cleanSlug,
        description: input.description?.trim() || null,
        image_url: input.imageUrl?.trim() || null,
        is_active: input.isActive,
      })
      .eq('id', input.id);

    if (error) {
      throw new Error(`Failed to update category: ${error.message}`);
    }
    return;
  }

  // Prevent duplicates by name or slug
  const { data: existing } = await supabase
    .from('categories')
    .select('id, name')
    .or(`slug.eq.${cleanSlug},name.ilike.${cleanName}`)
    .maybeSingle();

  if (existing) {
    throw new Error(`A category named "${existing.name}" already exists.`);
  }

  const { error } = await supabase.from('categories').insert({
    name: cleanName,
    slug: cleanSlug,
    description: input.description?.trim() || null,
    image_url: input.imageUrl?.trim() || null,
    is_active: input.isActive,
  });

  if (error) {
    throw new Error(`Failed to add category: ${error.message}`);
  }
}

export async function deleteCategorySafelyForAdmin(categoryId: string): Promise<void> {
  const { count, error: countError } = await supabase
    .from('books')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', categoryId);

  if (countError) {
    throw new Error(`Unable to verify category usage: ${countError.message}`);
  }

  if ((count ?? 0) > 0) {
    throw new Error(
      `Cannot delete this category because ${count} book(s) are still assigned to it. Reassign those books first.`,
    );
  }

  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  if (error) {
    throw new Error(`Failed to delete category: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Store Config
// ---------------------------------------------------------------------------

export async function saveStoreConfigInSupabase(config: StoreConfig): Promise<void> {
  const { error } = await supabase.from('store_config').upsert(
    {
      id: 'main',
      announcements: config.announcements,
      cod_enabled: config.codEnabled,
      free_shipping_threshold: config.freeShippingThreshold,
      whatsapp_number: config.whatsappNumber,
      store_email: config.storeEmail,
      show_new_arrivals: config.showNewArrivals !== false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    throw new Error(`Failed to save store configuration: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Views: Orders, Customers, Wishlists, Carts
// ---------------------------------------------------------------------------

export async function fetchAdminOrders(): Promise<AdminOrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_number, customer_id, order_status, payment_status, total_amount, shipping_address, created_at, customers(full_name, email, phone), order_items(id, book_id, quantity, unit_price, books(title, image_url))',
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load orders: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const customerRel = Array.isArray(row.customers) ? row.customers[0] : row.customers;
    const addr =
      typeof row.shipping_address === 'object' && row.shipping_address !== null
        ? (row.shipping_address as Record<string, unknown>)
        : null;
    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];

    return {
      id: String(row.id),
      orderNumber: String(row.order_number || row.id),
      customerId: String(row.customer_id),
      customerName:
        customerRel?.full_name || String(addr?.customerName || 'Customer'),
      customerEmail:
        customerRel?.email || String(addr?.customerEmail || ''),
      customerPhone:
        customerRel?.phone || String(addr?.phone || ''),
      orderStatus: String(row.order_status || 'Pending'),
      paymentStatus: String(row.payment_status || 'Pending'),
      totalAmount: Number(row.total_amount ?? 0),
      shippingAddress: row.shipping_address as Record<string, unknown> | string | null,
      createdAt: String(row.created_at),
      items: rawItems.map((item) => {
        const bookRel = Array.isArray(item.books) ? item.books[0] : item.books;
        return {
          id: String(item.id),
          bookId: String(item.book_id),
          bookTitle: bookRel?.title || 'Book',
          bookImageUrl: bookRel?.image_url || null,
          quantity: Number(item.quantity ?? 1),
          unitPrice: Number(item.unit_price ?? 0),
        };
      }),
    };
  });
}

export async function updateAdminOrderStatus(
  orderId: string,
  orderStatus: string,
  paymentStatus?: string,
): Promise<void> {
  const payload: Record<string, string> = { order_status: orderStatus };
  if (paymentStatus) payload.payment_status = paymentStatus;

  const { error } = await supabase.from('orders').update(payload).eq('id', orderId);
  if (error) {
    throw new Error(`Failed to update order status: ${error.message}`);
  }
}

export async function fetchAdminCustomers(): Promise<AdminCustomerSummary[]> {
  const [{ data: customers, error: custError }, { data: orders }] = await Promise.all([
    supabase
      .from('customers')
      .select('id, auth_user_id, email, full_name, phone, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('customer_id, total_amount, created_at'),
  ]);

  if (custError) {
    throw new Error(`Failed to load customers: ${custError.message}`);
  }

  const orderStats = new Map<
    string,
    { count: number; total: number; lastAt: string | null }
  >();
  for (const order of orders ?? []) {
    const cid = String(order.customer_id);
    const current = orderStats.get(cid) ?? { count: 0, total: 0, lastAt: null };
    current.count += 1;
    current.total += Number(order.total_amount ?? 0);
    if (!current.lastAt || String(order.created_at) > current.lastAt) {
      current.lastAt = String(order.created_at);
    }
    orderStats.set(cid, current);
  }

  return (customers ?? []).map((row) => {
    const stats = orderStats.get(String(row.id)) ?? {
      count: 0,
      total: 0,
      lastAt: null,
    };
    return {
      id: String(row.id),
      authUserId: String(row.auth_user_id),
      email: String(row.email || ''),
      fullName: String(row.full_name || 'Customer'),
      phone: String(row.phone || ''),
      createdAt: String(row.created_at),
      orderCount: stats.count,
      totalSpent: stats.total,
      lastOrderAt: stats.lastAt,
    };
  });
}

export async function fetchAdminWishlists(): Promise<AdminWishlistRecord[]> {
  const { data, error } = await supabase
    .from('wishlists')
    .select(
      'id, customer_id, book_id, created_at, customers(full_name, email), books(title, author, price, sale_price, image_url)',
    )
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return [];
    throw new Error(`Failed to load wishlists: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const custRel = Array.isArray(row.customers) ? row.customers[0] : row.customers;
    const bookRel = Array.isArray(row.books) ? row.books[0] : row.books;
    const price = Number(bookRel?.sale_price ?? bookRel?.price ?? 0);
    return {
      id: String(row.id),
      customerId: String(row.customer_id),
      customerName: custRel?.full_name || 'Customer',
      customerEmail: custRel?.email || '',
      bookId: String(row.book_id),
      bookTitle: bookRel?.title || 'Book',
      bookAuthor: bookRel?.author || '',
      bookPrice: price,
      bookImageUrl: bookRel?.image_url || null,
      createdAt: String(row.created_at),
    };
  });
}

export async function fetchAdminCarts(): Promise<AdminCartRecord[]> {
  const { data, error } = await supabase
    .from('cart_items')
    .select(
      'id, customer_id, book_id, quantity, updated_at, customers(full_name, email), books(title, price, sale_price, image_url)',
    )
    .order('updated_at', { ascending: false });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return [];
    throw new Error(`Failed to load customer carts: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const custRel = Array.isArray(row.customers) ? row.customers[0] : row.customers;
    const bookRel = Array.isArray(row.books) ? row.books[0] : row.books;
    const price = Number(bookRel?.sale_price ?? bookRel?.price ?? 0);
    return {
      id: String(row.id),
      customerId: String(row.customer_id),
      customerName: custRel?.full_name || 'Customer',
      customerEmail: custRel?.email || '',
      bookId: String(row.book_id),
      bookTitle: bookRel?.title || 'Book',
      bookPrice: price,
      bookImageUrl: bookRel?.image_url || null,
      quantity: Math.max(1, Number(row.quantity ?? 1)),
      updatedAt: String(row.updated_at),
    };
  });
}

// ---------------------------------------------------------------------------
// Admin Customer Reviews CRUD
// ---------------------------------------------------------------------------

export async function fetchAdminReviews(): Promise<CustomerReview[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(
      'id, customer_name, customer_email, rating, review_title, review_message, book_id, status, is_featured, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') return [];
    throw new Error(`Failed to load customer reviews: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    customerName: String(row.customer_name || ''),
    customerEmail: String(row.customer_email || ''),
    rating: Math.min(5, Math.max(1, Number(row.rating ?? 5))),
    reviewTitle: row.review_title ? String(row.review_title) : '',
    reviewMessage: String(row.review_message || ''),
    bookId: row.book_id ? String(row.book_id) : null,
    status: (row.status as CustomerReviewStatus) || 'pending',
    isFeatured: Boolean(row.is_featured),
    createdAt: String(row.created_at),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  }));
}

export async function updateAdminReview(
  reviewId: string,
  updates: Partial<{
    customer_name: string;
    customer_email: string;
    rating: number;
    review_title: string | null;
    review_message: string;
    status: CustomerReviewStatus;
    is_featured: boolean;
  }>,
): Promise<void> {
  const payload = { ...updates };
  if (payload.status && payload.status !== 'approved') {
    payload.is_featured = false;
  }

  const { error } = await supabase
    .from('reviews')
    .update(payload)
    .eq('id', reviewId);

  if (error) {
    throw new Error(`Failed to update review: ${error.message}`);
  }
}

export async function deleteAdminReview(reviewId: string): Promise<void> {
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
  if (error) {
    throw new Error(`Failed to delete review: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Hero Trending Books Management (Positions 1 to 4)
// ---------------------------------------------------------------------------

export async function fetchHeroTrendingBooksForAdmin(): Promise<{
  slots: HeroTrendingSlot[];
  tableMissing: boolean;
}> {
  const { data, error } = await supabase
    .from('hero_trending_books')
    .select(
      'position, book_id, updated_at, books(id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active))',
    )
    .order('position', { ascending: true });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return {
        slots: ([1, 2, 3, 4] as const).map((pos) => ({
          position: pos,
          bookId: null,
          book: null,
        })),
        tableMissing: true,
      };
    }
    throw new Error(`Failed to load Hero Trending Books: ${error.message}`);
  }

  const slotMap = new Map<number, HeroTrendingSlot>();
  for (const row of data ?? []) {
    const pos = Number(row.position);
    if (pos < 1 || pos > 4) continue;
    const rawRel = row.books as unknown;
    const rawBook = Array.isArray(rawRel) ? rawRel[0] : rawRel;
    const mappedBook =
      rawBook && typeof rawBook === 'object'
        ? mapAdminBookRow(rawBook as Record<string, unknown>)
        : null;

    slotMap.set(pos, {
      position: pos as 1 | 2 | 3 | 4,
      bookId: row.book_id ? String(row.book_id) : null,
      book: mappedBook,
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    });
  }

  return {
    slots: ([1, 2, 3, 4] as const).map(
      (pos) =>
        slotMap.get(pos) ?? {
          position: pos,
          bookId: null,
          book: null,
        },
    ),
    tableMissing: false,
  };
}

export async function saveHeroTrendingBooksForAdmin(
  slots: Array<{ position: 1 | 2 | 3 | 4; bookId: string | null }>,
): Promise<void> {
  if (slots.length !== 4) {
    throw new Error('Exactly 4 hero book positions (1 to 4) are required.');
  }

  const seenBookIds = new Set<string>();
  const normalized = ([1, 2, 3, 4] as const).map((pos) => {
    const match = slots.find((s) => s.position === pos);
    const bookId = match?.bookId ? String(match.bookId).trim() : null;
    if (bookId) {
      if (seenBookIds.has(bookId)) {
        throw new Error('The same book cannot be assigned to multiple hero positions.');
      }
      seenBookIds.add(bookId);
    }
    return { position: pos, bookId };
  });

  const { error } = await supabase.rpc('save_hero_trending_books', {
    p_slots: normalized,
  });

  if (error) {
    if (error.code === 'PGRST202' || error.code === '42883' || error.code === '42P01') {
      throw new Error(
        'Database setup required: run supabase/migrations/007_hero_trending_books.sql in Supabase SQL Editor first.',
      );
    }
    throw new Error(`Failed to save Hero Trending Books: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Best Sellers Management
// ---------------------------------------------------------------------------

export async function fetchBestSellersForAdmin(): Promise<{
  items: BestSellerRecord[];
  tableMissing: boolean;
}> {
  const { data, error } = await supabase
    .from('best_sellers')
    .select(
      'id, book_id, is_active, display_order, created_at, updated_at, books(id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, is_featured, is_new_arrival, new_arrival_order, image_url, created_at, categories(id, name, slug, is_active))',
    )
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return { items: [], tableMissing: true };
    }
    throw new Error(`Failed to load Best Sellers: ${error.message}`);
  }

  const items: BestSellerRecord[] = [];
  for (const row of data ?? []) {
    const rawRel = row.books as unknown;
    const rawBook = Array.isArray(rawRel) ? rawRel[0] : rawRel;
    if (!rawBook || typeof rawBook !== 'object') continue;
    const mappedBook = mapAdminBookRow(rawBook as Record<string, unknown>);
    items.push({
      id: String(row.id),
      bookId: String(row.book_id),
      isActive: row.is_active !== false,
      displayOrder: Math.max(0, Number(row.display_order ?? 0)),
      createdAt: String(row.created_at || ''),
      updatedAt: String(row.updated_at || ''),
      book: {
        ...mappedBook,
        isBestseller: true,
      },
    });
  }

  return { items, tableMissing: false };
}

export async function addBestSellerForAdmin(input: {
  bookId: string;
  displayOrder: number;
  isActive?: boolean;
}): Promise<void> {
  const { error } = await supabase.from('best_sellers').insert({
    book_id: input.bookId,
    display_order: Math.max(0, Math.floor(Number(input.displayOrder || 0))),
    is_active: input.isActive !== false,
  });

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') {
      throw new Error(
        'Database setup required: run supabase/migrations/008_best_sellers_table.sql in Supabase SQL Editor first.',
      );
    }
    if (error.code === '23505') {
      throw new Error('This book is already in Best Sellers.');
    }
    throw new Error(`Failed to add Best Seller: ${error.message}`);
  }
}

export async function updateBestSellerForAdmin(
  id: string,
  updates: Partial<{ is_active: boolean; display_order: number }>,
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (typeof updates.is_active === 'boolean') {
    payload.is_active = updates.is_active;
  }
  if (typeof updates.display_order === 'number') {
    payload.display_order = Math.max(0, Math.floor(updates.display_order));
  }

  const { error } = await supabase.from('best_sellers').update(payload).eq('id', id);
  if (error) {
    throw new Error(`Failed to update Best Seller: ${error.message}`);
  }
}

export async function removeBestSellerForAdmin(id: string): Promise<void> {
  const { error } = await supabase.from('best_sellers').delete().eq('id', id);
  if (error) {
    throw new Error(`Failed to remove Best Seller: ${error.message}`);
  }
}
