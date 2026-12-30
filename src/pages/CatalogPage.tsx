import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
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
  breadcrumbLabel?: string;
  bannerTitle?: string;
  bannerSubtitle?: string;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  preserveInputOrderOnPopularity?: boolean;
  navigationKey?: number;
}

const DEFAULT_OPEN_SECTIONS = {
  category: false,
  availability: false,
  price: false,
  discount: false,
  publisher: false,
};

const PAGE_SIZE = 24;

const DISCOUNT_TIERS = [
  { value: 10, label: '10% Off or more' },
  { value: 20, label: '20% Off or more' },
  { value: 30, label: '30% Off or more' },
] as const;

function getBookDiscountPercent(book: Book): number {
  if (book.originalPrice > book.price && book.price > 0) {
    return Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100);
  }
  return 0;
}

function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const items: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];

  if (currentPage > 3) {
    items.push('ellipsis-left');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let p = start; p <= end; p += 1) {
    items.push(p);
  }

  if (currentPage < totalPages - 2) {
    items.push('ellipsis-right');
  }

  items.push(totalPages);
  return items;
}

interface FilterAccordionProps {
  title: string;
  isOpen: boolean;
  activeCount?: number;
  onToggle: () => void;
  children: React.ReactNode;
}

const FilterAccordion: React.FC<FilterAccordionProps> = ({
  title,
  isOpen,
  activeCount = 0,
  onToggle,
  children,
}) => (
  <div className="border-b border-[#E5E7EB] last:border-b-0 py-3 first:pt-1 last:pb-1">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group py-0.5"
    >
      <span className="flex items-center gap-2 min-w-0">
        <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#111827] group-hover:text-[#064E3B] transition-colors">
          {title}
        </span>
        {activeCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-bold leading-none rounded-full bg-[#EAF4EE] text-[#064E3B] tabular-nums">
            {activeCount}
          </span>
        )}
      </span>
      <ChevronDown
        aria-hidden="true"
        className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
          isOpen ? 'rotate-180 text-[#064E3B]' : 'text-[#6B7280] group-hover:text-[#064E3B]'
        }`}
      />
    </button>
    <div
      className={`grid transition-all duration-200 ease-out ${
        isOpen ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0 mt-0'
      }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  </div>
);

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
  breadcrumbLabel = 'All Books',
  bannerTitle = 'All Books',
  bannerSubtitle = "Explore our complete collection of authentic Islamic books on Qur’an, Hadith, Seerah, Islamic history, spirituality and more.",
  emptyStateTitle = 'No books available yet',
  emptyStateDescription = 'Our catalog currently has no active published books. Please check back shortly.',
  preserveInputOrderOnPopularity = false,
  navigationKey = 0,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [openSections, setOpenSections] = useState(DEFAULT_OPEN_SECTIONS);

  // Keep every filter section collapsed when navigating between pages
  useEffect(() => {
    setOpenSections(DEFAULT_OPEN_SECTIONS);
  }, [navigationKey]);

  const catalogTopRef = useRef<HTMLDivElement>(null);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Price bounds derived strictly from live catalog books
  const { catalogMinPrice, catalogMaxPrice } = useMemo(() => {
    const priced = books.map((b) => b.price).filter((p) => p > 0);
    if (priced.length === 0) {
      return { catalogMinPrice: 0, catalogMaxPrice: 2000 };
    }
    const min = Math.floor(Math.min(...priced));
    const max = Math.ceil(Math.max(...priced));
    return {
      catalogMinPrice: min,
      catalogMaxPrice: max > min ? max : min + 100,
    };
  }, [books]);

  const resolvedCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  // Live category list + live book counts per category (no fabricated counts)
  const categoryItems = useMemo(() => {
    const map = new Map<
      string,
      { key: string; dbId: string | null; name: string; slug: string | null; count: number }
    >();

    for (const cat of resolvedCategories) {
      const key = cat.name.trim().toLowerCase();
      map.set(key, {
        key: cat.name,
        dbId: cat.dbId,
        name: cat.name,
        slug: cat.slug,
        count: 0,
      });
    }

    for (const b of books) {
      const catName = (b.category || 'Uncategorized').trim();
      const catLower = catName.toLowerCase();
      const slugLower = b.categorySlug?.trim().toLowerCase();
      if (catLower === 'urdu novels' || slugLower === 'urdu-novels') continue;

      const existing =
        map.get(catLower) ||
        Array.from(map.values()).find(
          (item) =>
            (item.dbId && b.categoryId && item.dbId === b.categoryId) ||
            (item.slug && slugLower && item.slug.toLowerCase() === slugLower),
        );

      if (existing) {
        existing.count += 1;
      } else {
        map.set(catLower, {
          key: catName,
          dbId: b.categoryId || null,
          name: catName,
          slug: b.categorySlug || null,
          count: 1,
        });
      }
    }

    return Array.from(map.values());
  }, [books, resolvedCategories]);

  // Active category selection (supports both sidebar multi-select and external single-select)
  const activeCategorySet = useMemo(() => {
    const set = new Set<string>();
    if (filters.categories && filters.categories.length > 0) {
      for (const c of filters.categories) set.add(c.toLowerCase());
      return set;
    }
    if (filters.categoryId && filters.categoryId !== 'All') {
      const match = categoryItems.find((item) => item.dbId === filters.categoryId);
      if (match) set.add(match.name.toLowerCase());
    }
    if (filters.category && filters.category !== 'All') {
      const catLower = filters.category.toLowerCase();
      const match = categoryItems.find(
        (item) =>
          item.name.toLowerCase() === catLower ||
          (item.slug && item.slug.toLowerCase() === catLower),
      );
      set.add(match ? match.name.toLowerCase() : catLower);
    }
    return set;
  }, [categoryItems, filters.categories, filters.category, filters.categoryId]);

  // Live publishers derived strictly from live catalog books
  const publisherItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) {
      const pub = b.publisher?.trim();
      if (!pub) continue;
      counts.set(pub, (counts.get(pub) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [books]);

  const activePublisherSet = useMemo(() => {
    const set = new Set<string>();
    if (filters.publishers && filters.publishers.length > 0) {
      for (const p of filters.publishers) set.add(p.toLowerCase());
    } else if (filters.publisher && filters.publisher !== 'All') {
      set.add(filters.publisher.toLowerCase());
    }
    return set;
  }, [filters.publisher, filters.publishers]);

  const availabilityMode: 'all' | 'in-stock' | 'out-of-stock' = useMemo(() => {
    if (filters.availability && filters.availability !== 'all') return filters.availability;
    if (filters.inStockOnly) return 'in-stock';
    return 'all';
  }, [filters.availability, filters.inStockOnly]);

  const { inStockCount, outOfStockCount } = useMemo(() => {
    let inStock = 0;
    let outOfStock = 0;
    for (const b of books) {
      if (b.stock > 0) inStock += 1;
      else outOfStock += 1;
    }
    return { inStockCount: inStock, outOfStockCount: outOfStock };
  }, [books]);

  const discountCounts = useMemo(() => {
    const counts: Record<number, number> = { 10: 0, 20: 0, 30: 0 };
    for (const b of books) {
      const pct = getBookDiscountPercent(b);
      if (pct >= 10) counts[10] += 1;
      if (pct >= 20) counts[20] += 1;
      if (pct >= 30) counts[30] += 1;
    }
    return counts;
  }, [books]);

  const hasBestsellerFlag = useMemo(() => books.some((b) => Boolean(b.isBestseller)), [books]);
  const hasRatingData = useMemo(
    () => books.some((b) => (b.ratingCount ?? 0) > 0 && (b.ratingAvg ?? 0) > 0),
    [books],
  );
  const effectiveSortBy =
    filters.sortBy === 'rating' && !hasRatingData ? 'popularity' : filters.sortBy;

  const filteredBooks = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const minPriceFilter =
      filters.minPrice !== null && filters.minPrice !== undefined ? filters.minPrice : null;
    const maxPriceFilter =
      filters.maxPrice !== null && filters.maxPrice !== undefined ? filters.maxPrice : null;
    const minDiscountFilter =
      filters.minDiscount !== null && filters.minDiscount !== undefined
        ? filters.minDiscount
        : null;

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

      if (activeCategorySet.size > 0) {
        const catLower = (b.category || '').trim().toLowerCase();
        const slugLower = (b.categorySlug || '').trim().toLowerCase();
        const matchesCategory =
          activeCategorySet.has(catLower) ||
          (slugLower !== '' && activeCategorySet.has(slugLower)) ||
          categoryItems.some(
            (item) =>
              activeCategorySet.has(item.name.toLowerCase()) &&
              item.dbId &&
              b.categoryId === item.dbId,
          );
        if (!matchesCategory) return false;
      }

      if (activePublisherSet.size > 0) {
        const pubLower = (b.publisher || '').trim().toLowerCase();
        if (!activePublisherSet.has(pubLower)) return false;
      }

      if (
        filters.author !== 'All' &&
        !b.author.toLowerCase().includes(filters.author.toLowerCase())
      ) {
        return false;
      }

      if (filters.newArrivalsOnly && !b.isNewArrival) {
        return false;
      }

      if (filters.bestsellersOnly && hasBestsellerFlag && !b.isBestseller) {
        return false;
      }

      if (availabilityMode === 'in-stock' && b.stock <= 0) return false;
      if (availabilityMode === 'out-of-stock' && b.stock > 0) return false;

      if (minPriceFilter !== null && b.price < minPriceFilter) return false;
      if (maxPriceFilter !== null && b.price > maxPriceFilter) return false;

      if (minDiscountFilter !== null) {
        const pct = getBookDiscountPercent(b);
        if (pct < minDiscountFilter) return false;
      }

      return true;
    });

    if (preserveInputOrderOnPopularity && (effectiveSortBy === 'popularity' || effectiveSortBy === 'featured') && !filters.newArrivalsOnly) {
      return list;
    }

    return [...list].sort((a, b) => {
      switch (effectiveSortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating':
          return (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0);
        case 'newest':
          if (filters.newArrivalsOnly) {
            return (
              (a.newArrivalOrder ?? 9999) - (b.newArrivalOrder ?? 9999) ||
              b.updatedAt.localeCompare(a.updatedAt)
            );
          }
          return (b.createdAt || b.updatedAt).localeCompare(a.createdAt || a.updatedAt);
        case 'popularity':
        case 'featured':
        default:
          if (filters.newArrivalsOnly) {
            return (
              (a.newArrivalOrder ?? 9999) - (b.newArrivalOrder ?? 9999) ||
              b.updatedAt.localeCompare(a.updatedAt)
            );
          }
          if (hasBestsellerFlag) {
            const bestDiff = Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller));
            if (bestDiff !== 0) return bestDiff;
          }
          const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
          if (featDiff !== 0) return featDiff;
          return (b.createdAt || b.updatedAt).localeCompare(a.createdAt || a.updatedAt);
      }
    });
  }, [
    activeCategorySet,
    activePublisherSet,
    availabilityMode,
    books,
    categoryItems,
    effectiveSortBy,
    filters,
    hasBestsellerFlag,
    preserveInputOrderOnPopularity,
  ]);

  // Reset to page 1 whenever filters or sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filters.search,
    filters.language,
    filters.category,
    filters.categoryId,
    filters.categories,
    filters.publisher,
    filters.publishers,
    filters.author,
    filters.newArrivalsOnly,
    filters.bestsellersOnly,
    filters.inStockOnly,
    filters.availability,
    filters.minPrice,
    filters.maxPrice,
    filters.minDiscount,
    effectiveSortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedBooks = filteredBooks.slice(startIndex, startIndex + PAGE_SIZE);
  const rangeStart = filteredBooks.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, filteredBooks.length);

  const paginationItems = useMemo(
    () => buildPaginationItems(safePage, totalPages),
    [safePage, totalPages],
  );

  const selectedCategoryItems = useMemo(() => {
    if (activeCategorySet.size === 0) return [];
    const matched = categoryItems.filter((item) =>
      activeCategorySet.has(item.name.toLowerCase()),
    );
    if (matched.length > 0) return matched;
    if (filters.category && filters.category !== 'All') {
      return [
        {
          key: filters.category,
          dbId:
            filters.categoryId && filters.categoryId !== 'All'
              ? filters.categoryId
              : null,
          name: filters.category,
          slug: null,
          count: 0,
        },
      ];
    }
    return [];
  }, [activeCategorySet, categoryItems, filters.category, filters.categoryId]);

  const activeCategoryRecord = useMemo(() => {
    if (selectedCategoryItems.length !== 1) return undefined;
    const item = selectedCategoryItems[0];
    return (
      categories.find(
        (c) =>
          (item.dbId && c.id === item.dbId) ||
          c.name.toLowerCase() === item.name.toLowerCase(),
      ) ||
      resolvedCategories.find(
        (c) =>
          (item.dbId && c.dbId === item.dbId) ||
          c.name.toLowerCase() === item.name.toLowerCase(),
      )
    );
  }, [categories, resolvedCategories, selectedCategoryItems]);

  const isBestSellersView = breadcrumbLabel === 'Best Sellers';
  const isCategoryView =
    !isBestSellersView && (activeCategorySet.size > 0 || Boolean(filters.categoryTopic));

  const categoryPageTitle =
    filters.categoryTopic?.trim() ||
    (selectedCategoryItems.length === 1
      ? activeCategoryRecord?.name || selectedCategoryItems[0].name
      : selectedCategoryItems.length > 1
        ? selectedCategoryItems.map((c) => c.name).join(' · ')
        : bannerTitle);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.search.trim()) count += 1;
    if (filters.language !== 'All') count += 1;
    if (activeCategorySet.size > 0) count += activeCategorySet.size;
    if (activePublisherSet.size > 0) count += activePublisherSet.size;
    if (filters.author !== 'All') count += 1;
    if (filters.newArrivalsOnly) count += 1;
    if (filters.bestsellersOnly) count += 1;
    if (availabilityMode !== 'all') count += 1;
    if (filters.minPrice !== null && filters.minPrice !== undefined) count += 1;
    if (filters.maxPrice !== null && filters.maxPrice !== undefined) count += 1;
    if (filters.minDiscount !== null && filters.minDiscount !== undefined) count += 1;
    return count;
  }, [
    activeCategorySet.size,
    activePublisherSet.size,
    availabilityMode,
    filters.author,
    filters.bestsellersOnly,
    filters.language,
    filters.maxPrice,
    filters.minDiscount,
    filters.minPrice,
    filters.newArrivalsOnly,
    filters.search,
  ]);

  const handleToggleCategory = (categoryName: string) => {
    const lower = categoryName.toLowerCase();
    const nextNames: string[] = [];
    let removed = false;

    for (const item of categoryItems) {
      const isSelected = activeCategorySet.has(item.name.toLowerCase());
      if (item.name.toLowerCase() === lower) {
        if (isSelected) {
          removed = true;
        } else {
          nextNames.push(item.name);
        }
      } else if (isSelected) {
        nextNames.push(item.name);
      }
    }

    if (!removed && !nextNames.some((n) => n.toLowerCase() === lower)) {
      nextNames.push(categoryName);
    }

    onUpdateFilters({
      categories: nextNames,
      category: nextNames.length === 1 ? nextNames[0] : 'All',
      categoryTopic: undefined,
      categoryId:
        nextNames.length === 1
          ? categoryItems.find((c) => c.name === nextNames[0])?.dbId || 'All'
          : 'All',
    });
  };

  const handleTogglePublisher = (publisherName: string) => {
    const lower = publisherName.toLowerCase();
    const current = publisherItems
      .filter((p) => activePublisherSet.has(p.name.toLowerCase()))
      .map((p) => p.name);

    const exists = current.some((p) => p.toLowerCase() === lower);
    const next = exists
      ? current.filter((p) => p.toLowerCase() !== lower)
      : [...current, publisherName];

    onUpdateFilters({
      publishers: next,
      publisher: next.length === 1 ? next[0] : 'All',
    });
  };

  const handleAvailabilityToggle = (target: 'in-stock' | 'out-of-stock') => {
    if (target === 'in-stock') {
      if (availabilityMode === 'in-stock') {
        onUpdateFilters({ availability: 'all', inStockOnly: false });
      } else {
        onUpdateFilters({ availability: 'in-stock', inStockOnly: true });
      }
      return;
    }

    if (availabilityMode === 'out-of-stock') {
      onUpdateFilters({ availability: 'all', inStockOnly: false });
    } else {
      onUpdateFilters({ availability: 'out-of-stock', inStockOnly: false });
    }
  };

  const sliderMaxValue =
    filters.maxPrice !== null && filters.maxPrice !== undefined
      ? Math.min(catalogMaxPrice, Math.max(catalogMinPrice, filters.maxPrice))
      : catalogMaxPrice;

  const sliderMinValue =
    filters.minPrice !== null && filters.minPrice !== undefined
      ? Math.max(catalogMinPrice, Math.min(sliderMaxValue, filters.minPrice))
      : catalogMinPrice;

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    catalogTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderFilterSections = () => (
    <div>
      {/* Category */}
      <FilterAccordion
        title="Category"
        isOpen={openSections.category}
        activeCount={activeCategorySet.size}
        onToggle={() => toggleSection('category')}
      >
        {categoryItems.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No categories available</p>
        ) : (
          <div className="space-y-2">
            {categoryItems.map((cat) => {
              const checked = activeCategorySet.has(cat.name.toLowerCase());
              return (
                <label
                  key={cat.key}
                  className="flex items-center justify-between gap-2 text-[13px] text-[#374151] hover:text-[#111827] cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleCategory(cat.name)}
                      className="h-3.5 w-3.5 rounded-[3px] border-[#D1D5DB] accent-[#064E3B] cursor-pointer shrink-0"
                    />
                    <span className={`truncate ${checked ? 'font-semibold text-[#064E3B]' : ''}`}>
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-[11.5px] text-[#6B7280] tabular-nums shrink-0">
                    ({cat.count})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterAccordion>

      {/* Availability */}
      <FilterAccordion
        title="Availability"
        isOpen={openSections.availability}
        activeCount={availabilityMode !== 'all' ? 1 : 0}
        onToggle={() => toggleSection('availability')}
      >
        <div className="space-y-2">
          <label className="flex items-center justify-between gap-2 text-[13px] text-[#374151] hover:text-[#111827] cursor-pointer">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={availabilityMode === 'in-stock'}
                onChange={() => handleAvailabilityToggle('in-stock')}
                className="h-3.5 w-3.5 rounded-[3px] border-[#D1D5DB] accent-[#064E3B] cursor-pointer"
              />
              <span
                className={
                  availabilityMode === 'in-stock' ? 'font-semibold text-[#064E3B]' : ''
                }
              >
                In Stock
              </span>
            </span>
            <span className="text-[11.5px] text-[#6B7280] tabular-nums">({inStockCount})</span>
          </label>

          <label className="flex items-center justify-between gap-2 text-[13px] text-[#374151] hover:text-[#111827] cursor-pointer">
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={availabilityMode === 'out-of-stock'}
                onChange={() => handleAvailabilityToggle('out-of-stock')}
                className="h-3.5 w-3.5 rounded-[3px] border-[#D1D5DB] accent-[#064E3B] cursor-pointer"
              />
              <span
                className={
                  availabilityMode === 'out-of-stock' ? 'font-semibold text-[#064E3B]' : ''
                }
              >
                Out of Stock
              </span>
            </span>
            <span className="text-[11.5px] text-[#6B7280] tabular-nums">({outOfStockCount})</span>
          </label>
        </div>
      </FilterAccordion>

      {/* Price Range */}
      <FilterAccordion
        title="Price Range"
        isOpen={openSections.price}
        activeCount={
          (filters.minPrice !== null && filters.minPrice !== undefined) ||
          (filters.maxPrice !== null && filters.maxPrice !== undefined)
            ? 1
            : 0
        }
        onToggle={() => toggleSection('price')}
      >
        <div className="space-y-3">
          <div>
            <input
              type="range"
              aria-label="Maximum price range slider"
              min={catalogMinPrice}
              max={catalogMaxPrice}
              value={sliderMaxValue}
              onChange={(e) => {
                const nextMax = Number(e.target.value);
                onUpdateFilters({
                  maxPrice: nextMax >= catalogMaxPrice ? null : nextMax,
                });
              }}
              className="w-full h-1.5 bg-[#E5E7EB] rounded-lg appearance-none cursor-pointer accent-[#064E3B]"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] text-[#6B7280] tabular-nums">
              <span>₹{catalogMinPrice.toLocaleString('en-IN')}</span>
              <span>₹{sliderMaxValue.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="price-min-input" className="block text-[10.5px] text-[#6B7280] mb-1">
                Min (₹)
              </label>
              <input
                id="price-min-input"
                type="number"
                min={0}
                max={catalogMaxPrice}
                placeholder={String(catalogMinPrice)}
                value={filters.minPrice ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (val === '') {
                    onUpdateFilters({ minPrice: null });
                    return;
                  }
                  const num = Math.max(0, Number(val));
                  if (!Number.isNaN(num)) {
                    onUpdateFilters({ minPrice: num });
                  }
                }}
                className="w-full h-8 px-2 text-[12px] bg-[#FAF9F6] border border-[#D1D5DB] rounded-[6px] tabular-nums focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div>
              <label htmlFor="price-max-input" className="block text-[10.5px] text-[#6B7280] mb-1">
                Max (₹)
              </label>
              <input
                id="price-max-input"
                type="number"
                min={0}
                max={catalogMaxPrice * 2}
                placeholder={String(catalogMaxPrice)}
                value={filters.maxPrice ?? ''}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  if (val === '') {
                    onUpdateFilters({ maxPrice: null });
                    return;
                  }
                  const num = Math.max(0, Number(val));
                  if (!Number.isNaN(num)) {
                    onUpdateFilters({ maxPrice: num });
                  }
                }}
                className="w-full h-8 px-2 text-[12px] bg-[#FAF9F6] border border-[#D1D5DB] rounded-[6px] tabular-nums focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>
        </div>
      </FilterAccordion>

      {/* Discount */}
      <FilterAccordion
        title="Discount"
        isOpen={openSections.discount}
        activeCount={filters.minDiscount !== null && filters.minDiscount !== undefined ? 1 : 0}
        onToggle={() => toggleSection('discount')}
      >
        <div className="space-y-2">
          {DISCOUNT_TIERS.map((tier) => {
            const checked = filters.minDiscount === tier.value;
            return (
              <label
                key={tier.value}
                className="flex items-center justify-between gap-2 text-[13px] text-[#374151] hover:text-[#111827] cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onUpdateFilters({
                        minDiscount: checked ? null : tier.value,
                      })
                    }
                    className="h-3.5 w-3.5 rounded-[3px] border-[#D1D5DB] accent-[#064E3B] cursor-pointer"
                  />
                  <span className={checked ? 'font-semibold text-[#064E3B]' : ''}>
                    {tier.label}
                  </span>
                </span>
                <span className="text-[11.5px] text-[#6B7280] tabular-nums">
                  ({discountCounts[tier.value] ?? 0})
                </span>
              </label>
            );
          })}
        </div>
      </FilterAccordion>

      {/* Publisher */}
      <FilterAccordion
        title="Publisher"
        isOpen={openSections.publisher}
        activeCount={activePublisherSet.size}
        onToggle={() => toggleSection('publisher')}
      >
        {publisherItems.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No publishers available</p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {publisherItems.map((pub) => {
              const checked = activePublisherSet.has(pub.name.toLowerCase());
              return (
                <label
                  key={pub.name}
                  className="flex items-center justify-between gap-2 text-[13px] text-[#374151] hover:text-[#111827] cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleTogglePublisher(pub.name)}
                      className="h-3.5 w-3.5 rounded-[3px] border-[#D1D5DB] accent-[#064E3B] cursor-pointer shrink-0"
                    />
                    <span className={`truncate ${checked ? 'font-semibold text-[#064E3B]' : ''}`}>
                      {pub.name}
                    </span>
                  </span>
                  <span className="text-[11.5px] text-[#6B7280] tabular-nums shrink-0">
                    ({pub.count})
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </FilterAccordion>
    </div>
  );

  return (
    <main className="bg-white min-h-[75vh] overflow-x-clip">
      {/* 1. COMPACT BREADCRUMB */}
      <nav
        aria-label="Breadcrumb"
        className="bg-white border-b border-[#F3F4F6]"
      >
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 py-2.5 flex items-center gap-1.5 text-[12px] text-[#6B7280] overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#064E3B] font-medium transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" aria-hidden="true" />
          {isCategoryView ? (
            <>
              <button
                type="button"
                onClick={onResetFilters}
                className="hover:text-[#064E3B] font-medium transition-colors cursor-pointer"
              >
                All Books
              </button>
              <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" aria-hidden="true" />
              <span className="text-[#111827] font-semibold truncate">{categoryPageTitle}</span>
            </>
          ) : (
            <span className="text-[#111827] font-semibold">{breadcrumbLabel}</span>
          )}
        </div>
      </nav>

      {/* 2. CATEGORY HEADING ONLY OR ALL BOOKS / BEST SELLERS BANNER */}
      {isCategoryView ? (
        <section className="bg-white border-b border-[#E5E7EB]">
          <div className="mx-auto max-w-[1220px] px-4 sm:px-6 py-3.5 sm:py-4">
            <h1 className="text-[22px] sm:text-[26px] lg:text-[30px] font-bold text-[#111827] leading-tight tracking-[-0.02em]">
              {categoryPageTitle}
            </h1>
          </div>
        </section>
      ) : (
        <section
          aria-label={`${bannerTitle} Banner`}
          className="w-full overflow-hidden bg-[#E5E2DA] border-b border-[#E5E7EB]"
        >
          <div className="mx-auto max-w-[1220px] px-4 sm:px-6 lg:h-[244px] xl:h-[260px] flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
            {/* Left Text Column */}
            <div className="w-full md:w-[48%] md:max-w-[540px] pt-6 pb-2 md:py-6 lg:py-0 z-10">
              <h1 className="text-[28px] sm:text-[34px] lg:text-[38px] font-bold text-[#111827] leading-[1.12] tracking-[-0.025em]">
                {bannerTitle}
              </h1>
              <p className="mt-2.5 text-[14px] sm:text-[15px] text-[#374151] leading-[1.55] max-w-[500px]">
                {bannerSubtitle}
              </p>
            </div>

            {/* Right Book Collection Photography (Complete, Uncropped Top-to-Bottom) */}
            <div className="relative md:h-[196px] lg:h-full md:w-[50%] flex items-center justify-center md:justify-end shrink-0 select-none pointer-events-none">
              <div className="relative h-[186px] sm:h-[210px] md:h-full w-auto max-w-full overflow-hidden">
                <img
                  src="/images/hero/hero-showcase.jpg"
                  alt="Complete collection of authentic Islamic hardcover books"
                  className="block h-full w-auto max-w-full object-contain object-right"
                />
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute inset-y-0 left-0 w-24"
                  style={{
                    background:
                      'linear-gradient(90deg, #E5E2DA 0%, rgba(229, 226, 218, 0.72) 45%, rgba(229, 226, 218, 0) 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute inset-y-0 right-0 w-8"
                  style={{
                    background:
                      'linear-gradient(270deg, #E5E2DA 0%, rgba(229, 226, 218, 0) 100%)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. TWO-COLUMN CATALOG: LEFT FILTER SIDEBAR + RIGHT BOOK GRID */}
      <section
        ref={catalogTopRef}
        className={`mx-auto max-w-[1220px] px-4 sm:px-6 ${
          isCategoryView ? 'py-4 sm:py-6' : 'py-6 sm:py-8'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start gap-6 xl:gap-7">
          {/* Desktop Filter Sidebar */}
          <aside
            aria-label="Filter books"
            className="hidden lg:block w-[248px] xl:w-[260px] shrink-0 bg-white border border-[#E5E7EB] rounded-[10px] p-4"
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#111827]">
                <SlidersHorizontal className="h-4 w-4 text-[#064E3B]" />
                <span>Filters</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                    activeFilterCount > 0
                      ? 'bg-[#EAF4EE] text-[#064E3B]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  {activeFilterCount}
                </span>
              </div>
              <button
                type="button"
                onClick={onResetFilters}
                disabled={activeFilterCount === 0}
                className={`text-[12px] font-semibold inline-flex items-center gap-1 transition-colors ${
                  activeFilterCount > 0
                    ? 'text-[#064E3B] hover:underline cursor-pointer'
                    : 'text-[#9CA3AF] cursor-default'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>

            {renderFilterSections()}
          </aside>

          {/* Right Product Area */}
          <div className="flex-1 min-w-0 w-full">
            {/* Catalog Toolbar */}
            <div className="pb-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {/* Mobile Filters Drawer Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden h-9 px-3 rounded-[6px] border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] text-[12.5px] font-semibold text-[#111827] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#064E3B]" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#064E3B] text-white text-[10px] font-bold tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <p className="text-[12.5px] sm:text-[13px] text-[#6B7280] tabular-nums">
                  {loading ? (
                    'Loading books...'
                  ) : (
                    <>
                      Showing{' '}
                      <span className="font-semibold text-[#111827]">
                        {rangeStart}&ndash;{rangeEnd}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-[#111827]">
                        {filteredBooks.length}
                      </span>{' '}
                      {filteredBooks.length === 1 ? 'book' : 'books'}
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="catalog-sort-select"
                    className="hidden sm:inline text-[12.5px] text-[#6B7280]"
                  >
                    Sort by:
                  </label>
                  <select
                    id="catalog-sort-select"
                    aria-label="Sort by"
                    value={effectiveSortBy}
                    onChange={(e) =>
                      onUpdateFilters({
                        sortBy: e.target.value as CatalogFilters['sortBy'],
                      })
                    }
                    className="h-9 px-2.5 bg-white border border-[#D1D5DB] rounded-[6px] text-[12.5px] font-medium text-[#111827] focus:outline-none focus:border-[#064E3B] cursor-pointer"
                  >
                    <option value="popularity">Popularity</option>
                    <option value="newest">Newest</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    {hasRatingData && <option value="rating">Rating</option>}
                  </select>
                </div>

                {/* Grid / List View Switcher */}
                <div
                  role="group"
                  aria-label="View mode"
                  className="inline-flex items-center border border-[#D1D5DB] rounded-[6px] overflow-hidden bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    aria-pressed={viewMode === 'grid'}
                    className={`h-9 w-9 inline-flex items-center justify-center transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#EAF4EE] text-[#064E3B]'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    className={`h-9 w-9 inline-flex items-center justify-center border-l border-[#D1D5DB] transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[#EAF4EE] text-[#064E3B]'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips (shows search, author, language, price, discount, etc.) */}
            {activeFilterCount > 0 && (
              <div className="pt-3 flex flex-wrap items-center gap-2">
                {filters.categoryTopic && activeCategorySet.size === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFilters({
                        categoryTopic: undefined,
                        category: 'All',
                        categoryId: 'All',
                        categories: [],
                        search: '',
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>Category: {filters.categoryTopic}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {filters.search.trim() !== '' && !filters.categoryTopic && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ search: '' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[11.5px] font-medium text-[#111827] cursor-pointer"
                  >
                    <span>Search: &ldquo;{filters.search.trim()}&rdquo;</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {filters.language !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ language: 'All' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>Language: {filters.language}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {filters.author !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ author: 'All' })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>Author: {filters.author}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {filters.newArrivalsOnly && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ newArrivalsOnly: false })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>New Arrivals</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {Array.from(activeCategorySet).map((catLower) => {
                  const label =
                    categoryItems.find((c) => c.name.toLowerCase() === catLower)?.name ||
                    filters.category;
                  return (
                    <button
                      key={catLower}
                      type="button"
                      onClick={() => {
                        handleToggleCategory(label);
                        if (filters.categoryTopic) {
                          onUpdateFilters({ categoryTopic: undefined });
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                    >
                      <span>{label}</span>
                      <X className="h-3 w-3" />
                    </button>
                  );
                })}
                {Array.from(activePublisherSet).map((pubLower) => {
                  const label =
                    publisherItems.find((p) => p.name.toLowerCase() === pubLower)?.name ||
                    filters.publisher;
                  return (
                    <button
                      key={pubLower}
                      type="button"
                      onClick={() => handleTogglePublisher(label)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                    >
                      <span>{label}</span>
                      <X className="h-3 w-3" />
                    </button>
                  );
                })}
                {(filters.minPrice !== null || filters.maxPrice !== null) && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ minPrice: null, maxPrice: null })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>
                      ₹{sliderMinValue.toLocaleString('en-IN')}&ndash;₹
                      {sliderMaxValue.toLocaleString('en-IN')}
                    </span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {filters.minDiscount !== null && filters.minDiscount !== undefined && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ minDiscount: null })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF4EE] text-[11.5px] font-medium text-[#064E3B] cursor-pointer"
                  >
                    <span>{filters.minDiscount}% Off or more</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="text-[11.5px] font-semibold text-[#6B7280] hover:text-[#064E3B] underline ml-1 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Catalog Content States */}
            <div className="mt-5">
              {loading ? (
                <div
                  className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4"
                  aria-busy="true"
                >
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="bg-white border border-[#E5E7EB] rounded-[10px] p-3 space-y-2.5 animate-pulse"
                    >
                      <div className="bg-[#F8F8F5] rounded-[6px] h-[176px]" />
                      <div className="h-4 w-4/5 bg-[#E5E7EB] rounded" />
                      <div className="h-3 w-1/2 bg-[#F3F4F6] rounded" />
                      <div className="h-4 w-24 bg-[#E5E7EB] rounded" />
                      <div className="h-9 w-full bg-[#EAF4EE] rounded-[6px]" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-[10px] p-10 text-center">
                  <AlertCircle className="h-8 w-8 text-[#991B1B] mx-auto mb-3" />
                  <h2 className="text-lg font-bold text-[#111827]">
                    Unable to load catalog
                  </h2>
                  <p className="mt-1.5 text-sm text-[#991B1B]">{error}</p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-4 h-9 px-5 bg-[#064E3B] text-white text-xs font-semibold rounded-[6px] hover:bg-[#053B2D] cursor-pointer"
                    >
                      Try Again
                    </button>
                  )}
                </div>
              ) : books.length === 0 ? (
                <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-12 text-center">
                  <h2 className="text-lg font-bold text-[#111827]">
                    {emptyStateTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6B7280]">
                    {emptyStateDescription}
                  </p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-4 h-9 px-5 bg-[#064E3B] text-white text-xs font-semibold rounded-[6px] hover:bg-[#053B2D] cursor-pointer"
                    >
                      Refresh Catalog
                    </button>
                  )}
                </div>
              ) : filteredBooks.length === 0 ? (
                <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-12 text-center">
                  <h2 className="text-lg font-bold text-[#111827]">
                    {filters.newArrivalsOnly
                      ? 'No new arrivals available yet'
                      : 'No books match those filters'}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6B7280]">
                    Try adjusting or clearing your filters to view more books from our collection.
                  </p>
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="mt-4 h-9 px-5 bg-[#064E3B] text-white text-xs font-semibold rounded-[6px] hover:bg-[#053B2D] cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="flex flex-col gap-3.5">
                  {paginatedBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      layout="list"
                      isWishlisted={wishlistIds.includes(book.id)}
                      onToggleWishlist={onToggleWishlist}
                      onAddToCart={onAddToCart}
                      onSelectBook={(id) => onNavigate('book', { bookId: id })}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                  {paginatedBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      layout="grid"
                      isWishlisted={wishlistIds.includes(book.id)}
                      onToggleWishlist={onToggleWishlist}
                      onAddToCart={onAddToCart}
                      onSelectBook={(id) => onNavigate('book', { bookId: id })}
                    />
                  ))}
                </div>
              )}

              {/* Dynamic Pagination */}
              {!loading && !error && filteredBooks.length > 0 && (
                <nav
                  aria-label="Catalog pagination"
                  className="mt-8 pt-6 border-t border-[#E5E7EB] flex items-center justify-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="h-9 w-9 rounded-[6px] border border-[#E5E7EB] bg-white text-[#374151] hover:border-[#064E3B] hover:text-[#064E3B] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>

                  {paginationItems.map((item) =>
                    typeof item === 'number' ? (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={item === safePage ? 'page' : undefined}
                        className={`h-9 min-w-[36px] px-2.5 rounded-[6px] text-[13px] font-semibold tabular-nums transition-colors cursor-pointer ${
                          item === safePage
                            ? 'bg-[#064E3B] text-white border border-[#064E3B]'
                            : 'bg-white text-[#374151] border border-[#E5E7EB] hover:border-[#064E3B] hover:text-[#064E3B]'
                        }`}
                      >
                        {item}
                      </button>
                    ) : (
                      <span
                        key={item}
                        aria-hidden="true"
                        className="px-1.5 text-[13px] text-[#9CA3AF] select-none"
                      >
                        ...
                      </span>
                    ),
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="h-9 w-9 rounded-[6px] border border-[#E5E7EB] bg-white text-[#374151] hover:border-[#064E3B] hover:text-[#064E3B] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile / Tablet Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter catalog books"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <div className="relative z-10 w-[300px] max-w-[85vw] h-full bg-white shadow-xl flex flex-col">
            <div className="px-4 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                <SlidersHorizontal className="h-4 w-4 text-[#064E3B]" />
                <span>Filters</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full tabular-nums ${
                    activeFilterCount > 0
                      ? 'bg-[#EAF4EE] text-[#064E3B]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  {activeFilterCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">{renderFilterSections()}</div>

            <div className="p-4 border-t border-[#E5E7EB] flex items-center gap-2.5 bg-[#FAF9F6]">
              <button
                type="button"
                onClick={onResetFilters}
                className="h-10 px-4 rounded-[6px] border border-[#D1D5DB] bg-white text-xs font-semibold text-[#374151] cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 h-10 px-4 rounded-[6px] bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#053B2D] cursor-pointer"
              >
                Show {filteredBooks.length} {filteredBooks.length === 1 ? 'Book' : 'Books'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
