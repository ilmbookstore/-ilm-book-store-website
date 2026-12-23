import React, { useEffect, useState } from 'react';
import type { Book, CoverTheme } from '../types';

interface BookCoverArtProps {
  book: Book;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const THEME_PALETTES: Record<
  CoverTheme,
  {
    bg: string;
    spine: string;
    border: string;
    accent: string;
    text: string;
    subtext: string;
  }
> = {
  emerald: {
    bg: '#144536',
    spine: '#0B2B21',
    border: '#C9A45C',
    accent: '#E3C788',
    text: '#FAF8F2',
    subtext: '#CFE0D9',
  },
  burgundy: {
    bg: '#5B1F29',
    spine: '#3D1219',
    border: '#D4B06A',
    accent: '#EAD098',
    text: '#FCF9F4',
    subtext: '#EAD5D8',
  },
  navy: {
    bg: '#1A2D42',
    spine: '#101D2B',
    border: '#C8A866',
    accent: '#E5CE9A',
    text: '#F9F8F4',
    subtext: '#CBD7E4',
  },
  parchment: {
    bg: '#F3EDE0',
    spine: '#DED5C1',
    border: '#8E6D2F',
    accent: '#144536',
    text: '#1C2420',
    subtext: '#525E57',
  },
  ochre: {
    bg: '#7A5424',
    spine: '#543815',
    border: '#E9CF95',
    accent: '#F6E6BE',
    text: '#FFFDF8',
    subtext: '#EFE0C6',
  },
  sage: {
    bg: '#3B594B',
    spine: '#273D33',
    border: '#D7C397',
    accent: '#EDE1C4',
    text: '#FAF9F6',
    subtext: '#D3E1DA',
  },
  terracotta: {
    bg: '#7B3C2B',
    spine: '#56271A',
    border: '#E2BA7B',
    accent: '#F2D8AC',
    text: '#FCF9F5',
    subtext: '#EBD3CA',
  },
  charcoal: {
    bg: '#232826',
    spine: '#151817',
    border: '#C8A760',
    accent: '#E3CA90',
    text: '#F8F7F4',
    subtext: '#C7CECA',
  },
};

const THEME_KEYS: CoverTheme[] = [
  'emerald',
  'burgundy',
  'navy',
  'parchment',
  'ochre',
  'sage',
  'terracotta',
  'charcoal',
];

function getDeterministicTheme(seed: string): CoverTheme {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return THEME_KEYS[hash % THEME_KEYS.length] || 'emerald';
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({
  book,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [book.imageUrl]);

  const resolvedTheme =
    book.coverTheme || getDeterministicTheme(book.id || book.title);
  const palette = THEME_PALETTES[resolvedTheme] || THEME_PALETTES.emerald;
  const isCompact = size === 'sm';
  const isLarge = size === 'lg';

  if (book.imageUrl && !imgError) {
    return (
      <div
        className={`relative select-none overflow-hidden rounded-[4px] bg-[#F7F4EC] shadow-[0_8px_20px_-6px_rgba(20,30,25,0.22)] ${className}`}
        style={{ aspectRatio: '3 / 4' }}
      >
        <img
          src={book.imageUrl}
          alt={book.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative select-none overflow-hidden rounded-[4px] shadow-[0_8px_20px_-6px_rgba(20,30,25,0.22)] ${className}`}
      style={{
        backgroundColor: palette.bg,
        aspectRatio: '3 / 4',
      }}
    >
      {/* Book Spine Edge */}
      <div
        className="absolute inset-y-0 left-0 w-[8%]"
        style={{
          background: `linear-gradient(90deg, ${palette.spine} 0%, rgba(0,0,0,0.22) 65%, rgba(255,255,255,0.08) 100%)`,
        }}
      />

      {/* Subtle Paper & Cloth Texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 20%, #ffffff 0%, transparent 60%)',
        }}
      />

      {/* Geometric Ornamental Frame */}
      <svg
        viewBox="0 0 300 400"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <rect
          x="26"
          y="16"
          width="256"
          height="368"
          fill="none"
          stroke={palette.border}
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <rect
          x="32"
          y="22"
          width="244"
          height="356"
          fill="none"
          stroke={palette.border}
          strokeWidth="0.6"
          strokeOpacity="0.4"
        />
        {/* Top Arch Medallion */}
        <path
          d="M 110 46 Q 154 24 198 46"
          fill="none"
          stroke={palette.border}
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        {/* Subtle 8-point Geometric Rosette */}
        <g transform="translate(154, 82)" opacity="0.55">
          <rect
            x="-12"
            y="-12"
            width="24"
            height="24"
            fill="none"
            stroke={palette.border}
            strokeWidth="1"
          />
          <rect
            x="-12"
            y="-12"
            width="24"
            height="24"
            fill="none"
            stroke={palette.border}
            strokeWidth="1"
            transform="rotate(45)"
          />
          <circle cx="0" cy="0" r="3" fill={palette.border} />
        </g>
      </svg>

      {/* Cover Typography */}
      <div
        className={`relative z-10 flex h-full flex-col justify-between ${
          isCompact ? 'pl-5 pr-3 py-3' : isLarge ? 'pl-10 pr-6 py-8' : 'pl-7 pr-4 py-5'
        }`}
      >
        {/* Top Space for Medallion */}
        <div className={isCompact ? 'h-5' : isLarge ? 'h-16' : 'h-10'} />

        {/* Center Title Block */}
        <div className="my-auto text-center">
          {book.arabicSubtitle && (
            <p
              className={`font-arabic mb-1.5 leading-snug ${
                isCompact ? 'text-xs' : isLarge ? 'text-xl' : 'text-sm'
              }`}
              style={{ color: palette.accent }}
              dir="rtl"
              lang="ar"
            >
              {book.arabicSubtitle}
            </p>
          )}

          {book.urduTitle ? (
            <>
              <p
                className={`font-urdu mb-1 text-center ${
                  isCompact ? 'text-xs' : isLarge ? 'text-2xl' : 'text-base'
                }`}
                style={{ color: palette.text }}
                dir="rtl"
                lang="ur"
              >
                {book.urduTitle}
              </p>
              <h4
                className={`font-heading font-semibold leading-tight tracking-tight ${
                  isCompact
                    ? 'text-[10px] line-clamp-2'
                    : isLarge
                      ? 'text-lg'
                      : 'text-xs line-clamp-2'
                }`}
                style={{ color: palette.subtext }}
              >
                {book.title}
              </h4>
            </>
          ) : (
            <h4
              className={`font-heading font-semibold leading-snug tracking-tight text-balance ${
                isCompact
                  ? 'text-[11px] line-clamp-3'
                  : isLarge
                    ? 'text-2xl'
                    : 'text-sm sm:text-[15px] line-clamp-3'
              }`}
              style={{ color: palette.text }}
            >
              {book.title}
            </h4>
          )}

          <div
            className="mx-auto my-2 h-px w-10 opacity-45"
            style={{ backgroundColor: palette.border }}
          />

          <p
            className={`font-body font-medium ${
              isCompact
                ? 'text-[9px] line-clamp-1'
                : isLarge
                  ? 'text-sm'
                  : 'text-[11px] line-clamp-1'
            }`}
            style={{ color: palette.subtext }}
          >
            {book.author}
          </p>
        </div>

        {/* Bottom Publisher Seal */}
        <div className="text-center">
          <p
            className={`font-body tracking-[0.14em] uppercase opacity-80 ${
              isCompact ? 'text-[7px]' : isLarge ? 'text-[11px]' : 'text-[9px]'
            }`}
            style={{ color: palette.accent }}
          >
            {book.publisher}
          </p>
        </div>
      </div>
    </div>
  );
};
