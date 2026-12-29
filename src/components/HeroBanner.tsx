import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  BookOpenCheck,
  Library,
  ShieldCheck,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import { DEFAULT_HERO_TRENDING_BOOKS } from '../data/heroDefaults';
import type { AppPage, CatalogFilters, HeroTrendingSlot } from '../types';

interface HeroBannerProps {
  heroTrendingSlots?: HeroTrendingSlot[];
  heroTrendingLoading?: boolean;
  showAnnouncement?: boolean;
  onDismissAnnouncement?: () => void;
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; articleId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
}

interface ResolvedHeroBook {
  position: 1 | 2 | 3 | 4;
  bookId: string | null;
  title: string;
  coverSrc: string;
  coverAlt: string;
  theme: 'emerald' | 'cream' | 'navy' | 'beige';
  titleZoneClass: string;
  titleColorClass: string;
  isCustomCover: boolean;
}

const SPINE_STYLES: Record<
  ResolvedHeroBook['theme'],
  { spineBg: string; bandBg: string; edgeHighlight: string }
> = {
  emerald: {
    spineBg: 'linear-gradient(90deg, #061A12 0%, #134433 50%, #09251B 100%)',
    bandBg: 'linear-gradient(90deg, #9A742B, #E9C878, #9A742B)',
    edgeHighlight: 'rgba(233, 200, 120, 0.22)',
  },
  cream: {
    spineBg: 'linear-gradient(90deg, #B5A37D 0%, #E7D8B7 52%, #C9B791 100%)',
    bandBg: 'linear-gradient(90deg, #144536, #C9A24D, #144536)',
    edgeHighlight: 'rgba(255, 250, 238, 0.55)',
  },
  navy: {
    spineBg: 'linear-gradient(90deg, #060F20 0%, #183259 50%, #0B1B34 100%)',
    bandBg: 'linear-gradient(90deg, #9A742B, #ECCE80, #9A742B)',
    edgeHighlight: 'rgba(236, 206, 128, 0.22)',
  },
  beige: {
    spineBg: 'linear-gradient(90deg, #997B50 0%, #CEB286 52%, #AD8E60 100%)',
    bandBg: 'linear-gradient(90deg, #144536, #B58A3A, #144536)',
    edgeHighlight: 'rgba(255, 245, 224, 0.4)',
  },
};

const TRUST_INDICATORS = [
  { label: 'All India Delivery', Icon: Truck },
  { label: 'Authentic Books', Icon: ShieldCheck },
  { label: 'Curated Islamic Collection', Icon: BookOpenCheck },
  { label: 'Trusted & Reliable', Icon: Award },
] as const;

const HeroBookSkeleton: React.FC = () => (
  <div className="relative flex items-stretch w-full max-w-[156px] sm:max-w-[166px] lg:max-w-[186px] animate-pulse">
    <div className="w-[11px] sm:w-[13px] xl:w-[14px] shrink-0 rounded-l-[3px] bg-[#0B2E22]" />
    <div className="flex-1 min-w-0 aspect-[2/3] rounded-r-[2px] bg-[#0E3A2B] border border-[#C9A452]/25" />
    <div className="w-[3px] sm:w-[4px] shrink-0 my-[3px] rounded-r-[1px] bg-[#D6C7A8]/50" />
  </div>
);

