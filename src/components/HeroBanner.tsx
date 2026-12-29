import React from 'react';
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
import type { AppPage, CatalogFilters } from '../types';

interface HeroBannerProps {
  showAnnouncement?: boolean;
  onDismissAnnouncement?: () => void;
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; articleId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
}

interface TrendingBookVolume {
  title: string;
  subtitle: string;
  arabicLabel: string;
  theme: 'emerald' | 'cream' | 'navy' | 'beige';
  heightClass: string;
  motif: 'rosette' | 'arabesque' | 'dome' | 'arch';
}

const TRENDING_BOOKS: TrendingBookVolume[] = [
  {
    title: 'Tafsir Ibn Kathir',
    subtitle: 'Classical Qur’anic Exegesis',
    arabicLabel: 'تفسير ابن كثير',
    theme: 'emerald',
    heightClass: 'sm:h-[246px] lg:h-[248px] xl:h-[272px]',
    motif: 'rosette',
  },
  {
    title: 'Sahih al-Bukhari',
    subtitle: 'Authentic Prophetic Traditions',
    arabicLabel: 'صحيح البخاري',
    theme: 'cream',
    heightClass: 'sm:h-[262px] lg:h-[266px] xl:h-[292px]',
    motif: 'arabesque',
  },
  {
    title: 'Seerah of the Prophet ﷺ',
    subtitle: 'Biography of the Final Messenger',
    arabicLabel: 'السيرة النبوية',
    theme: 'navy',
    heightClass: 'sm:h-[262px] lg:h-[266px] xl:h-[292px]',
    motif: 'dome',
  },
  {
    title: 'The History of Islam',
    subtitle: 'Civilisation & Scholarship',
    arabicLabel: 'تاريخ الإسلام',
    theme: 'beige',
    heightClass: 'sm:h-[246px] lg:h-[248px] xl:h-[272px]',
    motif: 'arch',
  },
];

const BOOK_PALETTES: Record<
  TrendingBookVolume['theme'],
  {
    coverBg: string;
    spineBg: string;
    borderColor: string;
    ornamentStroke: string;
    ornamentFill: string;
    titleColor: string;
    subtitleColor: string;
    arabicColor: string;
    bandColor: string;
  }
> = {
  emerald: {
    coverBg:
      'linear-gradient(155deg, #16513E 0%, #0C3628 48%, #072219 100%)',
    spineBg:
      'linear-gradient(90deg, #04150F 0%, #0F3E2E 52%, #061D15 100%)',
    borderColor: '#D6B15C',
    ornamentStroke: '#E3C373',
    ornamentFill: 'rgba(227, 195, 115, 0.14)',
    titleColor: '#F6E7BE',
    subtitleColor: '#CBB27A',
    arabicColor: '#E5C779',
    bandColor: 'linear-gradient(90deg, #9A742B, #F0D285, #9A742B)',
  },
  cream: {
    coverBg:
      'linear-gradient(155deg, #FAF3E2 0%, #EFE2C6 52%, #DDD0AE 100%)',
    spineBg:
      'linear-gradient(90deg, #BBA983 0%, #E7D9BA 55%, #C9B790 100%)',
    borderColor: '#B58D3D',
    ornamentStroke: '#144536',
    ornamentFill: 'rgba(20, 69, 54, 0.08)',
    titleColor: '#12382B',
    subtitleColor: '#5B4C2E',
    arabicColor: '#9A742B',
    bandColor: 'linear-gradient(90deg, #144536, #C9A24D, #144536)',
  },
  navy: {
    coverBg:
      'linear-gradient(155deg, #173054 0%, #0E1F3A 52%, #071225 100%)',
    spineBg:
      'linear-gradient(90deg, #050D1C 0%, #162E52 52%, #081429 100%)',
    borderColor: '#D9B664',
    ornamentStroke: '#E5C779',
    ornamentFill: 'rgba(229, 199, 121, 0.14)',
    titleColor: '#F8E9C4',
    subtitleColor: '#C5B692',
    arabicColor: '#E5C779',
    bandColor: 'linear-gradient(90deg, #9A742B, #F0D285, #9A742B)',
  },
  beige: {
    coverBg:
      'linear-gradient(155deg, #EBD9B9 0%, #D9BE91 52%, #C3A371 100%)',
    spineBg:
      'linear-gradient(90deg, #9E7E50 0%, #CFB183 55%, #AE8D5C 100%)',
    borderColor: '#7D5B26',
    ornamentStroke: '#144536',
    ornamentFill: 'rgba(20, 69, 54, 0.09)',
    titleColor: '#163529',
    subtitleColor: '#4F3D21',
    arabicColor: '#6E4E1B',
    bandColor: 'linear-gradient(90deg, #144536, #B88D3B, #144536)',
  },
};

