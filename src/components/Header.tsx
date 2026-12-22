import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { resolveStoreCategories } from '../services/supabaseCatalogService';
import type { AppPage, Book, CatalogFilters, Category, StoreConfig } from '../types';
import { BookCoverArt } from './BookCoverArt';

interface HeaderProps {
  books: Book[];
  categories: Category[];
  catalogLoading?: boolean;
  storeConfig: StoreConfig;
  cartCount: number;
  wishlistCount: number;
  userEmail?: string | null;
  isAdmin: boolean;
  activePage: AppPage;
  isNewArrivalsActive?: boolean;
  onNavigate: (page: AppPage, opts?: { bookId?: string; filters?: Partial<CatalogFilters> }) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  books,
  categories,
  catalogLoading = false,
  storeConfig,
  cartCount,
  wishlistCount,
  userEmail,
  isAdmin,
  activePage,
  isNewArrivalsActive = false,
  onNavigate,
  onOpenCart,
}) => {
  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownTimerRef = useRef<number | null>(null);
  const logoClickRef = useRef<{ count: number; lastClickAt: number }>({
    count: 0,
    lastClickAt: 0,
  });

  const handleLogoClick = () => {
    const now = Date.now();
    const { count, lastClickAt } = logoClickRef.current;
    const nextCount = now - lastClickAt <= 700 ? count + 1 : 1;

    if (nextCount >= 3) {
      logoClickRef.current = { count: 0, lastClickAt: 0 };
      onNavigate(isAdmin ? 'admin' : 'admin-login');
      return;
    }

    logoClickRef.current = { count: nextCount, lastClickAt: now };
    onNavigate('home');
  };

  const navCategories = useMemo(
    () => resolveStoreCategories(categories),
    [categories],
  );

  const visibleAnnouncements = useMemo(() => {
    const filtered = storeConfig.announcements.filter((msg) =>
      storeConfig.codEnabled ? true : !msg.toLowerCase().includes('cash on delivery'),
    );
    return filtered.length > 0 ? filtered : ['Delivery Across India — Authentic Islamic Books'];
  }, [storeConfig.announcements, storeConfig.codEnabled]);

  useEffect(() => {
    if (visibleAnnouncements.length <= 1) return;
    const timer = window.setInterval(() => {
      setAnnouncementIndex((prev) => (prev + 1) % visibleAnnouncements.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [visibleAnnouncements.length]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return books.slice(0, 5);
    return books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.urduTitle && b.urduTitle.includes(searchQuery.trim())) ||
          (b.arabicSubtitle && b.arabicSubtitle.includes(searchQuery.trim())) ||
          b.author.toLowerCase().includes(q) ||
          b.publisher.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.language.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [books, searchQuery]);

  const handleOpenCategories = () => {
    if (dropdownTimerRef.current) window.clearTimeout(dropdownTimerRef.current);
    setCategoriesOpen(true);
  };

  const handleCloseCategories = () => {
    dropdownTimerRef.current = window.setTimeout(() => {
      setCategoriesOpen(false);
    }, 150);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    onNavigate('catalog', { filters: { search: searchQuery.trim() } });
  };

  const currentAnnouncement =
    visibleAnnouncements[announcementIndex % visibleAnnouncements.length];

  const isPublishersAuthorsActive =
    activePage === 'publishers-authors' ||
    activePage === 'publishers' ||
    activePage === 'authors';

  const isCategoriesActive = activePage === 'catalog' && !isNewArrivalsActive;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E4DFD5]">
      {/* Slim Dismissible Announcement Bar */}
      {showAnnouncement && (
        <div className="bg-[#144536] text-[#F7F4EC] h-9 px-4 flex items-center justify-between text-xs font-body">
          <button
            type="button"
            onClick={() =>
              setAnnouncementIndex(
                (prev) => (prev - 1 + visibleAnnouncements.length) % visibleAnnouncements.length,
              )
            }
            aria-label="Previous announcement"
            className="p-1 text-[#CFE0D9] hover:text-white transition-colors hidden sm:inline-flex"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <p className="mx-auto truncate text-center font-medium tracking-wide px-2">
            {currentAnnouncement}
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setAnnouncementIndex((prev) => (prev + 1) % visibleAnnouncements.length)
              }
              aria-label="Next announcement"
              className="p-1 text-[#CFE0D9] hover:text-white transition-colors hidden sm:inline-flex"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Dismiss announcement bar"
              className="p-1 text-[#CFE0D9] hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Navigation Bar */}
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Left: Mobile Menu Button + Brand Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 -ml-2 text-[#1C2420] hover:text-[#144536]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#144536] rounded-sm"
          >
            {/* Geometric Mihrab + Open Book Mark */}
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="32" height="32" rx="4" fill="#144536" />
              <path
                d="M8 23V12.5C8 9.2 12 6.8 16 5.5C20 6.8 24 9.2 24 12.5V23"
                stroke="#D9BC7A"
                strokeWidth="1.4"
              />
              <path
                d="M11 21V13.8C12.8 13.8 14.6 14.4 16 15.6C17.4 14.4 19.2 13.8 21 13.8V21C19.2 21 17.4 21.5 16 22.5C14.6 21.5 12.8 21 11 21Z"
                stroke="#FAF9F6"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <line x1="16" y1="15.6" x2="16" y2="22.5" stroke="#FAF9F6" strokeWidth="1.2" />
            </svg>
            <span className="font-heading text-xl font-bold tracking-tight text-[#1C2420] whitespace-nowrap">
              Ilm Book Store
            </span>
          </button>
        </div>

        {/* Center: Primary Five-Item Bookstore Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-8 text-[14px] font-medium text-[#37413C]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'home'
                ? 'border-[#144536] text-[#144536] font-semibold'
                : 'border-transparent hover:text-[#144536] hover:border-[#C9A45C]'
            }`}
          >
            Home
          </button>

          {/* Categories Dropdown */}
          <div
            className="relative"
            onMouseEnter={handleOpenCategories}
            onMouseLeave={handleCloseCategories}
          >
            <button
              type="button"
              aria-expanded={categoriesOpen}
              aria-haspopup="menu"
              onClick={() => setCategoriesOpen((prev) => !prev)}
              className={`py-1 flex items-center gap-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isCategoriesActive
                  ? 'border-[#144536] text-[#144536] font-semibold'
                  : 'border-transparent hover:text-[#144536] hover:border-[#C9A45C]'
              }`}
            >
              <span>Categories</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {categoriesOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-64 bg-white border border-[#E4DFD5] rounded-md shadow-lg p-3 z-50"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E7872] px-2 pb-2 border-b border-[#F0ECE3]">
                  Book Categories
                </p>
                <div className="mt-2 grid grid-cols-1 gap-0.5">
                  {navCategories.map((cat) => (
                    <button
                      key={cat.id}
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setCategoriesOpen(false);
                        onNavigate('catalog', {
                          filters: {
                            language: 'All',
                            category: cat.name,
                            categoryId: cat.dbId || 'All',
                          },
                        });
                      }}
                      className="text-left px-2 py-1.5 text-sm text-[#1C2420] hover:bg-[#F5F2EB] hover:text-[#144536] rounded-sm transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('catalog', { filters: { newArrivalsOnly: true } })}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              isNewArrivalsActive
                ? 'border-[#144536] text-[#144536] font-semibold'
                : 'border-transparent hover:text-[#144536] hover:border-[#C9A45C]'
            }`}
          >
            New Arrivals
          </button>

          <button
            type="button"
            onClick={() => onNavigate('publishers-authors')}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              isPublishersAuthorsActive
                ? 'border-[#144536] text-[#144536] font-semibold'
                : 'border-transparent hover:text-[#144536] hover:border-[#C9A45C]'
            }`}
          >
            Publishers &amp; Authors
          </button>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'contact'
                ? 'border-[#144536] text-[#144536] font-semibold'
                : 'border-transparent hover:text-[#144536] hover:border-[#C9A45C]'
            }`}
          >
            Contact Us
          </button>
        </nav>

        {/* Right: Search, Account, Wishlist, Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search books, authors, publishers"
            className="flex h-10 items-center gap-2 px-2.5 sm:px-3 rounded-sm border border-[#DCD6C9] bg-white text-xs text-[#525E57] hover:border-[#144536] hover:text-[#144536] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span className="hidden xl:inline whitespace-nowrap">Search books...</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(isAdmin ? 'admin' : 'account')}
            aria-label="Account and orders"
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign in / Account'}
            className={`flex h-10 w-10 items-center justify-center rounded-sm transition-colors cursor-pointer ${
              activePage === 'account' || activePage === 'admin'
                ? 'bg-[#EAE5DA] text-[#144536]'
                : 'text-[#1C2420] hover:bg-[#EAE5DA]'
            }`}
          >
            <User className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            aria-label={`Wishlist (${wishlistCount} items)`}
            className={`relative flex h-10 w-10 items-center justify-center rounded-sm transition-colors cursor-pointer ${
              activePage === 'wishlist'
                ? 'bg-[#EAE5DA] text-[#144536]'
                : 'text-[#1C2420] hover:bg-[#EAE5DA]'
            }`}
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#144536] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping Cart (${cartCount} items)`}
            className="relative flex h-10 items-center gap-1.5 px-2.5 sm:px-3 rounded-sm bg-[#144536] text-white hover:bg-[#0E3328] transition-colors cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
              Cart ({cartCount})
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar with Bilingual Suggestions */}
      {searchOpen && (
        <div className="border-t border-[#E4DFD5] bg-white shadow-md">
          <div className="mx-auto max-w-[1000px] px-4 sm:px-6 py-4">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E7872]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, author, publisher, category, or اردو..."
                  className="w-full h-11 pl-10 pr-4 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm text-[#1C2420] placeholder:text-[#6E7872] focus:outline-none focus:border-[#144536]"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] whitespace-nowrap cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="h-11 w-11 flex items-center justify-center text-[#525E57] hover:text-[#1C2420]"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            {/* Quick Suggestion Chips + Matching Results */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#525E57]">
              <span>Popular searches:</span>
              {['The Clear Quran', 'Seerah', 'Imam al-Ghazali', 'سیرت', 'Kids', 'Kube Publishing'].map(
                (term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchQuery(term)}
                    className="px-2.5 py-1 bg-[#F2EFE9] hover:bg-[#E4DFD5] text-[#1C2420] rounded-sm transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ),
              )}
            </div>

            {catalogLoading ? (
              <div className="mt-4 pt-3 border-t border-[#F0ECE3] text-xs text-[#525E57]">
                Loading books from catalog...
              </div>
            ) : searchResults.length > 0 ? (
              <div className="mt-4 pt-3 border-t border-[#F0ECE3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.map((book) => (
                  <button
                    key={book.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      onNavigate('book', { bookId: book.id });
                    }}
                    className="flex items-center gap-3 p-2 rounded-sm hover:bg-[#FAF9F6] border border-transparent hover:border-[#E4DFD5] text-left transition-colors cursor-pointer"
                  >
                    <div className="w-11 shrink-0">
                      <BookCoverArt book={book} size="sm" />
                    </div>
                    <div className="min-w-0">
                      {book.urduTitle && (
                        <p className="font-urdu text-xs text-[#144536] truncate" dir="rtl">
                          {book.urduTitle}
                        </p>
                      )}
                      <p className="text-xs font-semibold text-[#1C2420] truncate">
                        {book.title}
                      </p>
                      <p className="text-[11px] text-[#525E57] truncate">
                        {book.author} · ₹{book.price.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-4 pt-3 border-t border-[#F0ECE3] text-xs text-[#525E57]">
                {books.length === 0
                  ? 'No active books are published in the catalog yet.'
                  : 'No books match your search query.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E4DFD5] bg-white px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('home');
            }}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-sm ${
              activePage === 'home'
                ? 'bg-[#F5F2EB] text-[#144536] font-semibold'
                : 'text-[#1C2420] hover:bg-[#F5F2EB]'
            }`}
          >
            Home
          </button>

          <div>
            <button
              type="button"
              onClick={() => setMobileCategoriesOpen((prev) => !prev)}
              aria-expanded={mobileCategoriesOpen}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-sm ${
                isCategoriesActive
                  ? 'bg-[#F5F2EB] text-[#144536] font-semibold'
                  : 'text-[#1C2420] hover:bg-[#F5F2EB]'
              }`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  mobileCategoriesOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {mobileCategoriesOpen && (
              <div className="pl-4 pr-2 py-1 space-y-0.5">
                {navCategories.map((cat) => (
                  <button
                    key={`mobile-cat-${cat.id}`}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('catalog', {
                        filters: {
                          language: 'All',
                          category: cat.name,
                          categoryId: cat.dbId || 'All',
                        },
                      });
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-[#1C2420] hover:bg-[#F5F2EB] rounded-sm"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('catalog', { filters: { newArrivalsOnly: true } });
            }}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-sm ${
              isNewArrivalsActive
                ? 'bg-[#F5F2EB] text-[#144536] font-semibold'
                : 'text-[#1C2420] hover:bg-[#F5F2EB]'
            }`}
          >
            New Arrivals
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('publishers-authors');
            }}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-sm ${
              isPublishersAuthorsActive
                ? 'bg-[#F5F2EB] text-[#144536] font-semibold'
                : 'text-[#1C2420] hover:bg-[#F5F2EB]'
            }`}
          >
            Publishers &amp; Authors
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('contact');
            }}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-sm ${
              activePage === 'contact'
                ? 'bg-[#F5F2EB] text-[#144536] font-semibold'
                : 'text-[#1C2420] hover:bg-[#F5F2EB]'
            }`}
          >
            Contact Us
          </button>
        </div>
      )}
    </header>
  );
};
