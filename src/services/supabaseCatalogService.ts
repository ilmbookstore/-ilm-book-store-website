import { STORE_IMAGES } from '../data/catalog';
import { supabase } from '../lib/supabase';
import type {
  BestSellerRecord,
  Book,
  Category,
  CustomerReview,
  HeroTrendingSlot,
  StoreConfig,
} from '../types';

export interface StoreCategoryItem {
  id: string;
  dbId: string | null;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string;
}

const TARGET_DEMO_CATEGORIES: Array<{
  name: string;
  slug: string;
  fallbackImage: string;
  matchTerms: string[];
}> = [
    {
      name: 'Children Islamic Books',
      slug: 'children-islamic-books',
      fallbackImage: STORE_IMAGES.kidsBooks,
      matchTerms: ['children islamic books', 'children', 'kids'],
    },
    {
      name: 'Prophets Stories',
      slug: 'prophets-stories',
      fallbackImage: STORE_IMAGES.readingGuide,
      matchTerms: ['prophets stories', 'prophet'],
    },
    {
      name: 'Quran Tafseer',
      slug: 'quran-tafseer',
      fallbackImage: STORE_IMAGES.quranTafsir,
      matchTerms: ['quran tafseer', 'quran & tafsir', 'quran'],
    },
  ];

function isExcludedCategory(cat: { name: string; slug: string }): boolean {
  const slugLower = cat.slug.trim().toLowerCase();
  const nameLower = cat.name.trim().toLowerCase();
  return slugLower === 'urdu-novels' || nameLower === 'urdu novels';
}

export function resolveStoreCategories(dbCategories: Category[]): StoreCategoryItem[] {
  const visibleDbCategories = dbCategories.filter((cat) => !isExcludedCategory(cat));

  if (visibleDbCategories.length === 0) {
    return TARGET_DEMO_CATEGORIES.map((target) => ({
      id: target.slug,
      dbId: null,
      name: target.name,
      slug: target.slug,
      description: null,
      imageUrl: target.fallbackImage,
    }));
  }

  const starterOrder = new Map(
    TARGET_DEMO_CATEGORIES.map((target, index) => [target.slug, { target, index }]),
  );

  const sorted = [...visibleDbCategories].sort((a, b) => {
    const aEntry = starterOrder.get(a.slug.toLowerCase());
    const bEntry = starterOrder.get(b.slug.toLowerCase());
    if (aEntry && bEntry) return aEntry.index - bEntry.index;
    if (aEntry) return -1;
    if (bEntry) return 1;
    return a.name.localeCompare(b.name);
  });

  return sorted.map((cat) => {
    const fallbackMatch =
      starterOrder.get(cat.slug.toLowerCase())?.target ||
      TARGET_DEMO_CATEGORIES.find((t) =>
        t.matchTerms.some(
          (term) =>
            cat.name.toLowerCase().includes(term) || cat.slug.toLowerCase().includes(term),
        ),
      );

    return {
      id: cat.id,
      dbId: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? null,
      imageUrl: cat.imageUrl || fallbackMatch?.fallbackImage || STORE_IMAGES.quranTafsir,
    };
  });
}

interface SupabaseCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

interface SupabaseJoinedCategory {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

interface SupabaseBookRow {
  id: string;
  title: string;
  slug: string | null;
  author: string | null;
  publisher: string | null;
  language: string | null;
  category_id: string | null;
  price: number | string;
  sale_price: number | string | null;
  stock: number | null;
  isbn: string | null;
  description: string | null;
  is_active: boolean;
  is_featured?: boolean | null;
  is_new_arrival?: boolean | null;
  new_arrival_order?: number | null;
  image_url: string | null;
  created_at: string;
  categories?: SupabaseJoinedCategory | SupabaseJoinedCategory[] | null;
}

const BOOK_SELECT =
  'id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active)';

const EXTENDED_BOOK_SELECT =
  'id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, is_featured, is_new_arrival, new_arrival_order, image_url, created_at, categories(id, name, slug, is_active)';

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    Boolean(error.message && /column .* does not exist/i.test(error.message))
  );
}

const CATEGORY_SELECT =
  'id, name, slug, description, image_url, is_active, created_at';

function extractJoinedCategory(
  rel: SupabaseBookRow['categories'],
): SupabaseJoinedCategory | null {
  if (!rel) return null;
  return Array.isArray(rel) ? rel[0] ?? null : rel;
}

