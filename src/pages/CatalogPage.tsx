import React, { useMemo } from 'react';
import { AlertCircle, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { resolveStoreCategories } from '../services/supabaseCatalogService';
import type { AppPage, Book, CatalogFilters, Category } from '../types';
import { BookCard } from '../components/BookCard';

interface CatalogPageProps {
  books: Book[];
  categories: Category[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  filters: CatalogFilters;
  wishlistIds: string[];
  onUpdateFilters: (next: Partial<CatalogFilters>) => void;
  onResetFilters: () => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onNavigate: (page: AppPage, opts?: { bookId?: string }) => void;
}

const BASE_LANGUAGES = ['All', 'English', 'Urdu', 'Arabic', 'Bilingual'];

export const CatalogPage: React.FC<CatalogPageProps> = ({
  books,
  categories,
  loading = false,
  error = null,
  onRetry,
  filters,
  wishlistIds,
  onUpdateFilters,
  onResetFilters,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}) => {
  const languages = useMemo(() => {
    const set = new Set(BASE_LANGUAGES);
    for (const b of books) {
      if (b.language) set.add(b.language);
    }
    if (filters.language && filters.language !== 'All') {
      set.add(filters.language);
    }
    return Array.from(set);
  }, [books, filters.language]);

  const resolvedCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  const categoryOptions = useMemo(() => {
    const list: Array<{ id: string; dbId: string | null; name: string }> = [
      { id: 'All', dbId: null, name: 'All' },
    ];

    for (const cat of resolvedCategories) {
      list.push({ id: cat.id, dbId: cat.dbId, name: cat.name });
    }

    for (const b of books) {
      if (b.category && !list.some((c) => c.name.toLowerCase() === b.category.toLowerCase())) {
        list.push({ id: b.categoryId || b.category, dbId: b.categoryId || null, name: b.category });
      }
    }

    return list;
  }, [books, resolvedCategories]);

  const selectedCategoryValue = useMemo(() => {
    if (filters.categoryId && filters.categoryId !== 'All') {
      const match = categoryOptions.find((c) => c.dbId === filters.categoryId || c.id === filters.categoryId);
      if (match) return match.id;
    }
    if (filters.category && filters.category !== 'All') {
      const match = categoryOptions.find(
        (c) => c.name.toLowerCase() === filters.category.toLowerCase(),
      );
      if (match) return match.id;
    }
    return 'All';
  }, [categoryOptions, filters.category, filters.categoryId]);

  const publishers = useMemo(() => {
    const set = new Set<string>();
    for (const b of books) {
      if (b.publisher) set.add(b.publisher);
    }
    if (filters.publisher && filters.publisher !== 'All') {
      set.add(filters.publisher);
    }
    return ['All', ...Array.from(set).sort()];
  }, [books, filters.publisher]);

  const authors = useMemo(() => {
    const set = new Set<string>();
    for (const b of books) {
      if (b.author) set.add(b.author);
    }
    if (filters.author && filters.author !== 'All') {
      set.add(filters.author);
    }
    return ['All', ...Array.from(set).sort()];
  }, [books, filters.author]);

  const hasNewArrivalFlag = useMemo(() => books.some((b) => Boolean(b.isNewArrival)), [books]);
  const hasBestsellerFlag = useMemo(() => books.some((b) => Boolean(b.isBestseller)), [books]);
  const hasRatingData = useMemo(
    () => books.some((b) => (b.ratingCount ?? 0) > 0 && (b.ratingAvg ?? 0) > 0),
    [books],
  );
  const effectiveSortBy =
    filters.sortBy === 'rating' && !hasRatingData ? 'newest' : filters.sortBy;

  const filteredBooks = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const newArrivalsCutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const list = books.filter((b) => {
      if (q) {
        const matchesQuery =
          b.title.toLowerCase().includes(q) ||
          (b.urduTitle && b.urduTitle.includes(filters.search.trim())) ||
          (b.arabicSubtitle && b.arabicSubtitle.includes(filters.search.trim())) ||
          b.author.toLowerCase().includes(q) ||
          b.publisher.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }
      if (filters.language !== 'All') {
        if (filters.language === 'English') {
          if (b.language !== 'English' && b.language !== 'Bilingual') return false;
        } else if (b.language.toLowerCase() !== filters.language.toLowerCase()) {
          return false;
        }
      }
      if (filters.categoryId && filters.categoryId !== 'All') {
        const matchesId = b.categoryId === filters.categoryId;
        const matchesName =
          filters.category !== 'All' &&
          b.category.toLowerCase() === filters.category.toLowerCase();
        if (!matchesId && !matchesName) return false;
      } else if (filters.category !== 'All') {
        const catLower = filters.category.toLowerCase();
        if (
          b.category.toLowerCase() !== catLower &&
          b.categorySlug?.toLowerCase() !== catLower
        ) {
          return false;
        }
      }
      if (
        filters.publisher !== 'All' &&
        b.publisher.trim().toLowerCase() !== filters.publisher.trim().toLowerCase()
      ) {
        return false;
      }
      if (
        filters.author !== 'All' &&
        !b.author.toLowerCase().includes(filters.author.toLowerCase())
      ) {
        return false;
      }
      if (filters.newArrivalsOnly) {
        if (hasNewArrivalFlag) {
          if (!b.isNewArrival) return false;
        } else {
          const createdTs = Date.parse(b.createdAt || b.updatedAt);
          if (Number.isNaN(createdTs) || createdTs < newArrivalsCutoffMs) return false;
        }
      }
      if (filters.bestsellersOnly && hasBestsellerFlag && !b.isBestseller) return false;
      if (filters.inStockOnly && b.stock <= 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (effectiveSortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating':
          return (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0);
        case 'newest':
          return b.updatedAt.localeCompare(a.updatedAt);
        default:
          if (hasBestsellerFlag) {
            return Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller));
          }
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }, [books, effectiveSortBy, filters, hasBestsellerFlag, hasNewArrivalFlag]);

  const selectedCategoryObj = useMemo(() => {
    if (filters.categoryId && filters.categoryId !== 'All') {
      const byDbId = resolvedCategories.find((c) => c.dbId === filters.categoryId);
      if (byDbId) return byDbId;
      const byRaw = categories.find((c) => c.id === filters.categoryId);
      if (byRaw) return byRaw;
    }
    if (filters.category && filters.category !== 'All') {
      const catLower = filters.category.toLowerCase();
      return (
        resolvedCategories.find(
          (c) => c.name.toLowerCase() === catLower || c.slug.toLowerCase() === catLower,
        ) ||
        categories.find(
          (c) => c.name.toLowerCase() === catLower || c.slug.toLowerCase() === catLower,
        )
      );
    }
    return undefined;
  }, [categories, filters.category, filters.categoryId, resolvedCategories]);

  const activeHeading =
    filters.author !== 'All'
      ? `Books by ${filters.author}`
      : filters.publisher !== 'All'
        ? `${filters.publisher} Editions`
        : filters.category !== 'All'
          ? selectedCategoryObj?.name || filters.category
          : filters.language !== 'All'
            ? `${filters.language} Islamic Books`
            : filters.newArrivalsOnly
              ? 'New Arrivals'
              : filters.bestsellersOnly && hasBestsellerFlag
                ? 'Bestsellers'
                : 'All Islamic Books';

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Ilm Book Store Catalog
          </p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420]">
            {activeHeading}
          </h1>
          {selectedCategoryObj?.description && (
            <p className="mt-1.5 text-sm text-[#45504A] max-w-2xl">
              {selectedCategoryObj.description}
            </p>
          )}
          <p className="mt-1.5 text-sm text-[#525E57] tabular-nums">
            {loading
              ? 'Loading catalog editions...'
              : `Showing ${filteredBooks.length} of ${books.length} curated editions`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7872]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onUpdateFilters({ search: e.target.value })}
              placeholder="Filter by title, author, اردو..."
              className="h-10 w-64 pl-9 pr-3 bg-white border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            />
          </div>

          <select
            aria-label="Sort books"
            value={effectiveSortBy}
            onChange={(e) =>
              onUpdateFilters({
                sortBy: e.target.value as CatalogFilters['sortBy'],
              })
            }
            className="h-10 px-3 bg-white border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            {hasRatingData && <option value="rating">Sort: Highest Rated</option>}
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filter Bar + Product Grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6 bg-white border border-[#E4DFD5] rounded-md p-5 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE3]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1C2420]">
              <SlidersHorizontal className="h-4 w-4 text-[#144536]" />
              <span>Filter Collection</span>
            </div>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Language */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-2">
              Language
            </label>
            <div className="flex flex-wrap gap-1.5">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onUpdateFilters({ language: lang })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer ${
                    filters.language === lang
                      ? 'bg-[#144536] text-white'
                      : 'bg-[#F2EFE9] text-[#37413C] hover:bg-[#E4DFD5]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-2"
            >
              Subject / Category
            </label>
            <select
              id="filter-category"
              value={selectedCategoryValue}
              onChange={(e) => {
                const chosen = categoryOptions.find((c) => c.id === e.target.value);
                onUpdateFilters({
                  categoryId: chosen?.dbId || 'All',
                  category: chosen?.name || 'All',
                });
              }}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            >
              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Publisher */}
          <div>
            <label
              htmlFor="filter-publisher"
              className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-2"
            >
              Publisher
            </label>
            <select
              id="filter-publisher"
              value={filters.publisher}
              onChange={(e) => onUpdateFilters({ publisher: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            >
              {publishers.map((pub) => (
                <option key={pub} value={pub}>
                  {pub}
                </option>
              ))}
            </select>
          </div>

          {/* Author */}
          <div>
            <label
              htmlFor="filter-author"
              className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-2"
            >
              Author
            </label>
            <select
              id="filter-author"
              value={filters.author}
              onChange={(e) => onUpdateFilters({ author: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            >
              {authors.map((authName) => (
                <option key={authName} value={authName}>
                  {authName}
                </option>
              ))}
            </select>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-[#F0ECE3] text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.newArrivalsOnly}
                onChange={(e) => onUpdateFilters({ newArrivalsOnly: e.target.checked })}
                className="accent-[#144536] h-4 w-4"
              />
              <span>New Arrivals Only</span>
            </label>
            {hasBestsellerFlag && (
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.bestsellersOnly}
                  onChange={(e) => onUpdateFilters({ bestsellersOnly: e.target.checked })}
                  className="accent-[#144536] h-4 w-4"
                />
                <span>Bestsellers Only</span>
              </label>
            )}
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.inStockOnly}
                onChange={(e) => onUpdateFilters({ inStockOnly: e.target.checked })}
                className="accent-[#144536] h-4 w-4"
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" aria-busy="true">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#E4DFD5] rounded-md overflow-hidden animate-pulse"
                >
                  <div className="bg-[#F2EFE9] h-64" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-[#EAE5DA] rounded-sm" />
                    <div className="h-4 w-full bg-[#EAE5DA] rounded-sm" />
                    <div className="h-3 w-2/3 bg-[#EAE5DA] rounded-sm" />
                    <div className="pt-3 border-t border-[#F0ECE3] h-5 w-20 bg-[#EAE5DA] rounded-sm" />
                    <div className="h-10 w-full bg-[#EAE5DA] rounded-sm" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-[#FDF2F2] border border-[#E8B8B8] rounded-md p-10 text-center">
              <AlertCircle className="h-8 w-8 text-[#8C2D2D] mx-auto mb-3" />
              <h2 className="font-heading text-xl font-bold text-[#1C2420]">
                Unable to load catalog
              </h2>
              <p className="mt-2 text-sm text-[#8C2D2D]">{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-5 h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
                >
                  Try Again
                </button>
              )}
            </div>
          ) : books.length === 0 ? (
            <div className="bg-white border border-[#E4DFD5] rounded-md p-12 text-center">
              <h2 className="font-heading text-xl font-bold text-[#1C2420]">
                {filters.category !== 'All'
                  ? `No books in ${selectedCategoryObj?.name || filters.category} yet`
                  : filters.newArrivalsOnly
                    ? 'No new arrivals available yet'
                    : 'No books available yet'}
              </h2>
              <p className="mt-2 text-sm text-[#525E57]">
                {filters.category !== 'All'
                  ? 'Books assigned to this category will appear here once published.'
                  : 'Our catalog currently has no active published books. Please check back shortly or reach out via Contact Us for book sourcing.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {filters.category !== 'All' && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
                  >
                    View All Books
                  </button>
                )}
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="h-10 px-5 bg-white border border-[#D8D1C4] text-[#1C2420] text-xs font-semibold rounded-sm hover:border-[#144536] cursor-pointer"
                  >
                    Refresh Catalog
                  </button>
                )}
              </div>
            </div>
          ) : filteredBooks.length === 0 ? (
            <div className="bg-white border border-[#E4DFD5] rounded-md p-12 text-center">
              <h2 className="font-heading text-xl font-bold text-[#1C2420]">
                No books match those filters
              </h2>
              <p className="mt-2 text-sm text-[#525E57]">
                Try clearing one or more filters, or request this title through our WhatsApp book
                sourcing desk.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
              >
                Show All Books
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  isWishlisted={wishlistIds.includes(book.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onSelectBook={(id) => onNavigate('book', { bookId: id })}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
