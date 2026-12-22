import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { STORE_FAQS, STORE_IMAGES } from '../data/catalog';
import { resolveStoreCategories } from '../services/supabaseCatalogService';
import type {
  AppPage,
  Book,
  CatalogFilters,
  Category,
  Review,
  StoreConfig,
} from '../types';
import { BookCard } from '../components/BookCard';

interface HomePageProps {
  books: Book[];
  categories: Category[];
  reviews: Review[];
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
}

export const HomePage: React.FC<HomePageProps> = ({
  books,
  categories,
  reviews,
  storeConfig,
  wishlistIds,
  loading = false,
  error = null,
  onRetry,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  onSubscribeNewsletter,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [failedCategoryImages, setFailedCategoryImages] = useState<Record<string, boolean>>({});
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);

  const featuredCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  const quranCategory = useMemo(
    () => featuredCategories.find((c) => c.slug === 'quran-tafseer'),
    [featuredCategories],
  );

  const quranBooks = useMemo(
    () =>
      books
        .filter(
          (b) =>
            b.isFeatured ||
            b.isFeaturedQuran ||
            (quranCategory?.dbId && b.categoryId === quranCategory.dbId) ||
            b.category.toLowerCase().includes('quran'),
        )
        .slice(0, 3),
    [books, quranCategory],
  );

  const newArrivals = useMemo(() => {
    const flagged = books
      .filter((b) => b.isNewArrival)
      .sort(
        (a, b) =>
          (a.newArrivalOrder ?? 9999) - (b.newArrivalOrder ?? 9999) ||
          (b.createdAt || '').localeCompare(a.createdAt || ''),
      );
    return (flagged.length > 0 ? flagged : books).slice(0, 4);
  }, [books]);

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
    <main>
      {/* 1. HERO SECTION */}
      <section className="border-b border-[#E4DFD5] bg-[#FAF9F6]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#144536] mb-3">
                Ilm Book Store · Islamic Books for a Better Life
              </p>
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[52px] font-bold text-[#1C2420] leading-[1.15] text-balance">
                Find Your Next Meaningful Read.
              </h1>
              <p className="mt-5 text-base sm:text-[17px] text-[#45504A] leading-relaxed max-w-xl">
                Explore Islamic books for every reader, from Quran and Hadith to Seerah,
                spirituality, children&apos;s learning and personal development.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', {
                      filters: { language: 'All', category: 'All', categoryId: 'All' },
                    })
                  }
                  className="h-12 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore All Books</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#explore-book-categories"
                  className="h-12 px-6 bg-white border border-[#CFC8BA] text-[#1C2420] text-sm font-semibold rounded-sm hover:border-[#144536] hover:text-[#144536] transition-colors inline-flex items-center whitespace-nowrap"
                >
                  Browse Collections
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E4DFD5] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525E57]">
                <span>English, Urdu &amp; Arabic Editions</span>
                <span aria-hidden="true">·</span>
                <span>
                  {books.length > 0
                    ? `${books.length} Curated ${books.length === 1 ? 'Title' : 'Titles'} Available`
                    : 'Authentic Publisher Editions'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Delivery Across India</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[380px] overflow-hidden rounded-md border border-[#E4DFD5] bg-[#EAE5DA]">
                <img
                  src={STORE_IMAGES.heroLibrary}
                  alt="Curated Islamic hardcover books and Quran editions on a sunlit wooden reading table"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STORE TRUST INFORMATION */}
      <section className="bg-white border-b border-[#E4DFD5]">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <BookOpen className="h-5 w-5 text-[#144536] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">Trusted Publishers</p>
                <p className="text-xs text-[#525E57]">
                  Kube, Turath, White Thread &amp; Manshurat
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#144536] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">Secure Payments</p>
                <p className="text-xs text-[#525E57]">
                  {storeConfig.codEnabled
                    ? 'UPI, Cards & Cash on Delivery'
                    : 'UPI & Card Checkout'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 text-[#144536] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">Delivery Across India</p>
                <p className="text-xs text-[#525E57]">
                  Free shipping above ₹{storeConfig.freeShippingThreshold.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#144536] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">Original Editions</p>
                <p className="text-xs text-[#525E57]">
                  Authentic publisher prints, carefully packed
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6">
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
              <p className="mt-1.5 text-sm sm:text-base text-[#525E57]">
                Select a category to browse titles curated for every reader.
              </p>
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
              <span>Browse Full Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCategories.map((cat) => {
              const displayImage = failedCategoryImages[cat.id]
                ? STORE_IMAGES.englishBooks
                : cat.imageUrl;

              return (
                <article
                  key={cat.id}
                  className="group flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(20,69,54,0.18)]"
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
                    className="aspect-[4/3] w-full overflow-hidden bg-[#EAE5DA] text-left cursor-pointer"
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
                        <p className="mt-1.5 text-sm text-[#525E57] line-clamp-2">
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

      {/* 4. QURAN & TAFSIR COLLECTION ("Closer to the Quran") */}
      <section className="bg-white border-b border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div
            className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
              !loading && quranBooks.length > 0 ? 'mb-10' : ''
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

      {/* 5. NEW ARRIVALS (Visible when enabled in Admin Settings & genuine products exist) */}
      {storeConfig.showNewArrivals !== false && !loading && newArrivals.length > 0 && (
        <section className="bg-[#FAF9F6] border-b border-[#E4DFD5] py-14 lg:py-16">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  New Arrivals
                </h2>
                <p className="mt-1 text-sm text-[#525E57]">
                  Recently added editions ready to ship across India.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('catalog', { filters: { newArrivalsOnly: true } })}
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>See All New Arrivals</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {newArrivals.map((book) => (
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

      {/* 6. CUSTOMER REVIEWS (Only when genuine reviews exist) */}
      {reviews.length > 0 && (
        <section className="bg-[#F2EFE9] border-b border-[#E4DFD5] py-14 lg:py-16">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-8">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                Words from Readers Across India
              </h2>
              <p className="mt-1.5 text-sm text-[#525E57]">
                Feedback from verified readers on print quality and delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 6).map((rev) => {
                const reviewedBook = books.find((b) => b.id === rev.bookId);
                return (
                  <div
                    key={rev.id}
                    className="flex flex-col justify-between p-6 bg-white border border-[#E4DFD5] rounded-md"
                  >
                    <div>
                      <div className="flex items-center gap-0.5 text-[#B68D40] mb-3">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-4 w-4 fill-[#B68D40]" />
                        ))}
                      </div>
                      <h3 className="font-heading text-base font-bold text-[#1C2420]">
                        {rev.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#45504A] leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#F0ECE3] text-xs text-[#525E57]">
                      <p className="font-semibold text-[#1C2420]">
                        {rev.authorName}
                        {rev.city ? ` · ${rev.city}` : ''}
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
          </div>
        </section>
      )}

      {/* 7. FAQ */}
      <section className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="text-center mb-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
            Frequently Asked Questions
          </h2>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Shipping across India, authentic editions, and book sourcing.
          </p>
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
                    className={`h-4 w-4 text-[#525E57] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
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
                Receive New Arrivals &amp; Reading Lists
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