function mapCategoryRow(row: SupabaseCategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image_url,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

function mapBookRow(
  row: SupabaseBookRow,
  categoryMap?: Map<string, Category>,
): Book {
  const regularPrice = Number(row.price ?? 0);
  const rawSalePrice =
    row.sale_price !== null && row.sale_price !== undefined
      ? Number(row.sale_price)
      : null;
  const hasValidSale =
    rawSalePrice !== null &&
    !Number.isNaN(rawSalePrice) &&
    rawSalePrice > 0 &&
    rawSalePrice < regularPrice;

  const joinedCategory = extractJoinedCategory(row.categories);
  const fallbackCategory =
    row.category_id && categoryMap ? categoryMap.get(row.category_id) : undefined;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    author: row.author?.trim() || 'Unknown Author',
    publisher: row.publisher?.trim() || 'Ilm Book Store',
    language: row.language?.trim() || 'English',
    categoryId: row.category_id,
    category: joinedCategory?.name || fallbackCategory?.name || 'Uncategorized',
    categorySlug: joinedCategory?.slug || fallbackCategory?.slug || null,
    price: hasValidSale ? rawSalePrice : regularPrice,
    originalPrice: regularPrice,
    salePrice: rawSalePrice,
    stock: Math.max(0, Number(row.stock ?? 0)),
    isbn: row.isbn?.trim() || '',
    description: row.description?.trim() || '',
    imageUrl: row.image_url,
    isActive: Boolean(row.is_active),
    isFeatured: Boolean(row.is_featured),
    isFeaturedQuran: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    newArrivalOrder: Number(row.new_arrival_order ?? 0),
    createdAt: row.created_at,
    updatedAt: row.created_at,
  };
}

export async function fetchActiveCategoriesFromSupabase(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select(CATEGORY_SELECT)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to load categories: ${error.message}`);
  }

  return ((data ?? []) as SupabaseCategoryRow[]).map(mapCategoryRow);
}

export async function fetchActiveBooksFromSupabase(options?: {
  categories?: Category[];
  categoryId?: string;
}): Promise<Book[]> {
  const buildQuery = (selectCols: string) => {
    let query = supabase
      .from('books')
      .select(selectCols)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (options?.categoryId && options.categoryId !== 'All') {
      query = query.eq('category_id', options.categoryId);
    }

    return query;
  };

  let { data, error } = await buildQuery(EXTENDED_BOOK_SELECT);

  if (error && isMissingColumnError(error)) {
    const fallback = await buildQuery(BOOK_SELECT);
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    throw new Error(`Failed to load books: ${error.message}`);
  }

  const categoryMap = new Map<string, Category>(
    (options?.categories ?? []).map((cat) => [cat.id, cat]),
  );

  return ((data ?? []) as unknown as SupabaseBookRow[])
    .filter((row) => {
      const joined = extractJoinedCategory(row.categories);
      return !joined || joined.is_active !== false;
    })
    .map((row) => mapBookRow(row, categoryMap));
}

export async function fetchActiveBookByIdFromSupabase(
  bookIdOrSlug: string,
): Promise<Book | null> {
  const queryByColumn = async (column: 'id' | 'slug', selectCols: string) =>
    supabase
      .from('books')
      .select(selectCols)
      .eq(column, bookIdOrSlug)
      .eq('is_active', true)
      .maybeSingle();

  let byId = await queryByColumn('id', EXTENDED_BOOK_SELECT);
  if (byId.error && isMissingColumnError(byId.error)) {
    byId = await queryByColumn('id', BOOK_SELECT);
  }

  if (byId.error) {
    let bySlug = await queryByColumn('slug', EXTENDED_BOOK_SELECT);
    if (bySlug.error && isMissingColumnError(bySlug.error)) {
      bySlug = await queryByColumn('slug', BOOK_SELECT);
    }

    if (bySlug.error) {
      throw new Error(`Failed to load book details: ${bySlug.error.message}`);
    }
    if (!bySlug.data) return null;
    const row = bySlug.data as unknown as SupabaseBookRow;
    const joined = extractJoinedCategory(row.categories);
    if (joined && joined.is_active === false) return null;
    return mapBookRow(row);
  }

  if (!byId.data) return null;
  const row = byId.data as unknown as SupabaseBookRow;
  const joined = extractJoinedCategory(row.categories);
  if (joined && joined.is_active === false) return null;
  return mapBookRow(row);
}

export async function fetchStoreConfigFromSupabase(): Promise<StoreConfig | null> {
  const { data, error } = await supabase
    .from('store_config')
    .select('announcements, cod_enabled, free_shipping_threshold, shipping_fee, whatsapp_number, store_email, show_new_arrivals')
    .eq('id', 'main')
    .maybeSingle();

  if (error) {
    // Gracefully return null if store_config migration hasn't been executed yet
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return null;
    }
    throw new Error(`Failed to load store config: ${error.message}`);
  }

  if (!data) return null;

  const rawWhatsapp = String(data.whatsapp_number || '').replace(/\D/g, '');
  const resolvedWhatsapp =
    !rawWhatsapp || rawWhatsapp === '919422009767' ? '919211583150' : rawWhatsapp;

  return {
    announcements: Array.isArray(data.announcements)
      ? data.announcements.map((item) => String(item))
      : ['Delivery Across India — Free Shipping on Orders Above ₹999'],
    codEnabled: Boolean(data.cod_enabled),
    freeShippingThreshold: Number(data.free_shipping_threshold ?? 999),
    shippingFee: Number(data.shipping_fee ?? 79),
    whatsappNumber: resolvedWhatsapp,
    storeEmail: String(data.store_email || 'care@ilmbookstore.in'),
    showNewArrivals: data.show_new_arrivals !== false,
  };
}

export async function fetchApprovedCustomerReviewsFromSupabase(): Promise<CustomerReview[]> {
  const { data, error } = await supabase
    .from('approved_reviews')
    .select('id, customer_name, rating, review_title, review_message, book_id, is_featured, created_at')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(24);

  if (error) {
    // Gracefully return empty if reviews migration hasn't been executed yet
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return [];
    }
    throw new Error(`Failed to load reviews: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    customerName: String(row.customer_name || 'Verified Reader'),
    rating: Math.min(5, Math.max(1, Number(row.rating ?? 5))),
    reviewTitle: row.review_title ? String(row.review_title) : '',
    reviewMessage: String(row.review_message || ''),
    bookId: row.book_id ? String(row.book_id) : null,
    status: 'approved',
    isFeatured: Boolean(row.is_featured),
    createdAt: String(row.created_at),
  }));
}

