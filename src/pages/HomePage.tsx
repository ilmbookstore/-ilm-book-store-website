import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Headphones,
  Heart,
  Layers,
  LayoutGrid,
  Leaf,
  Package,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Users,
} from 'lucide-react';
import { STORE_FAQS } from '../data/catalog';
import { resolveStoreCategories } from '../services/supabaseCatalogService';
import type {
  AppPage,
  Book,
  CatalogFilters,
  Category,
  CustomerReview,
  HeroTrendingSlot,
  Review,
  StoreConfig,
} from '../types';
import { HeroBanner } from '../components/HeroBanner';

interface HomePageProps {
  books: Book[];
  categories: Category[];
  reviews: Review[];
  customerReviews?: CustomerReview[];
  heroTrendingSlots?: HeroTrendingSlot[];
  heroTrendingLoading?: boolean;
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

interface TrendingCardSpec {
  position: number;
  title: string;
  author: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  coverSrc: string;
  matchTerms: string[];
  titleColorClass: string;
  titleZoneClass: string;
}

const REFERENCE_TRENDING_BOOKS: TrendingCardSpec[] = [
  {
    position: 1,
    title: 'Tafsir Ibn Kathir',
    author: 'Ibn Kathir',
    price: 799,
    originalPrice: 1099,
    discountPercent: 27,
    coverSrc: '/images/hero/tafsir-cover.jpg',
    matchTerms: ['tafsir ibn kathir', 'ibn kathir'],
    titleColorClass: 'text-[#F6E6B7]',
    titleZoneClass: 'bottom-[15%] inset-x-[20%] h-[17%]',
  },
  {
    position: 2,
    title: 'Sahih al-Bukhari',
    author: 'Imam al-Bukhari',
    price: 749,
    originalPrice: 999,
    discountPercent: 25,
    coverSrc: '/images/hero/bukhari-cover.jpg',
    matchTerms: ['sahih al bukhari', 'bukhari'],
    titleColorClass: 'text-[#123A2C]',
    titleZoneClass: 'bottom-[17%] inset-x-[17%] h-[22%]',
  },
  {
    position: 3,
    title: 'Stories of the Prophets',
    author: 'Ibn Ishaq',
    price: 699,
    originalPrice: 949,
    discountPercent: 26,
    coverSrc: '/images/hero/seerah-cover.jpg',
    matchTerms: ['stories of the prophets', 'prophet'],
    titleColorClass: 'text-[#F6E4AC]',
    titleZoneClass: 'bottom-[14%] inset-x-[16%] h-[24%]',
  },
  {
    position: 4,
    title: 'The History of Islam',
    author: 'Akram Khan',
    price: 649,
    originalPrice: 899,
    discountPercent: 28,
    coverSrc: '/images/hero/history-cover.jpg',
    matchTerms: ['history of islam'],
    titleColorClass: 'text-[#143729]',
    titleZoneClass: 'bottom-[14%] inset-x-[18%] h-[22%]',
  },
  {
    position: 5,
    title: 'Riyad as-Salihin',
    author: 'Imam an-Nawawi',
    price: 699,
    originalPrice: 929,
    discountPercent: 25,
    coverSrc: '/images/hero/riyad-cover.jpg',
    matchTerms: ['riyad as salihin', 'riyad'],
    titleColorClass: 'text-[#F6E6B7]',
    titleZoneClass: 'bottom-[16%] inset-x-[18%] h-[24%]',
  },
];

const FEATURE_BENEFITS = [
  {
    title: 'All India Delivery',
    subtitle: 'Across 200+ Pin Codes',
    Icon: Truck,
  },
  {
    title: 'Authentic Books',
    subtitle: 'Genuine & Original',
    Icon: ShieldCheck,
  },
  {
    title: 'Secure Packaging',
    subtitle: 'Books Delivered Safely',
    Icon: Package,
  },
  {
    title: 'Trusted & Reliable',
    subtitle: 'Loved by Readers',
    Icon: Headphones,
  },
] as const;

const CATEGORY_TILES: Array<{
  label: string;
  searchTerm: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
    { label: 'Quran & Tafsir', searchTerm: 'Quran', Icon: BookOpen },
    { label: 'Hadith', searchTerm: 'Hadith', Icon: Layers },
    {
      label: 'Seerah',
      searchTerm: 'Seerah',
      Icon: ({ className }) => (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 3v2" />
          <path d="M6 12c0-3.2 2.6-5.5 6-7 3.4 1.5 6 3.8 6 7" />
          <path d="M4 12h16v8H4z" />
          <path d="M10 20v-4a2 2 0 0 1 4 0v4" />
        </svg>
      ),
    },
    {
      label: 'Islamic History',
      searchTerm: 'History',
      Icon: ({ className }) => (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M12 2l2 4h-4l2-4z" />
          <path d="M9 6h6v4H9z" />
          <path d="M7 10h10v10H7z" />
          <path d="M5 20h14" />
          <path d="M10.5 20v-3.5a1.5 1.5 0 0 1 3 0V20" />
        </svg>
      ),
    },
    { label: 'Spirituality', searchTerm: 'Spirituality', Icon: Leaf },
    { label: 'Fiqh & Law', searchTerm: 'Fiqh', Icon: Scale },
    { label: 'Family & Society', searchTerm: 'Family', Icon: Users },
    { label: 'View All', searchTerm: '', Icon: LayoutGrid },
  ];

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const REVIEW_COOLDOWN_KEY = 'ilm_last_review_submit_v1';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const HomePage: React.FC<HomePageProps> = ({
  books,
  categories,
  reviews,
  customerReviews = [],
  heroTrendingSlots = [],
  heroTrendingLoading = false,
  openReviewFormSignal = 0,
  wishlistIds,
  error = null,
  onRetry,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  onSubmitCustomerReview,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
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

  useEffect(() => {
    if (openReviewFormSignal > 0) {
      setShowReviewForm(true);
      setRevSuccess(false);
      window.setTimeout(() => {
        reviewsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, [openReviewFormSignal]);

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
  const storeCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  const trendingCards = useMemo(() => {
    return REFERENCE_TRENDING_BOOKS.map((spec) => {
      const slotBook = heroTrendingSlots.find((s) => s.position === spec.position)?.book;
      const dbMatch =
        slotBook ||
        books.find((b) => {
          const norm = normalizeText(b.title);
          return spec.matchTerms.some((t) => norm.includes(t));
        }) ||
        null;

      const effectiveTitle = slotBook ? slotBook.title : spec.title;
      const effectiveAuthor = slotBook ? slotBook.author : spec.author;
      const effectivePrice =
        slotBook && slotBook.price > 0 ? slotBook.price : spec.price;
      const effectiveOriginal =
        slotBook && slotBook.originalPrice > effectivePrice
          ? slotBook.originalPrice
          : spec.originalPrice;
      const discount =
        effectiveOriginal > effectivePrice
          ? Math.round(((effectiveOriginal - effectivePrice) / effectiveOriginal) * 100)
          : spec.discountPercent;

      const hasCustomPhoto = Boolean(slotBook?.imageUrl);
      const coverSrc = hasCustomPhoto ? slotBook!.imageUrl! : spec.coverSrc;

      const fallbackBook: Book = dbMatch ?? {
        id: `showcase-${spec.position}`,
        title: effectiveTitle,
        author: effectiveAuthor,
        publisher: 'Ilm Book Store',
        language: 'English',
        category: 'Islamic Books',
        price: effectivePrice,
        originalPrice: effectiveOriginal,
        stock: 10,
        isbn: '',
        description: '',
        imageUrl: coverSrc,
        isActive: true,
        updatedAt: '',
      };

      return {
        spec,
        dbBook: dbMatch,
        cartBook: fallbackBook,
        title: effectiveTitle,
        author: effectiveAuthor,
        price: effectivePrice,
        originalPrice: effectiveOriginal,
        discount,
        coverSrc,
        hasCustomPhoto,
      };
    });
  }, [books, heroTrendingSlots]);

  const handleCategoryClick = (label: string, searchTerm: string) => {
    if (!searchTerm) {
      onNavigate('catalog', {
        filters: { language: 'All', category: 'All', categoryId: 'All', search: '' },
      });
      return;
    }

    const matchedCat = storeCategories.find((c) => {
      const n = normalizeText(c.name);
      return (
        n.includes(normalizeText(searchTerm)) ||
        (label === 'Seerah' && n.includes('prophet'))
      );
    });

    if (matchedCat) {
      onNavigate('catalog', {
        filters: {
          language: 'All',
          category: matchedCat.name,
          categoryId: matchedCat.dbId || 'All',
          categoryTopic: label === 'Seerah' ? 'Seerah' : undefined,
        },
      });
      return;
    }

    onNavigate('catalog', {
      filters: {
        language: 'All',
        category: 'All',
        categoryId: 'All',
        search: searchTerm,
        categoryTopic: label,
      },
    });
  };

  return (
    <main className="bg-white overflow-x-clip">
      {/* 1. HERO SECTION */}
      <HeroBanner
        heroTrendingSlots={heroTrendingSlots}
        heroTrendingLoading={heroTrendingLoading}
        onNavigate={onNavigate}
      />

      {/* 2. FEATURE BENEFITS STRIP */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6 py-4 sm:py-5">
          <div className="grid grid-cols-2 gap-4 lg:flex lg:items-center lg:justify-between lg:gap-6">
            {FEATURE_BENEFITS.map(({ title, subtitle, Icon }) => (
              <div key={title} className="flex items-center gap-3">
                <Icon
                  className="h-6 w-6 text-[#064E3B] shrink-0 stroke-[1.55]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#111827] leading-tight">
                    {title}
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] leading-tight mt-0.5">
                    {subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <section className="mx-auto max-w-[1220px] px-4 sm:px-6 pt-5">
          <div className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#991B1B]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="h-8 px-3.5 bg-[#064E3B] text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3. TRENDING BOOKS (5 Compact Cards in 1 Horizontal Row on Desktop) */}
      <section className="bg-white pt-8 pb-6">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#111827] leading-tight">
                Trending Books
              </h2>
              <p className="text-[12.5px] sm:text-[13px] text-[#6B7280] mt-0.5">
                Most loved and highly rated Islamic books by our readers.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters: { language: 'All', category: 'All', categoryId: 'All' },
                })
              }
              className="text-[12.5px] font-semibold text-[#111827] hover:text-[#064E3B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 pb-1 lg:grid lg:grid-cols-5 lg:gap-4 lg:overflow-visible">
            {trendingCards.map((card) => {
              const isWishlisted = card.dbBook
                ? wishlistIds.includes(card.dbBook.id)
                : false;

              return (
                <article
                  key={card.spec.position}
                  className="w-[178px] sm:w-[200px] lg:w-auto shrink-0 snap-start bg-white border border-[#E5E7EB] rounded-[10px] p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between hover:shadow-sm transition-shadow"
                >
                  <div>
                    {/* Compact Cover Box */}
                    <div
                      onClick={() =>
                        card.dbBook
                          ? onNavigate('book', { bookId: card.dbBook.id })
                          : onNavigate('catalog', { filters: { search: card.title } })
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (card.dbBook) {
                            onNavigate('book', { bookId: card.dbBook.id });
                          } else {
                            onNavigate('catalog', { filters: { search: card.title } });
                          }
                        }
                      }}
                      className="relative bg-[#F8F8F5] rounded-[6px] h-[168px] sm:h-[176px] flex items-center justify-center p-2.5 mb-2.5 cursor-pointer"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (card.dbBook) {
                            onToggleWishlist(card.dbBook.id);
                          } else {
                            onNavigate('catalog', { filters: { search: card.title } });
                          }
                        }}
                        aria-label={
                          isWishlisted
                            ? `Remove ${card.title} from wishlist`
                            : `Save ${card.title} to wishlist`
                        }
                        className="absolute top-2 right-2 z-20 p-1 text-[#4B5563] hover:text-[#064E3B] cursor-pointer"
                      >
                        <Heart
                          className={`h-4 w-4 ${isWishlisted ? 'fill-[#064E3B] text-[#064E3B]' : ''
                            }`}
                        />
                      </button>

                      {/* Framed Upright Book Cover with Subtle Spine & Page Edge */}
                      <div className="relative h-full aspect-[2/3] flex items-stretch shadow-[4px_6px_12px_rgba(0,0,0,0.18)]">
                        <div className="relative flex-1 rounded-l-[2px] overflow-hidden">
                          <img
                            src={card.coverSrc}
                            alt={card.title}
                            className="h-full w-full object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent"
                          />
                          {!card.hasCustomPhoto && (
                            <div
                              className={`absolute z-10 flex items-center justify-center text-center px-1 ${card.spec.titleZoneClass}`}
                            >
                              <span
                                className={`text-[9px] font-bold leading-tight ${card.spec.titleColorClass}`}
                              >
                                {card.title}
                              </span>
                            </div>
                          )}
                        </div>
                        <div
                          aria-hidden="true"
                          className="w-[3px] my-[2px] rounded-r-[1px] bg-[#ECE4D0] border-y border-r border-[#D6CBB1]"
                        />
                      </div>
                    </div>

                    {/* Title & Author */}
                    <button
                      type="button"
                      onClick={() =>
                        card.dbBook
                          ? onNavigate('book', { bookId: card.dbBook.id })
                          : onNavigate('catalog', { filters: { search: card.title } })
                      }
                      className="text-left w-full cursor-pointer"
                    >
                      <h3 className="text-[13px] font-bold text-[#111827] leading-snug line-clamp-1 hover:text-[#064E3B]">
                        {card.title}
                      </h3>
                    </button>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5 line-clamp-1">
                      {card.author}
                    </p>
                  </div>

                  <div>
                    {/* Price Row */}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap tabular-nums">
                      <span className="text-[14.5px] font-bold text-[#111827]">
                        ₹{card.price.toLocaleString('en-IN')}
                      </span>
                      {card.originalPrice > card.price && (
                        <span className="text-[11.5px] text-[#9CA3AF] line-through">
                          ₹{card.originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                      {card.discount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold leading-none">
                          {card.discount}% OFF
                        </span>
                      )}
                    </div>

                    {/* Add to Cart Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (card.dbBook) {
                          onAddToCart(card.dbBook, 1);
                        } else {
                          onNavigate('catalog', { filters: { search: card.title } });
                        }
                      }}
                      className="mt-2.5 w-full h-[34px] rounded-[6px] bg-[#EAF4EE] hover:bg-[#D7EBE0] border border-[#D4E6DC] text-[#064E3B] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                      <span>Add to Cart</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SHOP BY CATEGORY (8 Horizontal Tiles) */}
      <section id="shop-by-category" className="bg-white pt-4 pb-7">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#111827] leading-tight">
                Shop by Category
              </h2>
              <p className="text-[12.5px] sm:text-[13px] text-[#6B7280] mt-0.5">
                Discover books on various topics in Islam.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters: { language: 'All', category: 'All', categoryId: 'All' },
                })
              }
              className="text-[12.5px] font-semibold text-[#111827] hover:text-[#064E3B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-3 pb-1 lg:grid lg:grid-cols-8 lg:gap-3 lg:overflow-visible">
            {CATEGORY_TILES.map(({ label, searchTerm, Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleCategoryClick(label, searchTerm)}
                className="w-[116px] lg:w-auto h-[92px] sm:h-[96px] shrink-0 bg-white border border-[#E5E7EB] hover:border-[#064E3B] rounded-[10px] px-2 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
              >
                <Icon
                  className="h-6 w-6 text-[#064E3B] stroke-[1.6]"
                  aria-hidden="true"
                />
                <span className="text-[11.5px] font-medium text-[#1F2937] leading-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NEW ARRIVALS BANNER */}
      <section className="bg-white pt-2 pb-10">
        <div className="mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="relative rounded-[12px] overflow-hidden bg-[#064E3B] min-h-[175px] sm:min-h-[188px] flex items-center">
            {/* Desktop Seamless Right Book Stack Photo (Preserves Full Stacked Books) */}
            <div className="hidden sm:block pointer-events-none select-none absolute inset-y-0 right-0 w-[56%] lg:w-[46%] overflow-hidden">
              <img
                src="/images/hero/new-arrivals-banner.jpg"
                alt="Stacked dark emerald and gold Islamic hardcover books"
                className="h-full w-full object-cover object-bottom"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, #064E3B 0%, rgba(6, 78, 59, 0.84) 18%, rgba(6, 78, 59, 0) 42%)',
                }}
              />
            </div>

            <div className="relative z-10 p-6 sm:px-10 sm:py-8 max-w-[460px]">
              <h2 className="text-[24px] sm:text-[28px] font-bold text-white leading-tight">
                New Arrivals
              </h2>
              <p className="mt-1.5 text-[13px] text-[#E5E7EB] leading-relaxed">
                Explore the latest additions to our Islamic book collection.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('catalog', { filters: { newArrivalsOnly: true } })}
                className="mt-4 h-9 px-4.5 rounded-[6px] bg-white hover:bg-[#F3F4F6] text-[#111827] text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Shop New Arrivals</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CUSTOMER REVIEWS ("Words From Our Readers") — Restored Original Implementation */}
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
                          className={`h-4 w-4 ${starVal <= revRating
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
                    className={`flex flex-col justify-between p-6 bg-white rounded-md border ${rev.isFeatured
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

      {/* 7. FAQ — Restored Original Implementation */}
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
    </main>
  );
};