const PhysicalBookVolume: React.FC<{
  book: ResolvedHeroBook;
  onSelectBook?: (bookId: string) => void;
}> = ({ book, onSelectBook }) => {
  const [customImageFailed, setCustomImageFailed] = useState(false);
  const spine = SPINE_STYLES[book.theme];
  const isLightCover = book.theme === 'cream' || book.theme === 'beige';
  const defaultVolume = DEFAULT_HERO_TRENDING_BOOKS[book.position - 1];
  const showingCustomCover = book.isCustomCover && !customImageFailed;
  const resolvedSrc = showingCustomCover ? book.coverSrc : defaultVolume.coverSrc;

  const content = (
    <div className="group relative flex flex-col items-center justify-end w-full">
      {/* Grounded Contact Shadow Directly on Wooden Shelf */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[3px] left-[6%] right-[4%] h-[8px] rounded-full bg-black/80 blur-[3px]"
      />

      {/* Upright 3D Hardcover Book (Exact 2:3 Cover Aspect Ratio — Zero Border Cropping) */}
      <div
        className="relative flex items-stretch w-full max-w-[156px] sm:max-w-[166px] lg:max-w-[186px] transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
        style={{
          filter: 'drop-shadow(6px 8px 12px rgba(0, 0, 0, 0.55))',
        }}
      >
        {/* Left Rounded Spine */}
        <div
          aria-hidden="true"
          className="relative w-[11px] sm:w-[13px] xl:w-[14px] shrink-0 rounded-l-[3px] overflow-hidden flex flex-col justify-between py-3.5 sm:py-4"
          style={{
            background: spine.spineBg,
            boxShadow: `inset -2px 0 4px rgba(0,0,0,0.45), inset 1px 0 1px ${spine.edgeHighlight}`,
          }}
        >
          <div className="space-y-1.5 px-[1px]">
            <div className="h-[2px] w-full opacity-90" style={{ background: spine.bandBg }} />
            <div className="h-[1px] w-full opacity-60" style={{ background: spine.bandBg }} />
          </div>
          <div className="space-y-1.5 px-[1px]">
            <div className="h-[1px] w-full opacity-60" style={{ background: spine.bandBg }} />
            <div className="h-[2px] w-full opacity-90" style={{ background: spine.bandBg }} />
          </div>
        </div>

        {/* Photographic Front Hardcover (Exact 2:3 Aspect Ratio) */}
        <div
          className="relative flex-1 min-w-0 aspect-[2/3] rounded-r-[2px] overflow-hidden bg-[#0B2C20]"
          style={{
            boxShadow:
              isLightCover && !showingCustomCover
                ? 'inset 2px 0 4px rgba(60, 44, 18, 0.24), inset -1px 0 1px rgba(255,255,255,0.55)'
                : 'inset 2px 0 5px rgba(0, 0, 0, 0.5), inset -1px 0 1px rgba(255,235,180,0.2)',
          }}
        >
          <img
            src={resolvedSrc}
            alt={book.coverAlt}
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => {
              if (book.isCustomCover) setCustomImageFailed(true);
            }}
            className="absolute inset-0 block h-full w-full object-cover object-center select-none"
          />

          {/* Subtle Studio Specular Sheen & Hinge Crease */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,248,225,0.14) 0%, transparent 38%, rgba(0,0,0,0.18) 100%)',
            }}
          />

          {/* Foil-Stamped Serif Book Title Overlay when using studio cover plaque */}
          {!showingCustomCover && (
            <div className={`absolute z-10 text-center px-1 ${book.titleZoneClass}`}>
              <h3
                className={`font-heading font-bold leading-[1.18] tracking-normal text-[10.5px] min-[375px]:text-[11px] sm:text-[11.5px] xl:text-[12.5px] ${book.titleColorClass}`}
                style={{
                  textShadow: isLightCover
                    ? '0 1px 0 rgba(255,255,255,0.35)'
                    : '0 1px 3px rgba(0,0,0,0.75)',
                }}
              >
                {book.title}
              </h3>
            </div>
          )}
        </div>

        {/* Visible Layered Page-Block Edge on Right */}
        <div
          aria-hidden="true"
          className="w-[3px] sm:w-[4px] shrink-0 my-[3px] rounded-r-[1px]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #F1E8D3 0px, #F1E8D3 1px, #CEBF9F 1px, #CEBF9F 2px)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.32)',
          }}
        />
      </div>
    </div>
  );

  if (book.bookId && onSelectBook) {
    return (
      <button
        type="button"
        onClick={() => onSelectBook(book.bookId!)}
        aria-label={`View ${book.title}`}
        className="w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#E3C16E] rounded-sm"
      >
        {content}
      </button>
    );
  }

  return content;
};

