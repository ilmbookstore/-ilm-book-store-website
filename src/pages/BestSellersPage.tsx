import React from 'react';
import { AlertCircle, ArrowRight, Award } from 'lucide-react';
import type { AppPage, BestSellerRecord, Book, CatalogFilters } from '../types';
import { BookCard } from '../components/BookCard';

interface BestSellersPageProps {
  bestSellers: BestSellerRecord[];
  wishlistIds: string[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
}

export const BestSellersPage: React.FC<BestSellersPageProps> = ({
  bestSellers,
  wishlistIds,
  loading = false,
  error = null,
  onRetry,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}) => {
  return (
    <main className="bg-[#FAF9F6] min-h-[70vh]">
      {/* Page Header */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#064E3B] mb-2">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reader Favourites</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#111827] leading-tight">
              Best Sellers
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#6B7280] max-w-2xl">
              Discover the most loved Islamic books among our readers.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigate('catalog', {
                filters: { language: 'All', category: 'All', categoryId: 'All' },
              })
            }
            className="text-sm font-semibold text-[#064E3B] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            <span>Explore All Books</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Product Grid */}
      <section className="mx-auto max-w-[1220px] px-4 sm:px-6 py-8 sm:py-10">
        {error && (
          <div className="mb-6 p-4 bg-[#FDF2F2] border border-[#E8B8B8] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#8C2D2D]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="h-9 px-4 bg-[#064E3B] text-white text-xs font-semibold rounded-sm hover:bg-[#053D2D] whitespace-nowrap cursor-pointer"
              >
                Retry Loading
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E5E7EB] rounded-md p-4 space-y-3 animate-pulse"
              >
                <div className="aspect-[3/4] bg-[#F3F4F6] rounded-sm" />
                <div className="h-4 bg-[#E5E7EB] rounded w-3/4" />
                <div className="h-3 bg-[#F3F4F6] rounded w-1/2" />
                <div className="h-9 bg-[#EAF4EE] rounded-sm" />
              </div>
            ))}
          </div>
        ) : bestSellers.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-md px-6 py-16 text-center max-w-xl mx-auto">
            <Award className="h-9 w-9 text-[#064E3B]/60 mx-auto mb-3" />
            <h2 className="font-heading text-xl font-bold text-[#111827]">
              No Best Sellers available yet.
            </h2>
            <p className="mt-2 text-sm text-[#6B7280]">
              Our curated best-selling titles will appear here once added by our bookstore team.
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters: { language: 'All', category: 'All', categoryId: 'All' },
                })
              }
              className="mt-5 h-10 px-5 bg-[#064E3B] hover:bg-[#053D2D] text-white text-xs sm:text-sm font-semibold rounded-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Browse Full Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs sm:text-sm text-[#6B7280] mb-5">
              Showing <strong className="text-[#111827]">{bestSellers.length}</strong> best-selling{' '}
              {bestSellers.length === 1 ? 'edition' : 'editions'}
            </p>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {bestSellers.map((entry) => (
                <BookCard
                  key={entry.id}
                  book={entry.book}
                  isWishlisted={wishlistIds.includes(entry.book.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onSelectBook={(id) => onNavigate('book', { bookId: id })}
                />
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
};
