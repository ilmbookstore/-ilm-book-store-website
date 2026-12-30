import React, { useMemo, useState } from 'react';
import type {
  AppPage,
  BestSellerRecord,
  Book,
  CatalogFilters,
  Category,
} from '../types';
import { CatalogPage } from './CatalogPage';

interface BestSellersPageProps {
  bestSellers: BestSellerRecord[];
  categories: Category[];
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
  navigationKey?: number;
}

const INITIAL_BEST_SELLERS_FILTERS: CatalogFilters = {
  search: '',
  language: 'All',
  category: 'All',
  categoryId: 'All',
  categories: [],
  publisher: 'All',
  publishers: [],
  author: 'All',
  newArrivalsOnly: false,
  bestsellersOnly: false,
  inStockOnly: false,
  availability: 'all',
  minPrice: null,
  maxPrice: null,
  minDiscount: null,
  sortBy: 'popularity',
};

export const BestSellersPage: React.FC<BestSellersPageProps> = ({
  bestSellers,
  categories,
  wishlistIds,
  loading = false,
  error = null,
  onRetry,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  navigationKey = 0,
}) => {
  const [filters, setFilters] = useState<CatalogFilters>(INITIAL_BEST_SELLERS_FILTERS);

  const bestSellerBooks = useMemo(
    () => bestSellers.map((entry) => entry.book),
    [bestSellers],
  );

  return (
    <CatalogPage
      books={bestSellerBooks}
      categories={categories}
      loading={loading}
      error={error}
      onRetry={onRetry}
      filters={filters}
      wishlistIds={wishlistIds}
      onUpdateFilters={(next) => setFilters((prev) => ({ ...prev, ...next }))}
      onResetFilters={() => setFilters(INITIAL_BEST_SELLERS_FILTERS)}
      onToggleWishlist={onToggleWishlist}
      onAddToCart={onAddToCart}
      onNavigate={(page, opts) => onNavigate(page, opts)}
      breadcrumbLabel="Best Sellers"
      bannerTitle="Best Sellers"
      bannerSubtitle="Discover the most loved Islamic books among our readers."
      emptyStateTitle="No Best Sellers available yet."
      emptyStateDescription="Our curated best-selling titles will appear here once added by our bookstore team."
      preserveInputOrderOnPopularity
      navigationKey={navigationKey}
    />
  );
};