const OrnamentalHeroBorder: React.FC<{ position: 'top' | 'bottom' }> = ({
  position,
}) => {
  const patternId = `heroOrnamentBand-${position}`;
  const isTop = position === 'top';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 ${
        isTop ? 'top-0' : 'bottom-0'
      } h-[52px] overflow-hidden opacity-35`}
    >
      <svg
        className="block h-[52px] w-full"
        style={isTop ? { transform: 'scaleY(-1)' } : undefined}
      >
        <defs>
          <pattern
            id={patternId}
            width="76"
            height="52"
            patternUnits="userSpaceOnUse"
          >
            {/* Outer & Inner Gold Trim Rules (Thicker, Spanning Deeper Into Hero) */}
            <line x1="0" y1="48" x2="76" y2="48" stroke="#E3C16E" strokeWidth="2" />
            <line x1="0" y1="43" x2="76" y2="43" stroke="#D4AF5A" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="0" y1="10" x2="76" y2="10" stroke="#D4AF5A" strokeWidth="1.1" strokeOpacity="0.7" />
            <line x1="0" y1="5" x2="76" y2="5" stroke="#E3C16E" strokeWidth="0.9" strokeOpacity="0.55" />

            {/* Subtle Inner Geometric Scallop Edge Extending Into Hero */}
            <path
              d="M0 5 Q9.5 1.5 19 5 T38 5 T57 5 T76 5"
              fill="none"
              stroke="#DFBD6F"
              strokeWidth="1.1"
              strokeOpacity="0.75"
            />

            {/* Thick Interlocking Braided Geometric Lattice Ribbon */}
            <path
              d="M0 26.5 L19 13 L38 26.5 L57 13 L76 26.5"
              fill="none"
              stroke="#E6C574"
              strokeWidth="1.8"
            />
            <path
              d="M0 26.5 L19 40 L38 26.5 L57 40 L76 26.5"
              fill="none"
              stroke="#E6C574"
              strokeWidth="1.8"
            />

            {/* Secondary Parallel Accent Braid */}
            <path
              d="M0 26.5 L19 17.5 L38 26.5 L57 17.5 L76 26.5"
              fill="none"
              stroke="#D4AF5A"
              strokeWidth="0.9"
              strokeOpacity="0.75"
            />
            <path
              d="M0 26.5 L19 35.5 L38 26.5 L57 35.5 L76 26.5"
              fill="none"
              stroke="#D4AF5A"
              strokeWidth="0.9"
              strokeOpacity="0.75"
            />

            {/* Rich Octagonal Cartouches & Gold Inlay Medallions */}
            <polygon
              points="19,19 26.5,26.5 19,34 11.5,26.5"
              fill="#DFBD6F"
              fillOpacity="0.28"
              stroke="#E6C574"
              strokeWidth="1.25"
            />
            <circle cx="19" cy="26.5" r="2.2" fill="#F0D285" />

            <polygon
              points="57,19 64.5,26.5 57,34 49.5,26.5"
              fill="#DFBD6F"
              fillOpacity="0.28"
              stroke="#E6C574"
              strokeWidth="1.25"
            />
            <circle cx="57" cy="26.5" r="2.2" fill="#F0D285" />

            {/* Connector Diamonds & Rosette Dots */}
            <polygon
              points="38,22 42.5,26.5 38,31 33.5,26.5"
              fill="#D4AF5A"
              fillOpacity="0.45"
              stroke="#E6C574"
              strokeWidth="1"
            />
            <circle cx="0" cy="26.5" r="2" fill="#E6C574" />
            <circle cx="76" cy="26.5" r="2" fill="#E6C574" />
            <circle cx="38" cy="14.5" r="1.3" fill="#E6C574" fillOpacity="0.85" />
            <circle cx="38" cy="38.5" r="1.3" fill="#E6C574" fillOpacity="0.85" />
          </pattern>
        </defs>
        <rect width="100%" height="52" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};

const WoodenShelfLedge: React.FC = () => (
  <div aria-hidden="true" className="relative w-full select-none">
    <div
      className="h-[10px] sm:h-[12px] w-full rounded-t-[2px]"
      style={{
        background: 'linear-gradient(180deg, #8B5730 0%, #6B3E1E 58%, #4F2B12 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(242, 204, 144, 0.34), inset 0 -1px 2px rgba(0,0,0,0.45)',
      }}
    />
    <div
      className="h-[12px] sm:h-[14px] w-full rounded-b-[3px] hero-wood-grain"
      style={{
        background: 'linear-gradient(180deg, #562F15 0%, #3C1E0B 62%, #241105 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(217, 178, 110, 0.24), 0 14px 24px -4px rgba(0, 0, 0, 0.72)',
      }}
    />
  </div>
);

export const HeroBanner: React.FC<HeroBannerProps> = ({
  heroTrendingSlots = [],
  heroTrendingLoading = false,
  showAnnouncement = true,
  onDismissAnnouncement,
  onNavigate,
}) => {
  const resolvedBooks: ResolvedHeroBook[] = DEFAULT_HERO_TRENDING_BOOKS.map((def) => {
    const saved = heroTrendingSlots.find((s) => s.position === def.position);
    const liveBook = saved?.book;
    if (liveBook && liveBook.isActive !== false) {
      const cleanImg = (liveBook.imageUrl || '').trim();
      return {
        position: def.position,
        bookId: liveBook.id,
        title: liveBook.title,
        coverSrc: cleanImg || def.coverSrc,
        coverAlt: `${liveBook.title} by ${liveBook.author}`,
        theme: def.theme,
        titleZoneClass: def.titleZoneClass,
        titleColorClass: def.titleColorClass,
        isCustomCover: Boolean(cleanImg),
      };
    }
    return {
      position: def.position,
      bookId: null,
      title: def.title,
      coverSrc: def.coverSrc,
      coverAlt: def.coverAlt,
      theme: def.theme,
      titleZoneClass: def.titleZoneClass,
      titleColorClass: def.titleColorClass,
      isCustomCover: false,
    };
  });

  const hasAnyLiveSelection = resolvedBooks.some((b) => b.bookId !== null);
  const mobileFirstShelf = resolvedBooks.slice(0, 2);
  const mobileSecondShelf = resolvedBooks.slice(2, 4);

  const openBook = (bookId: string) => {
    onNavigate('book', { bookId });
  };

  return (
    <>
      {showAnnouncement && (
        <div className="lg:hidden relative bg-[#144536] text-[#F7F4EC] border-b border-[#1D5946] min-h-8 py-1.5 pl-3 pr-9 flex items-center justify-center text-[11px] font-body">
          <p className="text-center font-medium tracking-wide leading-snug">
            Authentic Islamic Books · Free Shipping on Orders Above ₹750
          </p>
          {onDismissAnnouncement && (
            <button
              type="button"
              onClick={onDismissAnnouncement}
              aria-label="Dismiss announcement bar"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#CFE0D9] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <section
        aria-label="Ilm Book Store featured hero banner"
        className="relative w-full overflow-x-clip border-b border-[#1F4A39] hero-banner-stage flex items-center"
        style={
          {
            background:
              'linear-gradient(180deg, #061D15 0%, #092B1F 50%, #051A12 100%)',
            backgroundColor: '#072219',
            '--hero-mobile-offset': showAnnouncement ? '90px' : '57px',
            '--hero-desktop-offset': showAnnouncement ? '97px' : '65px',
          } as React.CSSProperties
        }
      >
        {/* Matching Thick Ornamental Islamic Geometric Borders Along Top & Bottom Edges */}
        <OrnamentalHeroBorder position="top" />
        <OrnamentalHeroBorder position="bottom" />

        {/* Main Hero Stage (Plain Deep Emerald Center With Clean Clearance From Top & Bottom Borders) */}
        <div className="relative z-10 w-full mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12 pt-14 sm:pt-16 pb-14 sm:pb-16">
          <div className="w-full flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 xl:gap-12">
            {/* LEFT SECTION (~42% Desktop Width) */}
            <div className="w-full lg:w-[42%] flex flex-col">
              {/* Brand Logo & Tagline */}
              <div className="flex items-center gap-3">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                  className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]"
                >
                  <rect
                    width="32"
                    height="32"
                    rx="5"
                    fill="#0E382A"
                    stroke="#D4AF5A"
                    strokeOpacity="0.65"
                    strokeWidth="1"
                  />
                  <path
                    d="M8 23V12.5C8 9.2 12 6.8 16 5.5C20 6.8 24 9.2 24 12.5V23"
                    stroke="#E2BF6D"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M11 21V13.8C12.8 13.8 14.6 14.4 16 15.6C17.4 14.4 19.2 13.8 21 13.8V21C19.2 21 17.4 21.5 16 22.5C14.6 21.5 12.8 21 11 21Z"
                    stroke="#FAF5E8"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  <line x1="16" y1="15.6" x2="16" y2="22.5" stroke="#FAF5E8" strokeWidth="1.2" />
                </svg>
                <div className="min-w-0">
                  <p className="font-heading text-sm sm:text-[15px] font-bold tracking-[0.14em] uppercase text-[#FAF5E8] leading-snug">
                    ILM BOOK STORE
                  </p>
                  <p className="text-[10px] sm:text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[#D8B561] leading-snug mt-0.5">
                    ISLAMIC BOOKS FOR A BETTER LIFE
                  </p>
                </div>
              </div>

              {/* Main Serif Heading */}
              <h1 className="mt-4 sm:mt-5 font-heading text-[32px] min-[375px]:text-[36px] sm:text-[42px] lg:text-[44px] xl:text-[52px] font-bold leading-[1.15] tracking-normal">
                <span className="block text-[#FAF6EE]">Find Your Next</span>
                <span className="block hero-gold-text mt-1">Meaningful Read.</span>
              </h1>

              {/* Description */}
              <p className="mt-3 sm:mt-3.5 text-[14.5px] sm:text-[16px] lg:text-[16px] text-[#D7E2DC] leading-[1.6] max-w-[445px]">
                Explore authentic Islamic books on the Qur&rsquo;an, Hadith, Seerah, spirituality and more.
              </p>

              {/* CTA Buttons */}
              <div className="mt-5 flex flex-col min-[440px]:flex-row flex-wrap items-stretch min-[440px]:items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('catalog', {
                      filters: { language: 'All', category: 'All', categoryId: 'All' },
                    })
                  }
                  className="h-11 sm:h-12 px-5 sm:px-6 rounded-[4px] bg-gradient-to-b from-[#E7C776] via-[#D9B155] to-[#BC9138] hover:from-[#F0D388] hover:to-[#C89C3F] text-[#082218] text-[13.5px] sm:text-sm font-bold tracking-[0.01em] shadow-[0_8px_22px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,248,225,0.65)] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-4 w-4 shrink-0 stroke-[2.2]" />
                  <span>Explore All Books</span>
                  <ArrowRight className="h-4 w-4 shrink-0 stroke-[2.2]" />
                </button>

                <a
                  href="#explore-book-categories"
                  className="h-11 sm:h-12 px-5 sm:px-6 rounded-[4px] bg-[#08251B]/70 hover:bg-[#0F3829]/85 border border-[#C9A452]/80 hover:border-[#E6C574] text-[#F5EBD0] text-[13.5px] sm:text-sm font-semibold tracking-[0.01em] shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Library className="h-4 w-4 shrink-0 text-[#DFBD6F]" />
                  <span>Browse Collections</span>
                </a>
              </div>

              {/* Balanced 2x2 Trust Indicators Grid (Desktop) */}
              <div className="hidden lg:grid grid-cols-2 gap-x-6 gap-y-2.5 pt-4 mt-5 border-t border-[#D4AF5A]/25">
                {TRUST_INDICATORS.map(({ label, Icon }) => (
                  <div key={label} className="flex items-center gap-2 min-w-0">
                    <Icon className="h-4 w-4 text-[#DFBD6F] shrink-0 stroke-[1.9]" />
                    <span className="text-[12px] xl:text-[12.5px] font-medium text-[#DCE5DF] leading-snug">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT SECTION (~58% Desktop Width): Trending Books Physical Display */}
            <div className="w-full lg:w-[58%] flex flex-col justify-center">
              {/* Centered Trending Books Heading with Symmetrical Gold Lines */}
              <div className="flex items-center justify-center gap-3 sm:gap-4 mb-5 px-2 sm:px-4">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C9A452]/50 to-[#DFBD6F]" />
                <div className="inline-flex items-center gap-2 shrink-0 px-2.5 py-0.5 rounded-full bg-[#072219]/60">
                  <TrendingUp className="h-4 w-4 text-[#E3C16E]" />
                  <h2 className="font-heading text-base sm:text-lg xl:text-xl font-semibold tracking-[0.03em] text-[#F1D58A]">
                    Trending Books
                  </h2>
                </div>
                <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C9A452]/50 to-[#DFBD6F]" />
              </div>

              {/* Mobile Two-Shelf Display (< 640px) */}
              <div className="sm:hidden space-y-5">
                <div>
                  <div className="grid grid-cols-2 gap-3.5 px-3 items-end justify-items-center">
                    {heroTrendingLoading
                      ? [1, 2].map((idx) => <HeroBookSkeleton key={idx} />)
                      : mobileFirstShelf.map((book) => (
                          <PhysicalBookVolume
                            key={`${book.position}-${book.bookId ?? 'default'}`}
                            book={book}
                            onSelectBook={openBook}
                          />
                        ))}
                  </div>
                  <WoodenShelfLedge />
                  {!heroTrendingLoading &&
                    mobileFirstShelf.some((b) => b.bookId !== null) && (
                      <div className="grid grid-cols-2 gap-3.5 px-3 mt-2">
                        {mobileFirstShelf.map((book) => (
                          <p
                            key={book.position}
                            className="text-[11px] font-medium text-[#EFE2BF] text-center leading-snug line-clamp-2"
                          >
                            {book.title}
                          </p>
                        ))}
                      </div>
                    )}
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-3.5 px-3 items-end justify-items-center">
                    {heroTrendingLoading
                      ? [3, 4].map((idx) => <HeroBookSkeleton key={idx} />)
                      : mobileSecondShelf.map((book) => (
                          <PhysicalBookVolume
                            key={`${book.position}-${book.bookId ?? 'default'}`}
                            book={book}
                            onSelectBook={openBook}
                          />
                        ))}
                  </div>
                  <WoodenShelfLedge />
                  {!heroTrendingLoading &&
                    mobileSecondShelf.some((b) => b.bookId !== null) && (
                      <div className="grid grid-cols-2 gap-3.5 px-3 mt-2">
                        {mobileSecondShelf.map((book) => (
                          <p
                            key={book.position}
                            className="text-[11px] font-medium text-[#EFE2BF] text-center leading-snug line-clamp-2"
                          >
                            {book.title}
                          </p>
                        ))}
                      </div>
                    )}
                </div>
              </div>

              {/* Tablet & Desktop Single-Shelf Display (>= 640px) */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-4 gap-3.5 md:gap-4 xl:gap-5 px-3 md:px-4 items-end justify-items-center">
                  {heroTrendingLoading
                    ? [1, 2, 3, 4].map((idx) => <HeroBookSkeleton key={idx} />)
                    : resolvedBooks.map((book) => (
                        <PhysicalBookVolume
                          key={`${book.position}-${book.bookId ?? 'default'}`}
                          book={book}
                          onSelectBook={openBook}
                        />
                      ))}
                </div>
                <WoodenShelfLedge />
                {!heroTrendingLoading && hasAnyLiveSelection && (
                  <div className="grid grid-cols-4 gap-3.5 md:gap-4 xl:gap-5 px-3 md:px-4 mt-2.5">
                    {resolvedBooks.map((book) => (
                      <p
                        key={book.position}
                        className="text-[11.5px] xl:text-[12px] font-medium text-[#EFE2BF] text-center leading-snug line-clamp-2"
                      >
                        {book.title}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Balanced 2x2 Trust Indicators Grid (Mobile & Tablet) */}
            <div className="lg:hidden grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3.5 border-t border-[#D4AF5A]/25">
              {TRUST_INDICATORS.map(({ label, Icon }) => (
                <div key={label} className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 text-[#DFBD6F] shrink-0 stroke-[1.9]" />
                  <span className="text-[11.5px] sm:text-xs font-medium text-[#DCE5DF] leading-snug">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
