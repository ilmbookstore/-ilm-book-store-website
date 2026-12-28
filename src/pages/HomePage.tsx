import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  BookText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { STORE_FAQS, STORE_IMAGES } from '../data/catalog';
import { resolveStoreCategories } from '../services/supabaseCatalogService';
import type {
  AppPage,
  Book,
  CatalogFilters,
  Category,
  CustomerReview,
  Review,
  StoreConfig,
} from '../types';
import { BookCard } from '../components/BookCard';

const BEST_SELLER_TITLE_MATCHERS: Array<(normalized: string) => boolean> = [
  (n) =>
    n === 'seerat e umar ibn al khattab' ||
    n.includes('seerat e umar') ||
    n.includes('seerat umar'),
  (n) =>
    n === 'ar raheeq al makhtum' ||
    n === 'al raheeq al makhtum' ||
    n.includes('raheeq al makhtum'),
  (n) =>
    n === 'tareekh se sabak' ||
    n === 'tareekh se sabaq' ||
    n.includes('tareekh se sabak') ||
    n.includes('tareekh se sabaq'),
];

function normalizeBookTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

interface HomePageProps {
  books: Book[];
  categories: Category[];
  reviews: Review[];
  customerReviews?: CustomerReview[];
  openReviewFormSignal?: number;
  showAnnouncement?: boolean;
  onDismissAnnouncement?: () => void;
  storeConfig: StoreConfig;
  wishlistIds: string[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; articleId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
  onSubscribeNewsletter: (email: string) => Promise<void>;
  onSubmitCustomerReview?: (payload: {
    customerName: string;
    customerEmail: string;
    rating: number;
    reviewTitle?: string;
    reviewMessage: string;
  }) => Promise<void>;
}

const REVIEW_COOLDOWN_KEY = 'ilm_last_review_submit_v1';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const HomePage: React.FC<HomePageProps> = ({
  books,
  categories,
  reviews,
  customerReviews = [],
  openReviewFormSignal = 0,
  showAnnouncement = true,
  onDismissAnnouncement,
  storeConfig: _storeConfig,
  wishlistIds,
  loading = false,
  error = null,
  onRetry,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  onSubscribeNewsletter,
  onSubmitCustomerReview,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [failedCategoryImages, setFailedCategoryImages] = useState<Record<string, boolean>>({});
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revMessage, setRevMessage] = useState('');
  const [revHoneypot, setRevHoneypot] = useState('');
  const [revBusy, setRevBusy] = useState(false);
  const [revError, setRevError] = useState('');
  const [revSuccess, setRevSuccess] = useState(false);
  const reviewsSectionRef = useRef<HTMLElement>(null);
  const categoriesTrackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    if (openReviewFormSignal > 0) {
      setShowReviewForm(true);
      setRevSuccess(false);
      window.setTimeout(() => {
        reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [openReviewFormSignal]);

  const featuredCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  const updateCategoryScrollState = useCallback(() => {
    const el = categoriesTrackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateCategoryScrollState();
    const handleResize = () => updateCategoryScrollState();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [featuredCategories.length, updateCategoryScrollState]);

  const scrollCategories = (direction: 'left' | 'right') => {
    const el = categoriesTrackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const quranCategory = useMemo(
    () => featuredCategories.find((c) => c.slug === 'quran-tafseer'),
    [featuredCategories],
  );

  const bestSellerBooks = useMemo(() => {
    const picked: Book[] = [];
    const seenIds = new Set<string>();

    for (const matcher of BEST_SELLER_TITLE_MATCHERS) {
      const match = books.find((b) => !seenIds.has(b.id) && matcher(normalizeBookTitle(b.title)));
      if (match) {
        picked.push(match);
        seenIds.add(match.id);
      }
    }

    for (const b of books) {
      if (picked.length >= 4) break;
      if (!seenIds.has(b.id) && b.isBestseller) {
        picked.push(b);
        seenIds.add(b.id);
      }
    }

    return picked.slice(0, 4);
  }, [books]);

  const bestSellerIds = useMemo(
    () => new Set(bestSellerBooks.map((b) => b.id)),
    [bestSellerBooks],
  );

  const quranBooks = useMemo(
    () =>
      books
        .filter(
          (b) =>
            !bestSellerIds.has(b.id) &&
            ((quranCategory?.dbId && b.categoryId === quranCategory.dbId) ||
              b.categorySlug === 'quran-tafseer' ||
              b.category.toLowerCase().includes('quran')),
        )
        .slice(0, 3),
    [books, bestSellerIds, quranCategory],
  );

  const displayReviews = useMemo(() => {
    if (customerReviews.length > 0) {
      return [...customerReviews]
        .filter((r) => r.status === 'approved')
        .sort(
          (a, b) =>
            Number(b.isFeatured) - Number(a.isFeatured) ||
            b.createdAt.localeCompare(a.createdAt),
        );
    }
    return reviews.map((r) => ({
      id: r.id,
      customerName: r.authorName,
      rating: r.rating,
      reviewTitle: r.title,
      reviewMessage: r.comment,
      bookId: r.bookId,
      status: 'approved' as const,
      isFeatured: false,
      createdAt: r.createdAt,
      city: r.city,
    }));
  }, [customerReviews, reviews]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError('');
    setRevSuccess(false);

    // Honeypot anti-spam check
    if (revHoneypot.trim().length > 0) {
      setRevSuccess(true);
      return;
    }

    const cleanName = revName.trim();
    const cleanEmail = revEmail.trim().toLowerCase();
    const cleanMessage = revMessage.trim();

    if (cleanName.length < 2) {
      setRevError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setRevError('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 5) {
      setRevError('Please write a review message of at least 5 characters.');
      return;
    }

    // Prevent rapid duplicate submissions
    try {
      const rawPrev = window.localStorage.getItem(REVIEW_COOLDOWN_KEY);
      if (rawPrev) {
        const parsed = JSON.parse(rawPrev) as { ts?: number; sig?: string };
        const sig = `${cleanEmail}::${cleanMessage.toLowerCase()}`;
        if (parsed.ts && Date.now() - parsed.ts < 60_000) {
          setRevError(
            parsed.sig === sig
              ? 'This review was just submitted and is pending approval.'
              : 'Please wait a minute before submitting another review.',
          );
          return;
        }
      }
    } catch {
      // Ignore storage availability errors
    }

    if (!onSubmitCustomerReview) {
      setRevError('Review submissions are temporarily unavailable.');
      return;
    }

    setRevBusy(true);
    try {
      await onSubmitCustomerReview({
        customerName: cleanName,
        customerEmail: cleanEmail,
        rating: revRating,
        reviewTitle: revTitle.trim() || undefined,
        reviewMessage: cleanMessage,
      });
      try {
        window.localStorage.setItem(
          REVIEW_COOLDOWN_KEY,
          JSON.stringify({
            ts: Date.now(),
            sig: `${cleanEmail}::${cleanMessage.toLowerCase()}`,
          }),
        );
      } catch {
        // Ignore storage quota errors
      }
      setRevName('');
      setRevEmail('');
      setRevRating(5);
      setRevTitle('');
      setRevMessage('');
      setRevSuccess(true);
    } catch (err) {
      setRevError(
        err instanceof Error ? err.message : 'Unable to submit your review right now.',
      );
    } finally {
      setRevBusy(false);
    }
  };

  const faqs = useMemo(() => STORE_FAQS.slice(0, 5), []);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    try {
      await onSubscribeNewsletter(newsletterEmail.trim());
      setNewsletterDone(true);
      setNewsletterEmail('');
    } finally {
      setNewsletterBusy(false);
    }
  };

  return (
    <main className="overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="border-b border-[#E4DFD5] bg-[#FAF9F6] overflow-x-clip">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-4 pb-5 sm:py-8 lg:py-14">
          <div className="flex flex-col gap-3.5 sm:gap-5 lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
            <div className="contents lg:col-span-6 lg:flex lg:flex-col lg:justify-center">
              <div className="order-1 lg:order-none min-w-0">
                <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#144536] mb-1.5 sm:mb-3">
                  Ilm Book Store · Islamic Books for a Better Life
                </p>
                <h1 className="font-heading text-[28px] sm:text-4xl lg:text-[48px] xl:text-[52px] font-bold text-[#1C2420] leading-[1.15] text-balance">
                  Find Your Next Meaningful Read.
                </h1>
                <p className="mt-2.5 sm:mt-4 lg:mt-5 text-sm sm:text-[17px] text-[#45504A] leading-relaxed max-w-[540px]">
                  Explore authentic Islamic books on the Qur&apos;an, Hadith, Seerah, spirituality and more.
                </p>
              </div>

              {showAnnouncement && (
                <div className="order-3 lg:hidden relative bg-[#144536] text-[#F7F4EC] rounded-sm min-h-8 py-2 pl-3 pr-8 flex items-center justify-center text-[11px] sm:text-xs font-body">
                  <p className="text-center font-medium tracking-wide leading-snug">
                    Authentic Islamic Books · Free Shipping on Orders Above ₹750
                  </p>
                  {onDismissAnnouncement && (
                    <button
                      type="button"
                      onClick={onDismissAnnouncement}
                      aria-label="Dismiss announcement bar"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-[#CFE0D9] hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="order-4 lg:order-none lg:mt-7 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', {
                      filters: { language: 'All', category: 'All', categoryId: 'All' },
                    })
                  }
                  className="h-11 sm:h-12 px-2.5 sm:px-6 bg-[#144536] text-white text-xs sm:text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore All Books</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </button>
                <a
                  href="#explore-book-categories"
                  className="h-11 sm:h-12 px-2.5 sm:px-6 bg-white border border-[#CFC8BA] text-[#1C2420] text-xs sm:text-sm font-semibold rounded-sm hover:border-[#144536] hover:text-[#144536] transition-colors inline-flex items-center justify-center whitespace-nowrap"
                >
                  Browse Collections
                </a>
              </div>
            </div>

            <div className="order-2 lg:order-none lg:col-span-6 min-w-0 w-full">
              <div className="relative w-full aspect-[16/10] lg:aspect-[5/4] max-h-[260px] sm:max-h-[360px] lg:max-h-[440px] overflow-hidden rounded-md border border-[#E4DFD5] bg-[#EAE5DA]">
                <img
                  src={STORE_IMAGES.heroLibrary}
                  alt="Curated Islamic hardcover books and Quran editions on a sunlit wooden reading table"
                  referrerPolicy="no-referrer"
                  className="block h-full w-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
          <div className="p-4 bg-[#FDF2F2] border border-[#E8B8B8] rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#8C2D2D]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="h-9 px-4 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] whitespace-nowrap cursor-pointer"
              >
                Retry Loading Catalog
              </button>
            )}
          </div>
        </section>
      )}

      {/* 2. BEST SELLERS */}
      {!loading && bestSellerBooks.length > 0 && (
        <section className="bg-white border-b border-[#E4DFD5] py-8 sm:py-12 lg:py-16">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="flex items-baseline justify-between gap-3 mb-5 sm:mb-8">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  Best Sellers
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: { language: 'All', category: 'All', categoryId: 'All' },
                  })
                }
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>See All Books</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${
                bestSellerBooks.length === 2
                  ? 'lg:grid-cols-2'
                  : bestSellerBooks.length >= 4
                    ? 'lg:grid-cols-4'
                    : 'lg:grid-cols-3'
              }`}
            >
              {bestSellerBooks.map((book) => (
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
          </div>
        </section>
      )}

      {/* 3. EXPLORE BOOK CATEGORIES */}
      <section
        id="explore-book-categories"
        className="border-b border-[#E4DFD5] bg-[#FAF9F6] py-14 lg:py-16"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                Explore Book Categories
              </h2>
            </div>
            <div className="flex items-center gap-4">
              {(canScrollLeft || canScrollRight) && (
                <div className="hidden md:flex items-center gap-1.5" aria-label="Scroll categories">
                  <button
                    type="button"
                    onClick={() => scrollCategories('left')}
                    disabled={!canScrollLeft}
                    aria-label="Scroll categories left"
                    className="h-9 w-9 rounded-sm border border-[#D8D1C4] bg-white text-[#1C2420] hover:border-[#144536] hover:text-[#144536] disabled:opacity-35 disabled:pointer-events-none transition-colors inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCategories('right')}
                    disabled={!canScrollRight}
                    aria-label="Scroll categories right"
                    className="h-9 w-9 rounded-sm border border-[#D8D1C4] bg-white text-[#1C2420] hover:border-[#144536] hover:text-[#144536] disabled:opacity-35 disabled:pointer-events-none transition-colors inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: { language: 'All', category: 'All', categoryId: 'All' },
                  })
                }
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Browse Full Catalog</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={categoriesTrackRef}
            onScroll={updateCategoryScrollState}
            className="flex flex-nowrap items-stretch gap-5 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1"
          >
            {featuredCategories.map((cat) => {
              const displayImage = failedCategoryImages[cat.id]
                ? STORE_IMAGES.englishBooks
                : cat.imageUrl;

              return (
                <article
                  key={cat.id}
                  className="group w-[268px] sm:w-[292px] lg:w-[312px] shrink-0 snap-start flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(20,69,54,0.18)]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('catalog', {
                        filters: {
                          language: 'All',
                          category: cat.name,
                          categoryId: cat.dbId || 'All',
                        },
                      })
                    }
                    className="aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#EAE5DA] text-left cursor-pointer"
                  >
                    <img
                      src={displayImage}
                      alt={cat.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCategoryImages((prev) => ({ ...prev, [cat.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <h3 className="font-heading text-xl font-bold text-[#1C2420]">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="mt-1.5 text-sm text-[#525E57] line-clamp-2 min-h-[2.5rem]">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('catalog', {
                          filters: {
                            language: 'All',
                            category: cat.name,
                            categoryId: cat.dbId || 'All',
                          },
                        })
                      }
                      className="mt-5 w-full h-10 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Explore Category</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. WHY SHOP WITH ILM BOOK STORE? */}
      <section className="bg-white border-b border-[#E4DFD5] py-12 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420] mb-8">
            Why Shop With ILM Book Store?
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-7 lg:gap-0 lg:divide-x lg:divide-[#E4DFD5]">
            {[
              {
                title: 'Authentic Books',
                description: 'Genuine editions from trusted publishers.',
                Icon: BookText,
              },
              {
                title: 'Secure Payments',
                description: 'UPI, Cards & Cash on Delivery.',
                Icon: Banknote,
              },
              {
                title: 'Delivery Across India',
                description: 'Free shipping on orders above ₹800.',
                Icon: Truck,
              },
              {
                title: 'Carefully Packed',
                description: 'Every book packed with care.',
                Icon: ShieldCheck,
              },
            ].map(({ title, description, Icon }) => (
              <div
                key={title}
                className="flex items-start gap-3 sm:gap-3.5 lg:px-6 lg:first:pl-0 lg:last:pr-0"
              >
                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-[#F1F3F5] border border-[#E4E7EC] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5 text-[#1E3A8A]" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#1C2420] leading-snug">
                    {title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#525E57] leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NEW ARRIVALS PROMOTIONAL SECTION */}
      {_storeConfig.showNewArrivals !== false && (
        <section className="bg-[#FAF9F6] border-b border-[#E4DFD5] py-12 lg:py-14">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="bg-[#F2EFE9] border border-[#E4DFD5] rounded-md px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#144536] mb-2">
                  New Arrivals
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  Fresh Reads, New Knowledge
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#525E57] max-w-xl">
                  Explore the latest additions to our collection.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      language: 'All',
                      category: 'All',
                      categoryId: 'All',
                      newArrivalsOnly: true,
                    },
                  })
                }
                className="h-11 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shrink-0 self-start md:self-auto"
              >
                <span>Explore New Arrivals</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 6. QURAN & TAFSIR COLLECTION ("Closer to the Quran") */}
      <section className="bg-white border-b border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div
            className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${!loading && quranBooks.length > 0 ? 'mb-10' : ''
              }`}
          >
            <div className="lg:col-span-6">
              <p className="font-arabic text-xl text-[#144536] mb-2" dir="rtl" lang="ar">
                وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#1C2420] text-balance">
                Closer to the Quran.
              </h2>
              <p className="mt-3 text-base text-[#525E57] leading-relaxed max-w-xl">
                Explore translations and commentaries to reflect on its guidance every day.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', {
                      filters: {
                        language: 'All',
                        category: quranCategory?.name || 'Quran Tafseer',
                        categoryId: quranCategory?.dbId || 'All',
                      },
                    })
                  }
                  className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Shop Quran Tafseer</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[16/10] overflow-hidden rounded-md border border-[#E4DFD5] bg-[#EAE5DA]">
                <img
                  src={STORE_IMAGES.quranTafsir}
                  alt="Leather-bound Quran edition resting on a walnut rehal book stand"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {!loading && quranBooks.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {quranBooks.map((book) => (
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
      </section>

      {/* 7. CUSTOMER REVIEWS ("Words From Our Readers") */}
      <section
        id="customer-reviews"
        ref={reviewsSectionRef}
        className="bg-[#F2EFE9] border-b border-[#E4DFD5] py-14 lg:py-16"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                Words From Our Readers
              </h2>
              <p className="mt-1.5 text-sm text-[#525E57]">
                Discover what our readers say about their experience with ILM Book Store.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowReviewForm((prev) => !prev);
                setRevError('');
                setRevSuccess(false);
              }}
              className="h-10 px-5 bg-[#144536] text-white text-xs sm:text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
            >
              {showReviewForm ? 'Close Review Form' : 'Write a Review'}
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white border border-[#E4DFD5] rounded-md p-6 sm:p-8 mb-8 space-y-4"
            >
              <div>
                <h3 className="font-heading text-xl font-bold text-[#1C2420]">
                  Share Your Experience
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#525E57]">
                  Submitted reviews are verified by our team before appearing publicly. Your email is kept private.
                </p>
              </div>

              {revError && (
                <div className="p-3 bg-[#FDF2F2] border border-[#E8B8B8] rounded-sm text-xs sm:text-sm text-[#8C2D2D]">
                  {revError}
                </div>
              )}

              {revSuccess && (
                <div className="p-3.5 bg-[#EAF2EE] border border-[#B8D5C7] rounded-sm text-xs sm:text-sm text-[#144536] font-medium">
                  Thank you! Your review has been submitted and is pending admin approval.
                </div>
              )}

              {/* Honeypot field for automated spam filtering */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="review-website-field">Website</label>
                <input
                  id="review-website-field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={revHoneypot}
                  onChange={(e) => setRevHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="store-review-name"
                    className="block text-xs font-semibold text-[#1C2420] mb-1.5"
                  >
                    Customer Name *
                  </label>
                  <input
                    id="store-review-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm text-[#1C2420] focus:outline-none focus:border-[#144536]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="store-review-email"
                    className="block text-xs font-semibold text-[#1C2420] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="store-review-email"
                    type="email"
                    required
                    maxLength={160}
                    value={revEmail}
                    onChange={(e) => setRevEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm text-[#1C2420] focus:outline-none focus:border-[#144536]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <span className="block text-xs font-semibold text-[#1C2420] mb-1.5">
                    Star Rating *
                  </span>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRevRating(starVal)}
                        aria-label={`${starVal} star${starVal > 1 ? 's' : ''}`}
                        aria-pressed={revRating === starVal}
                        className="p-1.5 rounded-sm border border-[#E4DFD5] bg-[#FAF9F6] hover:border-[#B68D40] cursor-pointer"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            starVal <= revRating
                              ? 'fill-[#B68D40] text-[#B68D40]'
                              : 'text-[#CFC8BA]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-medium text-[#525E57]">
                      {revRating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="store-review-title"
                    className="block text-xs font-semibold text-[#1C2420] mb-1.5"
                  >
                    Review Title <span className="font-normal text-[#525E57]">(optional)</span>
                  </label>
                  <input
                    id="store-review-title"
                    type="text"
                    maxLength={160}
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="e.g. Authentic binding and quick delivery"
                    className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm text-[#1C2420] focus:outline-none focus:border-[#144536]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="store-review-message"
                  className="block text-xs font-semibold text-[#1C2420] mb-1.5"
                >
                  Review Message *
                </label>
                <textarea
                  id="store-review-message"
                  required
                  rows={3}
                  minLength={5}
                  maxLength={2000}
                  value={revMessage}
                  onChange={(e) => setRevMessage(e.target.value)}
                  placeholder="Share your thoughts on book quality, packaging, or delivery..."
                  className="w-full p-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm text-[#1C2420] focus:outline-none focus:border-[#144536]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="h-10 px-4 bg-white border border-[#CFC8BA] text-[#1C2420] text-xs font-semibold rounded-sm hover:border-[#144536] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revBusy}
                  className="h-10 px-6 bg-[#144536] text-white text-xs sm:text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {revBusy ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          )}

          {displayReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {displayReviews.slice(0, 6).map((rev) => {
                const reviewedBook = rev.bookId
                  ? books.find((b) => b.id === rev.bookId)
                  : undefined;
                const cityLabel = 'city' in rev && rev.city ? rev.city : undefined;
                return (
                  <div
                    key={rev.id}
                    className={`flex flex-col justify-between p-6 bg-white rounded-md border ${
                      rev.isFeatured
                        ? 'border-[#C9A45C] shadow-[0_8px_24px_-14px_rgba(20,69,54,0.22)]'
                        : 'border-[#E4DFD5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-0.5 text-[#B68D40]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-4 w-4 fill-[#B68D40]" />
                          ))}
                        </div>
                        {rev.isFeatured && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-sm bg-[#F7F2E4] border border-[#D9BC7A] text-[#7A5B1A]">
                            Featured
                          </span>
                        )}
                      </div>
                      {rev.reviewTitle && (
                        <h3 className="font-heading text-base font-bold text-[#1C2420]">
                          {rev.reviewTitle}
                        </h3>
                      )}
                      <p className="mt-2 text-sm text-[#45504A] leading-relaxed">
                        &ldquo;{rev.reviewMessage}&rdquo;
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#F0ECE3] text-xs text-[#525E57]">
                      <p className="font-semibold text-[#1C2420]">
                        {rev.customerName}
                        {cityLabel ? ` · ${cityLabel}` : ''}
                      </p>
                      {reviewedBook && (
                        <button
                          type="button"
                          onClick={() => onNavigate('book', { bookId: reviewedBook.id })}
                          className="mt-0.5 text-[#144536] hover:underline text-left line-clamp-1 cursor-pointer"
                        >
                          Reviewed: {reviewedBook.title}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-[#E4DFD5] rounded-md px-6 py-10 text-center">
              <p className="text-sm text-[#525E57]">
                Customer reviews will appear here soon.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 8. FINAL CALL-TO-ACTION */}
      <section className="bg-white border-b border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#1C2420] text-balance">
              Your Next Favourite Book Awaits.
            </h2>
            <p className="mt-3 text-base sm:text-[17px] text-[#525E57] leading-relaxed">
              Explore meaningful reads and bring home the gift of knowledge.
            </p>
            <div className="mt-7">
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      language: 'All',
                      category: 'All',
                      categoryId: 'All',
                      newArrivalsOnly: false,
                    },
                  })
                }
                className="h-12 px-7 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="text-center mb-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] rounded-md bg-white">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-body text-sm sm:text-base font-semibold text-[#1C2420]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#525E57] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#45504A] leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. NEWSLETTER */}
      <section className="bg-[#F2EFE9] border-t border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
          <div className="bg-[#144536] text-white rounded-md p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-md">
              <h2 className="font-heading text-2xl font-bold text-white">
                Receive Book Updates &amp; Reading Lists
              </h2>
              <p className="mt-2.5 text-sm text-[#D6E3DD] leading-relaxed">
                Updates when new translations, Urdu printings, and children&apos;s books arrive.
              </p>
            </div>

            <div className="w-full md:max-w-sm">
              {newsletterDone ? (
                <div className="p-4 bg-[#0E3328] border border-[#2C6451] rounded-sm text-sm text-[#EAF2EE]">
                  JazakAllahu Khayran! You are subscribed to Ilm Book Store updates.
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 bg-white text-[#1C2420] placeholder:text-[#6E7872] rounded-sm text-sm focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={newsletterBusy}
                    className="w-full h-11 bg-[#D9BC7A] text-[#14251F] text-sm font-bold rounded-sm hover:bg-[#E4CC93] transition-colors cursor-pointer"
                  >
                    {newsletterBusy ? 'Subscribing...' : 'Subscribe to Updates'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
