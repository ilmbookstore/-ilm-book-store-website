import React, { useMemo } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { AUTHORS_DIRECTORY, PUBLISHERS_DIRECTORY } from '../data/catalog';
import type { AppPage, Book, CatalogFilters } from '../types';
import { BookCard } from '../components/BookCard';

interface CatalogPageProps {
  books: Book[];
  filters: CatalogFilters;
  wishlistIds: string[];
  onUpdateFilters: (next: Partial<CatalogFilters>) => void;
  onResetFilters: () => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onNavigate: (page: AppPage, opts?: { bookId?: string }) => void;
}

const LANGUAGES = ['All', 'English', 'Urdu', 'Arabic', 'Bilingual'];

export const CatalogPage: React.FC<CatalogPageProps> = ({
  books,
  filters,
  wishlistIds,
  onUpdateFilters,
  onResetFilters,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}) => {
  const categories = useMemo(() => {
    const set = new Set(books.map((b) => b.category));
    return ['All', ...Array.from(set).sort()];
  }, [books]);

  const publishers = useMemo(() => {
    const set = new Set([
      ...PUBLISHERS_DIRECTORY.map((p) => p.name),
      ...books.map((b) => b.publisher),
    ]);
    return ['All', ...Array.from(set).sort()];
  }, [books]);

  const authors = useMemo(() => {
    const set = new Set([
      ...AUTHORS_DIRECTORY.map((a) => a.name),
      ...books.map((b) => b.author),
    ]);
    return ['All', ...Array.from(set).sort()];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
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
        } else if (b.language !== filters.language) {
          return false;
        }
      }
      if (filters.category !== 'All' && b.category !== filters.category) return false;
      if (filters.publisher !== 'All' && b.publisher !== filters.publisher) return false;
      if (filters.author !== 'All' && !b.author.includes(filters.author)) return false;
      if (filters.newArrivalsOnly && !b.isNewArrival) return false;
      if (filters.bestsellersOnly && !b.isBestseller) return false;
      if (filters.inStockOnly && b.stock <= 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating':
          return b.ratingAvg - a.ratingAvg;
        case 'newest':
          return b.updatedAt.localeCompare(a.updatedAt);
        default:
          return Number(b.isBestseller) - Number(a.isBestseller);
      }
    });
  }, [books, filters]);

  const activeHeading =
    filters.author !== 'All'
      ? `Books by ${filters.author}`
      : filters.publisher !== 'All'
        ? `${filters.publisher} Editions`
        : filters.category !== 'All'
          ? filters.category
          : filters.language !== 'All'
            ? `${filters.language} Islamic Books`
            : filters.newArrivalsOnly
              ? 'New Arrivals'
              : filters.bestsellersOnly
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
          <p className="mt-1.5 text-sm text-[#525E57] tabular-nums">
            Showing {filteredBooks.length} of {books.length} curated editions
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
            value={filters.sortBy}
            onChange={(e) =>
              onUpdateFilters({
                sortBy: e.target.value as CatalogFilters['sortBy'],
              })
            }
            className="h-10 px-3 bg-white border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="rating">Sort: Highest Rated</option>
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
              {LANGUAGES.map((lang) => (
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
              value={filters.category}
              onChange={(e) => onUpdateFilters({ category: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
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
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.bestsellersOnly}
                onChange={(e) => onUpdateFilters({ bestsellersOnly: e.target.checked })}
                className="accent-[#144536] h-4 w-4"
              />
              <span>Bestsellers Only</span>
            </label>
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
          {filteredBooks.length === 0 ? (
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
