import { supabase } from '../lib/supabase';
import type { Book, Category } from '../types';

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
  image_url: string | null;
  created_at: string;
  categories?: SupabaseJoinedCategory | SupabaseJoinedCategory[] | null;
}

const BOOK_SELECT =
  'id, title, slug, author, publisher, language, category_id, price, sale_price, stock, isbn, description, is_active, image_url, created_at, categories(id, name, slug, is_active)';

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
  let query = supabase
    .from('books')
    .select(BOOK_SELECT)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (options?.categoryId && options.categoryId !== 'All') {
    query = query.eq('category_id', options.categoryId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to load books: ${error.message}`);
  }

  const categoryMap = new Map<string, Category>(
    (options?.categories ?? []).map((cat) => [cat.id, cat]),
  );

  return ((data ?? []) as SupabaseBookRow[])
    .filter((row) => {
      const joined = extractJoinedCategory(row.categories);
      return !joined || joined.is_active !== false;
    })
    .map((row) => mapBookRow(row, categoryMap));
}

export async function fetchActiveBookByIdFromSupabase(
  bookIdOrSlug: string,
): Promise<Book | null> {
  const byId = await supabase
    .from('books')
    .select(BOOK_SELECT)
    .eq('id', bookIdOrSlug)
    .eq('is_active', true)
    .maybeSingle();

  if (byId.error) {
    // If bookIdOrSlug is not a valid UUID and id column is UUID, try slug lookup below
    const bySlug = await supabase
      .from('books')
      .select(BOOK_SELECT)
      .eq('slug', bookIdOrSlug)
      .eq('is_active', true)
      .maybeSingle();

    if (bySlug.error) {
      throw new Error(`Failed to load book details: ${bySlug.error.message}`);
    }
    if (!bySlug.data) return null;
    const row = bySlug.data as SupabaseBookRow;
    const joined = extractJoinedCategory(row.categories);
    if (joined && joined.is_active === false) return null;
    return mapBookRow(row);
  }

  if (!byId.data) return null;
  const row = byId.data as SupabaseBookRow;
  const joined = extractJoinedCategory(row.categories);
  if (joined && joined.is_active === false) return null;
  return mapBookRow(row);
}