const CoverMotifSvg: React.FC<{
  motif: TrendingBookVolume['motif'];
  stroke: string;
  fill: string;
  accent: string;
}> = ({ motif, stroke, fill, accent }) => {
  if (motif === 'rosette') {
    return (
      <svg viewBox="0 0 120 120" className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16" aria-hidden="true">
        <circle cx="60" cy="60" r="46" fill={fill} stroke={stroke} strokeWidth="1.3" />
        <circle cx="60" cy="60" r="39" fill="none" stroke={stroke} strokeWidth="0.7" strokeDasharray="2.5 2.5" />
        <rect
          x="33"
          y="33"
          width="54"
          height="54"
          fill="none"
          stroke={stroke}
          strokeWidth="1.2"
        />
        <rect
          x="33"
          y="33"
          width="54"
          height="54"
          transform="rotate(45 60 60)"
          fill="none"
          stroke={stroke}
          strokeWidth="1.2"
        />
        <polygon
          points="60,24 68,52 96,60 68,68 60,96 52,68 24,60 52,52"
          fill={fill}
          stroke={accent}
          strokeWidth="1"
        />
        <circle cx="60" cy="60" r="7" fill={accent} fillOpacity="0.45" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (motif === 'arabesque') {
    return (
      <svg viewBox="0 0 120 120" className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16" aria-hidden="true">
        <path
          d="M60 12 C72 28, 92 34, 96 60 C92 86, 72 92, 60 108 C48 92, 28 86, 24 60 C28 34, 48 28, 60 12 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.3"
        />
        <path
          d="M60 22 C69 34, 83 39, 86 60 C83 81, 69 86, 60 98 C51 86, 37 81, 34 60 C37 39, 51 34, 60 22 Z"
          fill="none"
          stroke={accent}
          strokeWidth="1"
        />
        <circle cx="60" cy="60" r="14" fill="none" stroke={stroke} strokeWidth="1.1" />
        <polygon
          points="60,44 65,55 76,60 65,65 60,76 55,65 44,60 55,55"
          fill={accent}
          fillOpacity="0.35"
          stroke={stroke}
          strokeWidth="0.9"
        />
      </svg>
    );
  }

  if (motif === 'dome') {
    return (
      <svg viewBox="0 0 120 120" className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16" aria-hidden="true">
        <path
          d="M24 98 V56 C24 34, 44 22, 60 14 C76 22, 96 34, 96 56 V98 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <path
          d="M36 92 V64 C36 49, 48 39, 60 33 C72 39, 84 49, 84 64 V92"
          fill="none"
          stroke={accent}
          strokeWidth="1"
        />
        {/* Mosque Dome Silhouette */}
        <path
          d="M42 74 C42 58, 50 48, 60 44 C70 48, 78 58, 78 74 Z"
          fill={accent}
          fillOpacity="0.28"
          stroke={stroke}
          strokeWidth="1.1"
        />
        <line x1="60" y1="36" x2="60" y2="44" stroke={stroke} strokeWidth="1.2" />
        <path d="M57.5 34.5 A3.5 3.5 0 1 0 62.5 34.5 A2.6 2.6 0 1 1 57.5 34.5 Z" fill={stroke} />
        <rect x="38" y="74" width="44" height="14" fill="none" stroke={stroke} strokeWidth="1" />
        <line x1="50" y1="74" x2="50" y2="88" stroke={stroke} strokeWidth="0.8" />
        <line x1="60" y1="74" x2="60" y2="88" stroke={stroke} strokeWidth="0.8" />
        <line x1="70" y1="74" x2="70" y2="88" stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className="w-12 h-12 sm:w-14 sm:h-14 xl:w-16 xl:h-16" aria-hidden="true">
      <path
        d="M22 100 V54 C22 33, 42 20, 60 12 C78 20, 98 33, 98 54 V100 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <circle cx="60" cy="52" r="21" fill="none" stroke={accent} strokeWidth="1" />
      <polygon
        points="60,31 66,46 81,52 66,58 60,73 54,58 39,52 54,46"
        fill={accent}
        fillOpacity="0.28"
        stroke={stroke}
        strokeWidth="1"
      />
      <line x1="32" y1="86" x2="88" y2="86" stroke={stroke} strokeWidth="1" />
      <line x1="38" y1="92" x2="82" y2="92" stroke={accent} strokeWidth="0.8" />
    </svg>
  );
};

const PhysicalBookVolume: React.FC<{ book: TrendingBookVolume }> = ({ book }) => {
  const p = BOOK_PALETTES[book.theme];
  const isLightCover = book.theme === 'cream' || book.theme === 'beige';

  return (
    <div className="group relative flex flex-col items-center justify-end">
      {/* Ambient contact shadow on shelf surface */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-1 right-0 h-3 rounded-full bg-black/70 blur-[5px] transition-transform duration-300 group-hover:scale-x-105"
      />

      {/* 3D Upright Hardcover Assembly */}
      <div
        className={`relative flex items-stretch w-full max-w-[144px] sm:max-w-none h-[196px] min-[375px]:h-[212px] ${book.heightClass} transition-transform duration-300 ease-out group-hover:-translate-y-1`}
        style={{
          filter: 'drop-shadow(8px 12px 14px rgba(0, 0, 0, 0.52))',
        }}
      >
        {/* Left Physical Spine */}
        <div
          aria-hidden="true"
          className="relative w-[12px] sm:w-[14px] xl:w-[16px] shrink-0 rounded-l-[3px] overflow-hidden flex flex-col justify-between py-3 sm:py-4"
          style={{
            background: p.spineBg,
            boxShadow: 'inset -2px 0 3px rgba(0,0,0,0.45), inset 1px 0 1px rgba(255,255,255,0.16)',
          }}
        >
          <div className="space-y-1 px-[1px]">
            <div className="h-[2px] w-full opacity-90" style={{ background: p.bandColor }} />
            <div className="h-[1px] w-full opacity-65" style={{ background: p.bandColor }} />
          </div>
          <div className="flex-1 flex items-center justify-center px-[2px]">
            <span
              className="text-[7px] font-heading tracking-[0.14em] uppercase opacity-75 whitespace-nowrap"
              style={{
                color: p.titleColor,
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
              }}
            >
              ILM EDITION
            </span>
          </div>
          <div className="space-y-1 px-[1px]">
            <div className="h-[1px] w-full opacity-65" style={{ background: p.bandColor }} />
            <div className="h-[2px] w-full opacity-90" style={{ background: p.bandColor }} />
          </div>
        </div>

        {/* Front Hardcover Face */}
        <div
          className="relative flex-1 min-w-0 rounded-r-[2px] overflow-hidden flex flex-col justify-between p-2 sm:p-2.5 xl:p-3"
          style={{
            background: p.coverBg,
            boxShadow: isLightCover
              ? 'inset 2px 0 4px rgba(85, 62, 24, 0.28), inset -1px 0 2px rgba(255,255,255,0.7), inset 0 1px 1px rgba(255,255,255,0.6)'
              : 'inset 2px 0 5px rgba(0, 0, 0, 0.55), inset -1px 0 2px rgba(255,232,175,0.2), inset 0 1px 1px rgba(255,238,195,0.22)',
          }}
        >
          {/* Subtle cloth/leather texture + warm specular sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay hero-cover-grain"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(122deg, rgba(255,244,214,0.18) 0%, rgba(255,244,214,0.03) 34%, transparent 58%, rgba(0,0,0,0.22) 100%)',
            }}
          />
          {/* Hinge crease near spine */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-[4px] w-[1px] bg-black/20"
          />

          {/* Decorative Outer & Inner Gold Foil Frame */}
          <div
            className="relative z-10 flex-1 flex flex-col items-center justify-between border rounded-[2px] px-1.5 py-2 sm:px-2 sm:py-2.5 text-center"
            style={{ borderColor: p.borderColor }}
          >
            {/* Corner ornaments */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l"
              style={{ borderColor: p.borderColor }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r"
              style={{ borderColor: p.borderColor }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l"
              style={{ borderColor: p.borderColor }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r"
              style={{ borderColor: p.borderColor }}
            />

            {/* Top Arabic Calligraphy Accent */}
            <div className="w-full">
              <p
                className="font-arabic text-[10px] sm:text-[11px] leading-tight tracking-normal opacity-90"
                style={{ color: p.arabicColor }}
              >
                {book.arabicLabel}
              </p>
              <div
                className="mx-auto mt-1 h-[1px] w-8 opacity-65"
                style={{ backgroundColor: p.borderColor }}
              />
            </div>

            {/* Central Islamic Architectural / Geometric Medallion */}
            <div className="my-1 flex items-center justify-center">
              <CoverMotifSvg
                motif={book.motif}
                stroke={p.ornamentStroke}
                fill={p.ornamentFill}
                accent={p.borderColor}
              />
            </div>

            {/* Exact Book Title */}
            <div className="w-full">
              <div
                className="mx-auto mb-1 h-[1px] w-10 opacity-70"
                style={{ backgroundColor: p.borderColor }}
              />
              <h3
                className="font-heading text-[11px] min-[375px]:text-[11.5px] sm:text-[12px] xl:text-[13px] font-bold leading-[1.2] tracking-tight text-balance"
                style={{ color: p.titleColor }}
              >
                {book.title}
              </h3>
              <p
                className="mt-0.5 text-[7.5px] sm:text-[8px] font-medium tracking-[0.06em] uppercase opacity-80 leading-tight line-clamp-1"
                style={{ color: p.subtitleColor }}
              >
                {book.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Visible Gilded Page-Block Thickness on Right Edge */}
        <div
          aria-hidden="true"
          className="w-[3px] sm:w-[4px] shrink-0 my-[3px] rounded-r-[1px]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #EFE6CF 0px, #EFE6CF 1px, #CDBFA0 1px, #CDBFA0 2px)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)',
          }}
        />
      </div>
    </div>
  );
};

const WoodenShelfLedge: React.FC = () => (
  <div aria-hidden="true" className="relative w-full select-none">
    {/* Polished Top Shelf Surface */}
    <div
      className="h-[10px] sm:h-[12px] w-full rounded-t-[2px]"
      style={{
        background:
          'linear-gradient(180deg, #8B5730 0%, #6D3F1F 55%, #512C13 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(240, 200, 140, 0.35), inset 0 -1px 2px rgba(0,0,0,0.45)',
      }}
    />
    {/* Front Bevel Fascia with Wood Grain */}
    <div
      className="h-[12px] sm:h-[14px] w-full rounded-b-[3px] hero-wood-grain"
      style={{
        background:
          'linear-gradient(180deg, #573015 0%, #3E200C 60%, #271306 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(217, 178, 110, 0.25), 0 14px 24px -4px rgba(0, 0, 0, 0.72)',
      }}
    />
  </div>
);

export const HeroBanner: React.FC<HeroBannerProps> = ({
  showAnnouncement = true,
  onDismissAnnouncement,
  onNavigate,
}) => {
  const mobileFirstShelf = TRENDING_BOOKS.slice(0, 2);
  const mobileSecondShelf = TRENDING_BOOKS.slice(2, 4);

  return (
    <>
      {/* Preserve existing dismissible announcement bar on mobile without disrupting desktop header */}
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
        className="relative w-full overflow-hidden border-b border-[#1F4A39]"
        style={{
          background:
            'radial-gradient(circle at 72% 45%, rgba(28, 92, 68, 0.55) 0%, rgba(10, 44, 32, 0.94) 48%, #051B13 100%)',
          backgroundColor: '#072219',
        }}
      >
        {/* Warm Atmospheric Lighting Layers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 46% 62% at 72% 48%, rgba(226, 187, 99, 0.19) 0%, rgba(212, 175, 90, 0.06) 44%, transparent 75%), radial-gradient(ellipse 38% 50% at 16% 32%, rgba(212, 175, 90, 0.08) 0%, transparent 70%)',
          }}
        />

        {/* Subtle Islamic Architectural Arch, Mosque Dome & Geometric Lattice Backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 650"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
        >
          <defs>
            <linearGradient id="heroArchGold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E6C574" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#C9A452" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#C9A452" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="heroDomeFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E3C16E" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#09291E" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Subtle Left Side Arch Echo */}
          <path
            d="M-60 650 V220 C-60 110, 60 40, 170 -10 C280 40, 400 110, 400 220 V650"
            fill="none"
            stroke="#D4AF5A"
            strokeOpacity="0.07"
            strokeWidth="1.2"
          />

          {/* Main Right Architectural Pointed Mihrab Arch */}
          <path
            d="M665 650 V255 C665 135, 835 55, 1020 18 C1205 55, 1375 135, 1375 255 V650"
            fill="none"
            stroke="url(#heroArchGold)"
            strokeWidth="1.6"
          />
          <path
            d="M685 650 V265 C685 150, 845 74, 1020 38 C1195 74, 1355 150, 1355 265 V650"
            fill="none"
            stroke="url(#heroArchGold)"
            strokeWidth="0.9"
            strokeDasharray="4 6"
          />

          {/* Subtle Mosque Dome & Minarets Silhouette Inside Arch */}
          <g opacity="0.72">
            {/* Twin Minarets */}
            <path
              d="M785 520 V235 L795 198 L805 235 V520 Z"
              fill="url(#heroDomeFill)"
              stroke="#D4AF5A"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
            <path
              d="M1235 520 V235 L1245 198 L1255 235 V520 Z"
              fill="url(#heroDomeFill)"
              stroke="#D4AF5A"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
            {/* Central Mosque Dome */}
            <path
              d="M895 430 V332 C895 255, 955 208, 1020 184 C1085 208, 1145 255, 1145 332 V430 Z"
              fill="url(#heroDomeFill)"
              stroke="#D4AF5A"
              strokeOpacity="0.16"
              strokeWidth="1.2"
            />
            {/* Crescent Finial */}
            <line x1="1020" y1="158" x2="1020" y2="184" stroke="#E3C16E" strokeOpacity="0.24" strokeWidth="1.3" />
            <path
              d="M1014 154 A7 7 0 1 0 1026 154 A5.2 5.2 0 1 1 1014 154 Z"
              fill="#E3C16E"
              fillOpacity="0.24"
            />
          </g>

          {/* Subtle 8-Point Geometric Rosette Watermark */}
          <g transform="translate(1020 310)" opacity="0.09" stroke="#E3C16E" fill="none">
            <circle r="135" strokeWidth="1" />
            <circle r="105" strokeWidth="0.8" strokeDasharray="3 4" />
            <rect x="-78" y="-78" width="156" height="156" strokeWidth="1" />
            <rect x="-78" y="-78" width="156" height="156" transform="rotate(45)" strokeWidth="1" />
          </g>
        </svg>

        {/* Main Hero Stage (Desktop ~2.2:1 Proportions: 42% Left / 58% Right) */}
        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12 py-6 sm:py-9 lg:py-10 lg:min-h-[550px] xl:min-h-[640px] flex items-center">
          <div className="w-full flex flex-col gap-7 lg:flex-row lg:items-stretch lg:justify-between lg:gap-8 xl:gap-10">
            {/* LEFT SECTION (~42% Desktop Width): Brand, Heading, Description, CTAs, Trust */}
            <div className="w-full lg:w-[42%] flex flex-col justify-between">
              <div>
                {/* Top-Left Brand Logo & Tagline */}
                <div className="flex items-center gap-3 mb-4 sm:mb-5">
                  <svg
                    width="38"
                    height="38"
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
                      strokeOpacity="0.6"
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
                    <p className="font-heading text-sm sm:text-base font-bold tracking-[0.14em] uppercase text-[#FAF5E8] leading-tight">
                      ILM BOOK STORE
                    </p>
                    <p className="text-[9.5px] sm:text-[10.5px] font-semibold tracking-[0.18em] uppercase text-[#D8B561] mt-0.5 leading-tight">
                      ISLAMIC BOOKS FOR A BETTER LIFE
                    </p>
                  </div>
                </div>

                {/* Main Editorial Serif Heading */}
                <h1 className="font-heading text-[32px] min-[375px]:text-[36px] sm:text-[44px] lg:text-[46px] xl:text-[54px] font-bold leading-[1.09] tracking-[-0.015em]">
                  <span className="block text-[#FAF6EE]">Find Your Next</span>
                  <span className="block hero-gold-text mt-0.5">Meaningful Read.</span>
                </h1>

                {/* Description */}
                <p className="mt-3 sm:mt-4 text-[14.5px] sm:text-[16px] lg:text-[16.5px] text-[#D7E2DC] leading-relaxed max-w-[455px]">
                  Explore authentic Islamic books on the Qur&rsquo;an, Hadith, Seerah, spirituality and more.
                </p>

                {/* CTA Buttons */}
                <div className="mt-5 sm:mt-6 flex flex-col min-[440px]:flex-row flex-wrap items-stretch min-[440px]:items-center gap-3">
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
              </div>

              {/* Bottom Trust Indicators (Desktop sits cleanly at bottom of left column; Mobile sits below books) */}
              <div className="hidden lg:flex flex-wrap items-center gap-x-3 gap-y-2 pt-7 mt-7 border-t border-[#D4AF5A]/20 text-[11.5px] xl:text-[12px] text-[#DCE5DF]">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Truck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                  <span>All India Delivery</span>
                </span>
                <span aria-hidden="true" className="hidden xl:inline-block h-3 w-px bg-[#D4AF5A]/30" />
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                  <span>Authentic Books</span>
                </span>
                <span aria-hidden="true" className="hidden xl:inline-block h-3 w-px bg-[#D4AF5A]/30" />
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <BookOpenCheck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                  <span>Curated Islamic Collection</span>
                </span>
                <span aria-hidden="true" className="hidden xl:inline-block h-3 w-px bg-[#D4AF5A]/30" />
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Award className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                  <span>Trusted &amp; Reliable</span>
                </span>
              </div>
            </div>

            {/* RIGHT SECTION (~58% Desktop Width): Trending Books Physical Shelf Display */}
            <div className="w-full lg:w-[58%] flex flex-col justify-end pt-1 lg:pt-3">
              {/* Trending Books Heading with Gold Lines */}
              <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5 px-1 sm:px-3">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C9A452]/45 to-[#DFBD6F]/90" />
                <span
                  aria-hidden="true"
                  className="hidden sm:block h-1.5 w-1.5 rotate-45 bg-[#DFBD6F]/80"
                />
                <div className="inline-flex items-center gap-2 shrink-0">
                  <TrendingUp className="h-4 w-4 text-[#E3C16E]" />
                  <h2 className="font-heading text-base sm:text-lg xl:text-xl font-semibold tracking-[0.04em] text-[#F1D58A]">
                    Trending Books
                  </h2>
                </div>
                <span
                  aria-hidden="true"
                  className="hidden sm:block h-1.5 w-1.5 rotate-45 bg-[#DFBD6F]/80"
                />
                <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C9A452]/45 to-[#DFBD6F]/90" />
              </div>

              {/* Mobile Shelf Arrangement (< 640px): Two balanced polished shelves (2 + 2) so covers & titles stay large and legible at 320px–430px */}
              <div className="sm:hidden space-y-4">
                <div>
                  <div className="grid grid-cols-2 gap-3 px-2 items-end">
                    {mobileFirstShelf.map((book) => (
                      <PhysicalBookVolume key={book.title} book={book} />
                    ))}
                  </div>
                  <WoodenShelfLedge />
                </div>
                <div>
                  <div className="grid grid-cols-2 gap-3 px-2 items-end">
                    {mobileSecondShelf.map((book) => (
                      <PhysicalBookVolume key={book.title} book={book} />
                    ))}
                  </div>
                  <WoodenShelfLedge />
                </div>
              </div>

              {/* Tablet & Desktop Shelf Arrangement (>= 640px): All 4 upright books side-by-side on one polished wooden shelf */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-4 gap-3 md:gap-4 xl:gap-5 px-3 md:px-5 items-end">
                  {TRENDING_BOOKS.map((book) => (
                    <PhysicalBookVolume key={book.title} book={book} />
                  ))}
                </div>
                <WoodenShelfLedge />
              </div>
            </div>

            {/* Mobile/Tablet Bottom Trust Indicators */}
            <div className="lg:hidden grid grid-cols-2 gap-x-3 gap-y-2.5 pt-4 border-t border-[#D4AF5A]/20 text-[11.5px] sm:text-xs text-[#DCE5DF]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                <span>All India Delivery</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                <span>Authentic Books</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpenCheck className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                <span>Curated Islamic Collection</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#DFBD6F] shrink-0" />
                <span>Trusted &amp; Reliable</span>
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
