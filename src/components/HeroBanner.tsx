import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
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

export const HeroBanner: React.FC<HeroBannerProps> = ({ onNavigate }) => {
  return (
    <section
      aria-label="Ilm Book Store Hero Banner"
      className="relative w-full overflow-hidden bg-[#E2DFD7] border-b border-[#E5E7EB]"
    >
      {/* Tablet & Desktop Full-Bleed Right-Anchored Book Showcase */}
      <div className="hidden md:block pointer-events-none select-none absolute inset-y-0 right-0 md:w-[58%] lg:w-[60%] xl:w-[60%] 2xl:w-[58%] overflow-hidden">
        <img
          src="/images/hero/hero-showcase.jpg"
          alt="Curated collection of authentic Islamic hardcover books with indoor plant"
          loading="eager"
          className="h-full w-full object-cover object-right-bottom"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #E2DFD7 0%, #E2DFD7 6%, rgba(226, 223, 215, 0.88) 22%, rgba(226, 223, 215, 0) 46%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(226, 223, 215, 0.55) 0%, rgba(226, 223, 215, 0) 100%)',
          }}
        />
      </div>

      {/* Full-Width Spacious Stage */}
      <div className="relative z-10 mx-auto w-full max-w-[1360px] px-4 sm:px-8 lg:px-12 xl:px-14 md:h-[396px] lg:h-[440px] xl:h-[496px] 2xl:h-[516px] flex flex-col md:flex-row md:items-center">
        {/* Left Text & CTA Block */}
        <div className="w-full md:w-[49%] lg:w-[47%] xl:w-[46%] lg:max-w-[540px] pt-6 pb-4 md:py-0">
          <div className="flex items-center gap-3">
            <span className="text-[11px] sm:text-[11.5px] font-semibold tracking-[0.14em] uppercase text-[#4B5563]">
              ISLAMIC BOOKS FOR A BETTER LIFE
            </span>
            <span aria-hidden="true" className="w-9 h-[1px] bg-[#C2A463]" />
          </div>

          <h1 className="mt-3 text-[32px] sm:text-[38px] md:text-[38px] lg:text-[48px] xl:text-[52px] font-bold text-[#111827] leading-[1.07] tracking-[-0.025em]">
            Explore Authentic
            <br />
            Islamic Books
          </h1>

          <p className="mt-3.5 text-[14.5px] sm:text-[15.5px] lg:text-[16.5px] text-[#374151] leading-[1.6] max-w-[490px]">
            A curated collection of books on the Qur&rsquo;an, Hadith, Seerah, Islamic history,
            spirituality and more.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters: { language: 'All', category: 'All', categoryId: 'All' },
                })
              }
              className="h-10 sm:h-11 px-5 sm:px-6 rounded-[6px] bg-[#064E3B] hover:bg-[#053B2D] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>Explore All Books</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>

            <a
              href="#shop-by-category"
              className="h-10 sm:h-11 px-5 sm:px-6 rounded-[6px] bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] text-[#111827] text-[13.5px] font-semibold inline-flex items-center justify-center transition-colors whitespace-nowrap"
            >
              Browse Collections
            </a>
          </div>
        </div>

        {/* Mobile Full-Bleed Book Showcase (Targeting 420–480px Total Mobile Hero Height) */}
        <div className="md:hidden -mx-4 sm:-mx-8 relative overflow-hidden">
          <img
            src="/images/hero/hero-showcase.jpg"
            alt="Curated collection of authentic Islamic hardcover books"
            loading="eager"
            className="block w-full h-[228px] sm:h-[250px] object-cover object-[76%_bottom]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-10"
            style={{
              background:
                'linear-gradient(180deg, #E2DFD7 0%, rgba(226, 223, 215, 0) 100%)',
            }}
          />
        </div>
      </div>
    </section>
  );
};
