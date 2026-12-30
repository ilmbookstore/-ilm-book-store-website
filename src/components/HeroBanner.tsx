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
      className="relative w-full overflow-hidden bg-[#E5E2DA] border-b border-[#E5E7EB]"
    >
      {/* Desktop Seamless Right-Anchored Studio Photography (Preserves Full Books & Shelf) */}
      <div className="hidden lg:block pointer-events-none select-none absolute inset-y-0 right-0 w-[62%] xl:w-[58%] overflow-hidden">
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
              'linear-gradient(90deg, #E5E2DA 0%, rgba(229, 226, 218, 0.88) 14%, rgba(229, 226, 218, 0) 36%)',
          }}
        />
      </div>

      {/* Centered 1220px Container Matching Reference Proportions */}
      <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6 lg:h-[380px] xl:h-[396px] flex flex-col lg:flex-row lg:items-center">
        {/* Left Text & CTA Column */}
        <div className="w-full lg:w-[49%] py-8 sm:py-10 lg:py-0">
          <div className="flex items-center gap-3">
            <span className="text-[10.5px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4B5563]">
              ISLAMIC BOOKS FOR A BETTER LIFE
            </span>
            <span aria-hidden="true" className="w-9 h-[1px] bg-[#C2A463]" />
          </div>

          <h1 className="mt-2.5 text-[34px] sm:text-[42px] lg:text-[45px] font-bold text-[#111827] leading-[1.09] tracking-[-0.025em]">
            Explore Authentic
            <br />
            Islamic Books
          </h1>

          <p className="mt-3 text-[14.5px] sm:text-[15px] text-[#4B5563] leading-[1.55] max-w-[395px]">
            A curated collection of books on the Qur&rsquo;an, Hadith, Seerah, Islamic history,
            spirituality and more.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onNavigate('catalog', {
                  filters: { language: 'All', category: 'All', categoryId: 'All' },
                })
              }
              className="h-10 px-5 rounded-[6px] bg-[#064E3B] hover:bg-[#053B2D] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>Explore All Books</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>

            <a
              href="#shop-by-category"
              className="h-10 px-5 rounded-[6px] bg-white hover:bg-[#F9FAFB] border border-[#D1D5DB] text-[#111827] text-[13px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              Browse Collections
            </a>
          </div>
        </div>

        {/* Mobile/Tablet Book Photography Stacked Cleanly Below Text */}
        <div className="lg:hidden -mx-4 sm:-mx-6 overflow-hidden border-t border-[#E5E7EB]">
          <img
            src="/images/hero/hero-showcase.jpg"
            alt="Curated collection of authentic Islamic hardcover books"
            className="block w-full aspect-[16/10] object-cover object-right"
          />
        </div>
      </div>
    </section>
  );
};