export async function submitCustomerReviewToSupabase(payload: {
  customerName: string;
  customerEmail: string;
  rating: number;
  reviewTitle?: string;
  reviewMessage: string;
  bookId?: string | null;
}): Promise<void> {
  const cleanName = payload.customerName.trim().slice(0, 100);
  const cleanEmail = payload.customerEmail.trim().toLowerCase().slice(0, 160);
  const cleanMessage = payload.reviewMessage.trim().slice(0, 2000);
  const cleanTitle = payload.reviewTitle?.trim().slice(0, 160) || null;
  const clampedRating = Math.min(5, Math.max(1, Math.round(Number(payload.rating) || 5)));

  const { error } = await supabase.from('reviews').insert({
    customer_name: cleanName,
    customer_email: cleanEmail,
    rating: clampedRating,
    review_title: cleanTitle,
    review_message: cleanMessage,
    book_id: payload.bookId || null,
    status: 'pending',
    is_featured: false,
  });

  if (error) {
    throw new Error(`Unable to submit review: ${error.message}`);
  }
}

export async function fetchHeroTrendingBooksFromSupabase(): Promise<HeroTrendingSlot[]> {
  const { data, error } = await supabase
    .from('hero_trending_books')
    .select(
      'position, book_id, updated_at, books(id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active))',
    )
    .order('position', { ascending: true });

  if (error) {
    // Gracefully fall back to default hero books if migration 007 hasn't run yet
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return [];
    }
    throw new Error(`Failed to load hero trending books: ${error.message}`);
  }

  const slotMap = new Map<number, HeroTrendingSlot>();
  for (const row of data ?? []) {
    const pos = Number(row.position);
    if (pos < 1 || pos > 4) continue;
    const rawRel = row.books as unknown;
    const rawBook = Array.isArray(rawRel) ? rawRel[0] : rawRel;
    let mappedBook: Book | null = null;
    if (rawBook && typeof rawBook === 'object') {
      const bookRow = rawBook as SupabaseBookRow;
      const joined = extractJoinedCategory(bookRow.categories);
      if (bookRow.is_active !== false && (!joined || joined.is_active !== false)) {
        mappedBook = mapBookRow(bookRow);
      }
    }
    slotMap.set(pos, {
      position: pos as 1 | 2 | 3 | 4,
      bookId: mappedBook ? mappedBook.id : null,
      book: mappedBook,
      updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    });
  }

  return ([1, 2, 3, 4] as const).map(
    (pos) =>
      slotMap.get(pos) ?? {
        position: pos,
        bookId: null,
        book: null,
      },
  );
}

export async function fetchActiveBestSellersFromSupabase(): Promise<BestSellerRecord[]> {
  const { data, error } = await supabase
    .from('best_sellers')
    .select(
      'id, book_id, is_active, display_order, created_at, updated_at, books(id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active))',
    )
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    // Gracefully return empty if migration 008 hasn't been executed yet
    if (error.code === 'PGRST205' || error.code === '42P01') {
      return [];
    }
    throw new Error(`Failed to load Best Sellers: ${error.message}`);
  }

  const results: BestSellerRecord[] = [];
  for (const row of data ?? []) {
    const rawRel = row.books as unknown;
    const rawBook = Array.isArray(rawRel) ? rawRel[0] : rawRel;
    if (!rawBook || typeof rawBook !== 'object') continue;
    const bookRow = rawBook as SupabaseBookRow;
    if (bookRow.is_active === false) continue;
    const joinedCat = extractJoinedCategory(bookRow.categories);
    if (joinedCat && joinedCat.is_active === false) continue;

    const mapped = mapBookRow(bookRow);
    results.push({
      id: String(row.id),
      bookId: String(row.book_id),
      isActive: row.is_active !== false,
      displayOrder: Math.max(0, Number(row.display_order ?? 0)),
      createdAt: String(row.created_at || ''),
      updatedAt: String(row.updated_at || ''),
      book: {
        ...mapped,
        isBestseller: true,
      },
    });
  }

  return results;
}
