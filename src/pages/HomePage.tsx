import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  Play,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  AUTHORS_DIRECTORY,
  PUBLISHERS_DIRECTORY,
  READING_GUIDES,
  STORE_FAQS,
  STORE_IMAGES,
} from '../data/catalog';
import type {
  AppPage,
  Book,
  CatalogFilters,
  Category,
  Review,
  StoreConfig,
} from '../types';
import { BookCard } from '../components/BookCard';
import { BookCoverArt } from '../components/BookCoverArt';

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
  onSubmitSourcing: (payload: {
    requesterName: string;
    phone: string;
    bookTitle: string;
    authorOrPublisher: string;
    language: string;
    notes: string;
  }) => Promise<void>;
  onSubscribeNewsletter: (email: string) => Promise<void>;
}

const BookGridSkeleton: React.FC<{ count?: number; colsClass?: string }> = ({
  count = 4,
  colsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
}) => (
  <div className={`grid ${colsClass} gap-6`} aria-busy="true">
    {Array.from({ length: count }).map((_, idx) => (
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
);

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
  onSubmitSourcing,
  onSubscribeNewsletter,
}) => {
  const [activeTabId, setActiveTabId] = useState<string>('All');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [previewBook, setPreviewBook] = useState<Book | null>(null);

  // Sourcing form state
  const [sourcingName, setSourcingName] = useState('');
  const [sourcingPhone, setSourcingPhone] = useState('');
  const [sourcingTitle, setSourcingTitle] = useState('');
  const [sourcingAuthor, setSourcingAuthor] = useState('');
  const [sourcingLang, setSourcingLang] = useState('English');
  const [sourcingNotes, setSourcingNotes] = useState('');
  const [sourcingBusy, setSourcingBusy] = useState(false);
  const [sourcingDone, setSourcingDone] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);

  const urduCount = useMemo(
    () => books.filter((b) => b.language.toLowerCase() === 'urdu').length,
    [books],
  );
  const kidsCategory = useMemo(
    () =>
      categories.find(
        (c) =>
          c.name.toLowerCase().includes('child') ||
          c.name.toLowerCase().includes('kid') ||
          c.slug.toLowerCase().includes('child') ||
          c.slug.toLowerCase().includes('kid'),
      ),
    [categories],
  );
  const quranCategory = useMemo(
    () =>
      categories.find(
        (c) =>
          c.name.toLowerCase().includes('quran') || c.slug.toLowerCase().includes('quran'),
      ),
    [categories],
  );
  const kidsCount = useMemo(
    () =>
      books.filter(
        (b) =>
          (kidsCategory && b.categoryId === kidsCategory.id) ||
          b.category.toLowerCase().includes('child') ||
          b.category.toLowerCase().includes('kid'),
      ).length,
    [books, kidsCategory],
  );
  const englishCount = useMemo(
    () =>
      books.filter(
        (b) =>
          b.language.toLowerCase() === 'english' ||
          b.language.toLowerCase() === 'bilingual',
      ).length,
    [books],
  );

  const favouriteTabs = useMemo(
    () => [
      { id: 'All', label: 'All Books' },
      ...categories.slice(0, 4).map((cat) => ({ id: cat.id, label: cat.name })),
    ],
    [categories],
  );

  const activeTabObj = useMemo(
    () => favouriteTabs.find((t) => t.id === activeTabId) || favouriteTabs[0],
    [activeTabId, favouriteTabs],
  );

  const favouriteBooks = useMemo(() => {
    if (activeTabObj.id === 'All') {
      const bestsellers = books.filter((b) => b.isBestseller);
      return (bestsellers.length > 0 ? bestsellers : books).slice(0, 4);
    }
    return books
      .filter(
        (b) => b.categoryId === activeTabObj.id || b.category === activeTabObj.label,
      )
      .slice(0, 4);
  }, [activeTabObj, books]);

  const quranBooks = useMemo(
    () =>
      books
        .filter(
          (b) =>
            b.isFeaturedQuran ||
            (quranCategory && b.categoryId === quranCategory.id) ||
            b.category.toLowerCase().includes('quran'),
        )
        .slice(0, 3),
    [books, quranCategory],
  );

  const kidsBooks = useMemo(
    () =>
      books
        .filter(
          (b) =>
            (kidsCategory && b.categoryId === kidsCategory.id) ||
            b.category.toLowerCase().includes('child') ||
            b.category.toLowerCase().includes('kid'),
        )
        .slice(0, 4),
    [books, kidsCategory],
  );

  const urduBooks = useMemo(
    () => books.filter((b) => b.language.toLowerCase() === 'urdu').slice(0, 4),
    [books],
  );

  const newArrivals = useMemo(() => {
    const flagged = books.filter((b) => b.isNewArrival);
    return (flagged.length > 0 ? flagged : books).slice(0, 4);
  }, [books]);

  const watchAndShopBooks = useMemo(
    () => books.filter((b) => b.videoPreviewSummary).slice(0, 4),
    [books],
  );

  const categoryDirectory = useMemo(() => {
    const countsById = new Map<string, number>();
    const countsByName = new Map<string, number>();
    for (const b of books) {
      if (b.categoryId) {
        countsById.set(b.categoryId, (countsById.get(b.categoryId) || 0) + 1);
      }
      countsByName.set(b.category, (countsByName.get(b.category) || 0) + 1);
    }

    const list = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      count: countsById.get(cat.id) ?? countsByName.get(cat.name) ?? 0,
    }));

    for (const [name, count] of countsByName.entries()) {
      if (!list.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
        list.push({ id: name, name, count });
      }
    }

    return list;
  }, [books, categories]);

  const handleSourcingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourcingName.trim() || !sourcingPhone.trim() || !sourcingTitle.trim()) return;
    setSourcingBusy(true);
    try {
      await onSubmitSourcing({
        requesterName: sourcingName.trim(),
        phone: sourcingPhone.trim(),
        bookTitle: sourcingTitle.trim(),
        authorOrPublisher: sourcingAuthor.trim(),
        language: sourcingLang,
        notes: sourcingNotes.trim(),
      });
      setSourcingDone(true);
      setSourcingTitle('');
      setSourcingAuthor('');
      setSourcingNotes('');
    } finally {
      setSourcingBusy(false);
    }
  };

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
                    onNavigate('catalog', { filters: { language: 'All', category: 'All' } })
                  }
                  className="h-12 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore All Books</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#bookshop-for-every-reader"
                  className="h-12 px-6 bg-white border border-[#CFC8BA] text-[#1C2420] text-sm font-semibold rounded-sm hover:border-[#144536] hover:text-[#144536] transition-colors inline-flex items-center whitespace-nowrap"
                >
                  Browse Collections
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E4DFD5] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525E57]">
                <span>English, Urdu &amp; Arabic Editions</span>
                <span aria-hidden="true">·</span>
                <span>
                  {loading
                    ? 'Loading Live Catalog...'
                    : `${books.length} Curated ${books.length === 1 ? 'Title' : 'Titles'} Available`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{PUBLISHERS_DIRECTORY.length} Partner Publishers</span>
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
                  Kube, Turath, White Thread, Manshurat &amp; more
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#144536] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">Secure Payment Options</p>
                <p className="text-xs text-[#525E57]">
                  {storeConfig.codEnabled
                    ? 'UPI, Cards & Cash on Delivery'
                    : 'Verified UPI & Card Checkout'}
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
                <p className="text-sm font-semibold text-[#1C2420]">Authentic Book Editions</p>
                <p className="text-xs text-[#525E57]">
                  100% original publisher prints, carefully packed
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

      {/* 3. A BOOKSHOP FOR EVERY READER */}
      <section
        id="bookshop-for-every-reader"
        className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              A Bookshop for Every Reader
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#525E57]">
              Explore curated collections tailored to your language, household, and stage of learning.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog', { filters: { language: 'All', category: 'All' } })}
            className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Panel 1: Urdu Books */}
          <div className="group flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden">
            <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DA]">
              <img
                src={STORE_IMAGES.urduBooks}
                alt="Urdu Islamic cloth-bound volumes arranged on a wooden table"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1 justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#525E57]">
                  <span className="font-urdu text-sm text-[#144536]" dir="rtl" lang="ur">
                    اردو کتب
                  </span>
                  <span className="tabular-nums">{urduCount} books available</span>
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold text-[#1C2420]">
                  Urdu Books
                </h3>
                <p className="mt-1.5 text-sm text-[#525E57]">
                  Faith, ideas and stories in your language.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', { filters: { language: 'Urdu', category: 'All' } })
                }
                className="mt-5 w-full h-10 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Shop Urdu Books</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Panel 2: Children's Books */}
          <div className="group flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden">
            <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DA]">
              <img
                src={STORE_IMAGES.kidsBooks}
                alt="Illustrated Islamic children's storybooks and activity workbooks"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1 justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#525E57]">
                  <span>Ages 4–12 · Story &amp; Activity</span>
                  <span className="tabular-nums">{kidsCount} books available</span>
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold text-[#1C2420]">
                  Children&apos;s Books
                </h3>
                <p className="mt-1.5 text-sm text-[#525E57]">
                  Stories, activities and Islamic learning for young readers.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      language: 'All',
                      category: kidsCategory?.name || "Children's Books",
                      categoryId: kidsCategory?.id || 'All',
                    },
                  })
                }
                className="mt-5 w-full h-10 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Explore Kids&apos; Books</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Panel 3: English Books */}
          <div className="group flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden">
            <div className="aspect-[4/3] overflow-hidden bg-[#EAE5DA]">
              <img
                src={STORE_IMAGES.englishBooks}
                alt="English Islamic literature books stacked neatly on stone surface"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1 justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#525E57]">
                  <span>Classical &amp; Contemporary</span>
                  <span className="tabular-nums">{englishCount} books available</span>
                </div>
                <h3 className="mt-2 font-heading text-xl font-bold text-[#1C2420]">
                  English Books
                </h3>
                <p className="mt-1.5 text-sm text-[#525E57]">
                  Discover trusted Islamic literature and timeless knowledge.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', { filters: { language: 'English', category: 'All' } })
                }
                className="mt-5 w-full h-10 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Shop English Books</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. READER FAVOURITES */}
      <section className="bg-white border-y border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                Reader Favourites
              </h2>
              <p className="mt-1.5 text-sm text-[#525E57]">
                Most-loved editions chosen by students, families, and lifelong readers across India.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters:
                    activeTabObj.id === 'All'
                      ? { language: 'All', category: 'All', categoryId: 'All' }
                      : { category: activeTabObj.label, categoryId: activeTabObj.id },
                })
              }
              className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>View All {activeTabObj.label}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Reader favourites categories"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2EFE9] rounded-md mb-8 w-fit"
          >
            {favouriteTabs.map((tab) => {
              const active = activeTabObj.id === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#144536] text-white shadow-xs'
                      : 'text-[#37413C] hover:text-[#144536] hover:bg-white/70'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {loading ? (
            <BookGridSkeleton count={4} />
          ) : favouriteBooks.length === 0 ? (
            <div className="bg-[#FAF9F6] border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
              {books.length === 0
                ? 'No active books are published in the catalog yet.'
                : `No active books are currently listed under ${activeTabObj.label}.`}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {favouriteBooks.map((book) => (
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

      {/* 5. QURAN & TAFSIR COLLECTION ("Closer to the Quran") */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
          <div className="lg:col-span-6">
            <p className="font-arabic text-xl text-[#144536] mb-2" dir="rtl" lang="ar">
              وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ
            </p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#1C2420] text-balance">
              Closer to the Quran.
            </h2>
            <p className="mt-3 text-base text-[#525E57] leading-relaxed max-w-xl">
              Explore its meanings, reflect on its wisdom and bring its guidance into everyday life.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      category: quranCategory?.name || 'Quran & Tafsir',
                      categoryId: quranCategory?.id || 'All',
                    },
                  })
                }
                className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Shop Quran &amp; Tafsir</span>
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

        {loading ? (
          <BookGridSkeleton count={3} colsClass="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />
        ) : quranBooks.length === 0 ? (
          <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
            Quran &amp; Tafsir editions will appear here once published in the catalog.
          </div>
        ) : (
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
      </section>

      {/* 6. CHILDREN'S COLLECTION & URDU BOOKS */}
      <section className="bg-[#F2EFE9] border-y border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Children's Books */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  Growing Up With Good Stories
                </h2>
                <p className="mt-1 text-sm text-[#525E57]">
                  Prophets&apos; stories, Ramadan journals, and structured curriculum packs for young Muslims.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      category: kidsCategory?.name || "Children's Books",
                      categoryId: kidsCategory?.id || 'All',
                    },
                  })
                }
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Explore Kids&apos; Books</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {loading ? (
              <BookGridSkeleton count={4} />
            ) : kidsBooks.length === 0 ? (
              <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
                Children&apos;s books will appear here once published in the catalog.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {kidsBooks.map((book) => (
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

          {/* Urdu Books */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                    Urdu Islamic Library
                  </h2>
                  <span className="font-urdu text-xl text-[#144536]" dir="rtl" lang="ur">
                    مستند اردو اسلامی کتب
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#525E57]">
                  Classical Seerah, Urdu Tafsir sets, and devotional classics from Manshurat, MMI &amp; Huda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('catalog', { filters: { language: 'Urdu' } })}
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Shop All Urdu Books</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {loading ? (
              <BookGridSkeleton count={4} />
            ) : urduBooks.length === 0 ? (
              <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
                Urdu Islamic editions will appear here once published in the catalog.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {urduBooks.map((book) => (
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
      </section>

      {/* 7. NEW ARRIVALS */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              New Arrivals
            </h2>
            <p className="mt-1 text-sm text-[#525E57]">
              Freshly stocked editions and new translations ready to ship across India.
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

        {loading ? (
          <BookGridSkeleton count={4} />
        ) : newArrivals.length === 0 ? (
          <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
            New arrivals will appear here once books are published in the catalog.
          </div>
        ) : (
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
        )}
      </section>

      {/* 8. FULL CATEGORY DIRECTORY & READING DISCOVERY */}
      <section className="bg-white border-y border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              Explore by Subject
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#525E57]">
              Browse our complete subject directory to find works suited to study, devotion, or gifting.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 animate-pulse">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-md space-y-2"
                >
                  <div className="h-4 w-28 bg-[#EAE5DA] rounded-sm" />
                  <div className="h-3 w-16 bg-[#EAE5DA] rounded-sm" />
                </div>
              ))}
            </div>
          ) : categoryDirectory.length === 0 ? (
            <div className="bg-[#FAF9F6] border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
              No active categories are published yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {categoryDirectory.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', {
                      filters: {
                        category: cat.name,
                        categoryId: cat.id,
                        language: 'All',
                      },
                    })
                  }
                  className="group text-left p-5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-md hover:border-[#144536] hover:bg-white transition-colors cursor-pointer"
                >
                  <p className="font-heading text-base font-semibold text-[#1C2420] group-hover:text-[#144536]">
                    {cat.name}
                  </p>
                  <p className="mt-1 text-xs text-[#525E57] tabular-nums">
                    {cat.count} {cat.count === 1 ? 'title' : 'titles'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. WATCH & SHOP (Interactive Book Look-Inside Previews) */}
      {watchAndShopBooks.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
              Watch &amp; Shop: Look Inside Featured Editions
            </h2>
            <p className="mt-1.5 text-sm text-[#525E57]">
              Preview paper quality, binding craftsmanship, and sample passages before you order.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {watchAndShopBooks.map((book) => (
              <div
                key={book.id}
                className="flex flex-col bg-white border border-[#E4DFD5] rounded-md overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setPreviewBook(book)}
                  className="relative bg-[#172821] px-8 py-7 flex flex-col items-center justify-center group cursor-pointer"
                >
                  <div className="w-32 transition-transform duration-200 group-hover:scale-[1.03]">
                    <BookCoverArt book={book} size="sm" />
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 text-[#144536] text-xs font-semibold rounded-sm">
                    <Play className="h-3.5 w-3.5 fill-[#144536]" />
                    <span>Preview Edition</span>
                  </span>
                </button>
                <div className="p-4 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="font-body text-sm font-semibold text-[#1C2420] line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#525E57] line-clamp-2">
                      {book.videoPreviewSummary}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#F0ECE3] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1C2420] tabular-nums">
                      ₹{book.price.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddToCart(book, 1)}
                      className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer"
                    >
                      + Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 10. AUTHOR DIRECTORY & PUBLISHER COLLECTIONS */}
      <section className="bg-[#F2EFE9] border-y border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Authors */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  Scholars &amp; Authors
                </h2>
                <p className="mt-1 text-sm text-[#525E57]">
                  Browse classical imams and respected contemporary authors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('authors')}
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Full Author Directory</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {AUTHORS_DIRECTORY.slice(0, 8).map((author) => (
                <button
                  key={author.name}
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', { filters: { author: author.name } })
                  }
                  className="text-left p-5 bg-white border border-[#E4DFD5] rounded-md hover:border-[#144536] transition-colors cursor-pointer"
                >
                  <p className="font-heading text-base font-bold text-[#1C2420]">
                    {author.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#144536] font-medium">{author.era}</p>
                  <p className="mt-2 text-xs text-[#525E57] line-clamp-2">{author.bio}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Publishers */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                  Trusted Publisher Collections
                </h2>
                <p className="mt-1 text-sm text-[#525E57]">
                  Authentic editions from leading international and Indian Islamic publishing houses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('publishers')}
                className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View All Publishers</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {PUBLISHERS_DIRECTORY.map((pub) => (
                <button
                  key={pub.name}
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', { filters: { publisher: pub.name } })
                  }
                  className="text-left p-4 bg-white border border-[#E4DFD5] rounded-md hover:border-[#144536] transition-colors cursor-pointer"
                >
                  <p className="text-[11px] font-medium text-[#525E57]">{pub.origin}</p>
                  <p className="mt-1 font-heading text-sm font-bold text-[#1C2420]">
                    {pub.name}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. CUSTOMER REVIEWS */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="max-w-2xl mb-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
            Words from Readers Across India
          </h2>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Verified feedback on print quality, packaging care, and timely pan-India delivery.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white border border-[#E4DFD5] rounded-md p-8 text-center text-sm text-[#525E57]">
            Verified reader reviews will appear here once customers share feedback on their orders.
          </div>
        ) : (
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
        )}
      </section>

      {/* 12. BLOG & READING GUIDES */}
      <section className="bg-white border-y border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
                Reading Guides &amp; Journal
              </h2>
              <p className="mt-1 text-sm text-[#525E57]">
                Curated guides on selecting Tafsir, nurturing young readers, and building a home library.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="text-sm font-semibold text-[#144536] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Read All Guides</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[240px] overflow-hidden rounded-md border border-[#E4DFD5] bg-[#EAE5DA]">
                <img
                  src={STORE_IMAGES.readingGuide}
                  alt="Sunlit home Islamic study library shelf and reading journal"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 gap-4">
              {READING_GUIDES.map((guide) => (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => onNavigate('journal', { articleId: guide.id })}
                  className="text-left p-5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-md hover:border-[#144536] hover:bg-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs text-[#525E57]">
                    <span>{guide.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{guide.publishedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{guide.readTime}</span>
                  </div>
                  <h3 className="mt-1.5 font-heading text-lg font-bold text-[#1C2420]">
                    {guide.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#525E57] line-clamp-2">{guide.excerpt}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 13. FAQ */}
      <section className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="text-center mb-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C2420]">
            Frequently Asked Questions
          </h2>
          <p className="mt-1.5 text-sm text-[#525E57]">
            Shipping across India, authentic editions, Cash on Delivery, and custom book sourcing.
          </p>
        </div>

        <div className="divide-y divide-[#E4DFD5] border border-[#E4DFD5] rounded-md bg-white">
          {STORE_FAQS.map((faq, idx) => {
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

      {/* 14. WHATSAPP BOOK SOURCING & NEWSLETTER */}
      <section className="bg-[#F2EFE9] border-t border-[#E4DFD5] py-14 lg:py-16">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* WhatsApp Book Sourcing */}
          <div className="lg:col-span-7 bg-white border border-[#E4DFD5] rounded-md p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="font-heading text-2xl font-bold text-[#1C2420]">
                  Looking for a Specific Islamic Book?
                </h2>
                <p className="mt-1.5 text-sm text-[#525E57]">
                  Send us the title, author, or publisher—our sourcing desk checks Indian and
                  international distributors and replies directly on WhatsApp.
                </p>
              </div>
              <MessageCircle className="h-6 w-6 text-[#144536] shrink-0 hidden sm:block" />
            </div>

            {sourcingDone && (
              <div className="mb-4 p-3.5 bg-[#EDF5F1] border border-[#C3DDD0] rounded-sm text-xs text-[#144536] font-medium">
                Your book sourcing request has been saved. You can also send it directly on
                WhatsApp below for faster lookup.
              </div>
            )}

            <form onSubmit={handleSourcingSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                type="text"
                required
                value={sourcingName}
                onChange={(e) => setSourcingName(e.target.value)}
                placeholder="Your Full Name"
                className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
              />
              <input
                type="tel"
                required
                value={sourcingPhone}
                onChange={(e) => setSourcingPhone(e.target.value)}
                placeholder="WhatsApp Mobile Number (+91...)"
                className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
              />
              <input
                type="text"
                required
                value={sourcingTitle}
                onChange={(e) => setSourcingTitle(e.target.value)}
                placeholder="Book Title (English, Urdu, or Arabic)"
                className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm sm:col-span-2 focus:outline-none focus:border-[#144536]"
              />
              <input
                type="text"
                value={sourcingAuthor}
                onChange={(e) => setSourcingAuthor(e.target.value)}
                placeholder="Author or Publisher (Optional)"
                className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
              />
              <select
                value={sourcingLang}
                onChange={(e) => setSourcingLang(e.target.value)}
                aria-label="Preferred language"
                className="h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
              >
                <option value="English">English Edition</option>
                <option value="Urdu">Urdu Edition</option>
                <option value="Arabic">Arabic Edition</option>
                <option value="Bilingual">Bilingual Edition</option>
              </select>
              <textarea
                rows={2}
                value={sourcingNotes}
                onChange={(e) => setSourcingNotes(e.target.value)}
                placeholder="Binding preference, edition notes, or delivery city..."
                className="p-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm sm:col-span-2 focus:outline-none focus:border-[#144536]"
              />
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={sourcingBusy}
                  className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:opacity-60 cursor-pointer"
                >
                  {sourcingBusy ? 'Submitting...' : 'Submit Sourcing Request'}
                </button>
                <a
                  href={`https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(
                    `Assalamu Alaikum Ilm Book Store, I am looking to source: ${sourcingTitle || 'an Islamic book'} (${sourcingLang}).`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-5 bg-white border border-[#144536] text-[#144536] text-sm font-semibold rounded-sm hover:bg-[#EDF5F1] inline-flex items-center gap-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            </form>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-5 bg-[#144536] text-white rounded-md p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#D9BC7A]">
                Monthly Reading Letter
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-white">
                Receive New Arrivals &amp; Curated Reading Lists
              </h2>
              <p className="mt-3 text-sm text-[#D6E3DD] leading-relaxed">
                Quiet updates when new translations, Urdu printings, Ramadan collections, and
                children&apos;s books arrive—never spam.
              </p>
            </div>

            <div className="mt-8">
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

      {/* Watch & Shop Look-Inside Preview Modal */}
      {previewBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview of ${previewBook.title}`}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewBook(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#E4DFD5] rounded-md overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5] bg-[#FAF9F6]">
              <div>
                <p className="text-xs font-medium text-[#144536]">Edition Look-Inside</p>
                <h3 className="font-heading text-lg font-bold text-[#1C2420]">
                  {previewBook.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBook(null)}
                aria-label="Close preview"
                className="p-2 text-[#525E57] hover:text-[#1C2420]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              <div className="sm:col-span-4 flex justify-center bg-[#F5F2EB] p-4 rounded-sm border border-[#E4DFD5]">
                <div className="w-36">
                  <BookCoverArt book={previewBook} size="md" />
                </div>
              </div>
              <div className="sm:col-span-8 space-y-3">
                <p className="text-xs text-[#525E57]">
                  {[
                    previewBook.author,
                    previewBook.publisher,
                    previewBook.binding,
                    previewBook.pages ? `${previewBook.pages} pages` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="text-sm text-[#1C2420] font-medium">
                  {previewBook.videoPreviewSummary}
                </p>
                {(previewBook.excerpt || previewBook.excerptArabicOrUrdu) && (
                  <div className="p-4 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525E57]">
                      Sample Passage
                    </p>
                    {previewBook.excerptArabicOrUrdu && (
                      <p
                        className={
                          previewBook.language === 'Urdu'
                            ? 'font-urdu text-base text-[#144536]'
                            : 'font-arabic text-lg text-[#144536]'
                        }
                        dir="rtl"
                      >
                        {previewBook.excerptArabicOrUrdu}
                      </p>
                    )}
                    {previewBook.excerpt && (
                      <p className="font-heading italic text-sm text-[#1C2420] leading-relaxed">
                        &ldquo;{previewBook.excerpt}&rdquo;
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(previewBook, 1);
                      setPreviewBook(null);
                    }}
                    className="h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
                  >
                    Add to Cart · ₹{previewBook.price.toLocaleString('en-IN')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = previewBook.id;
                      setPreviewBook(null);
                      onNavigate('book', { bookId: id });
                    }}
                    className="h-10 px-4 border border-[#CFC8BA] text-xs font-semibold text-[#1C2420] rounded-sm hover:border-[#144536] cursor-pointer"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
