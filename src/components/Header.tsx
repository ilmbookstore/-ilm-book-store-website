import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingCart,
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
  showAnnouncement?: boolean;
  onDismissAnnouncement?: () => void;
  onNavigate: (page: AppPage, opts?: { bookId?: string; filters?: Partial<CatalogFilters> }) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  books,
  categories,
  catalogLoading = false,
  storeConfig: _storeConfig,
  cartCount,
  wishlistCount,
  userEmail,
  isAdmin,
  activePage,
  isNewArrivalsActive = false,
  showAnnouncement: controlledShowAnnouncement,
  onDismissAnnouncement,
  onNavigate,
  onOpenCart,
}) => {
  const [localShowAnnouncement, setLocalShowAnnouncement] = useState(true);
  const showAnnouncement = controlledShowAnnouncement ?? localShowAnnouncement;
  const handleDismissAnnouncement = () => {
    if (onDismissAnnouncement) {
      onDismissAnnouncement();
    } else {
      setLocalShowAnnouncement(false);
    }
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const dropdownTimerRef = useRef<number | null>(null);
  const searchBlurTimerRef = useRef<number | null>(null);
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

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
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
    setSearchFocused(false);
    setMobileSearchOpen(false);
    onNavigate('catalog', { filters: { search: searchQuery.trim() } });
  };

  const isCategoriesActive = activePage === 'catalog' && !isNewArrivalsActive;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
      {/* Slim Announcement Bar shown only on inner pages so homepage matches reference navbar */}
      {showAnnouncement && activePage !== 'home' && (
        <div className="relative bg-[#064E3B] text-white min-h-8 py-1.5 px-9 flex items-center justify-center text-[11px] sm:text-xs">
          <p className="text-center font-medium tracking-wide leading-snug">
            Authentic Islamic Books · Free Shipping on Orders Above ₹750
          </p>
          <button
            type="button"
            onClick={handleDismissAnnouncement}
            aria-label="Dismiss announcement bar"
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-1 text-emerald-100 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Compact Navigation Bar (Aligned to 1220px container) */}
      <div className="mx-auto max-w-[1220px] px-3 sm:px-6 h-14 sm:h-[62px] flex items-center gap-2 sm:gap-3 lg:gap-6">
        {/* Left: Mobile Menu Button + Logo & Brand Name */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 mr-auto lg:mr-0 lg:shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-1.5 -ml-1 text-[#111827] hover:text-[#064E3B] shrink-0"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064E3B] rounded-sm"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="w-6 h-6 sm:w-7 sm:h-7 shrink-0"
            >
              <rect width="32" height="32" rx="6" fill="#064E3B" />
              <path
                d="M8 23V12.5C8 9.2 12 6.8 16 5.5C20 6.8 24 9.2 24 12.5V23"
                stroke="#D9BC7A"
                strokeWidth="1.4"
              />
              <path
                d="M11 21V13.8C12.8 13.8 14.6 14.4 16 15.6C17.4 14.4 19.2 13.8 21 13.8V21C19.2 21 17.4 21.5 16 22.5C14.6 21.5 12.8 21 11 21Z"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <line x1="16" y1="15.6" x2="16" y2="22.5" stroke="#FFFFFF" strokeWidth="1.2" />
            </svg>
            <span className="text-[14.5px] sm:text-[17px] font-bold tracking-tight text-[#111827] whitespace-nowrap truncate">
              ILM Book Store
            </span>
          </button>
        </div>

        {/* Center/Left: Exact Six-Item Navigation Matching Reference */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-6 ml-4 mr-auto text-[13px] font-medium text-[#374151]"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'home'
                ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                : 'border-transparent hover:text-[#064E3B]'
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
              className={`py-1.5 flex items-center gap-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isCategoriesActive
                  ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                  : 'border-transparent hover:text-[#064E3B]'
              }`}
            >
              <span>Categories</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {categoriesOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1 w-60 bg-white border border-[#E5E7EB] rounded-lg shadow-lg p-2.5 z-50"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] px-2 pb-1.5 border-b border-[#F3F4F6]">
                  Book Categories
                </p>
                <div className="mt-1.5 grid grid-cols-1 gap-0.5">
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
                      className="text-left px-2.5 py-1.5 text-[13px] text-[#111827] hover:bg-[#EAF4EE] hover:text-[#064E3B] rounded-md transition-colors cursor-pointer"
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
            className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              isNewArrivalsActive
                ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                : 'border-transparent hover:text-[#064E3B]'
            }`}
          >
            New Arrivals
          </button>

          <button
            type="button"
            onClick={() => onNavigate('best-sellers')}
            className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'best-sellers'
                ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                : 'border-transparent hover:text-[#064E3B]'
            }`}
          >
            Best Sellers
          </button>

          <button
            type="button"
            onClick={() => onNavigate('publishers')}
            className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'publishers' || activePage === 'publishers-authors'
                ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                : 'border-transparent hover:text-[#064E3B]'
            }`}
          >
            Publishers
          </button>

          <button
            type="button"
            onClick={() => onNavigate('authors')}
            className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              activePage === 'authors'
                ? 'border-[#064E3B] text-[#064E3B] font-semibold'
                : 'border-transparent hover:text-[#064E3B]'
            }`}
          >
            Authors
          </button>
        </nav>

        {/* Right: Search Input Pill + Account + Wishlist + Cart */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {/* Desktop/Tablet Inline Search Pill */}
          <div className="relative hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#6B7280]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (searchBlurTimerRef.current) window.clearTimeout(searchBlurTimerRef.current);
                  setSearchFocused(true);
                }}
                onBlur={() => {
                  searchBlurTimerRef.current = window.setTimeout(() => setSearchFocused(false), 180);
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books..."
                aria-label="Search books"
                className="h-9 w-[190px] lg:w-[215px] xl:w-[236px] pl-8.5 pr-3 rounded-full bg-[#F9FAFB] border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#064E3B] focus:bg-white transition-colors"
              />
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 top-full mt-1.5 w-80 bg-white border border-[#E5E7EB] rounded-lg shadow-lg p-2.5 z-50">
                {catalogLoading ? (
                  <p className="text-xs text-[#6B7280] p-2">Loading books...</p>
                ) : searchResults.length > 0 ? (
                  <div className="space-y-1">
                    {searchResults.map((book) => (
                      <button
                        key={book.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setSearchFocused(false);
                          onNavigate('book', { bookId: book.id });
                        }}
                        className="w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-[#F8FAF7] text-left cursor-pointer"
                      >
                        <div className="w-9 shrink-0">
                          <BookCoverArt book={book} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111827] truncate">
                            {book.title}
                          </p>
                          <p className="text-[11px] text-[#6B7280] truncate">
                            {book.author} · ₹{book.price.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B7280] p-2">No books match your search.</p>
                )}
              </div>
            )}
          </div>

          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Search books"
            className="md:hidden flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[#374151] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <Search className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
          </button>

          {/* Account Icon */}
          <button
            type="button"
            onClick={() => onNavigate(isAdmin ? 'admin' : 'account')}
            aria-label="Account and orders"
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign in / Account'}
            className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
              activePage === 'account' || activePage === 'admin'
                ? 'bg-[#EAF4EE] text-[#064E3B]'
                : 'text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <User className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px] stroke-[1.8]" />
          </button>

          {/* Wishlist Icon */}
          <button
            type="button"
            onClick={() => onNavigate('wishlist')}
            aria-label={`Wishlist (${wishlistCount} items)`}
            className={`relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
              activePage === 'wishlist'
                ? 'bg-[#EAF4EE] text-[#064E3B]'
                : 'text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <Heart className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px] stroke-[1.8]" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#064E3B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Icon with Count Badge */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping Cart (${cartCount} items)`}
            className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[#374151] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <ShoppingCart className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px] stroke-[1.8]" />
            <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#064E3B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Expandable Search Input */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books..."
                className="w-full h-9 pl-9 pr-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-full text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#064E3B]"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-4 bg-[#064E3B] text-white text-xs font-semibold rounded-full cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('home');
            }}
            className={`w-full text-left px-3 py-2 text-sm font-medium rounded-md ${
              activePage === 'home'
                ? 'bg-[#EAF4EE] text-[#064E3B] font-semibold'
                : 'text-[#111827] hover:bg-[#F3F4F6]'
            }`}
          >
            Home
          </button>

          <div>
            <button
              type="button"
              onClick={() => setMobileCategoriesOpen((prev) => !prev)}
              aria-expanded={mobileCategoriesOpen}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md ${
                isCategoriesActive
                  ? 'bg-[#EAF4EE] text-[#064E3B] font-semibold'
                  : 'text-[#111827] hover:bg-[#F3F4F6]'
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
                    className="w-full text-left px-3 py-1.5 text-sm text-[#374151] hover:bg-[#F3F4F6] rounded-md"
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
            className="w-full text-left px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] rounded-md"
          >
            New Arrivals
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('best-sellers');
            }}
            className={`w-full text-left px-3 py-2 text-sm font-medium rounded-md ${
              activePage === 'best-sellers'
                ? 'bg-[#EAF4EE] text-[#064E3B] font-semibold'
                : 'text-[#111827] hover:bg-[#F3F4F6]'
            }`}
          >
            Best Sellers
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('publishers');
            }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] rounded-md"
          >
            Publishers
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('authors');
            }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6] rounded-md"
          >
            Authors
          </button>
        </div>
      )}
    </header>
  );
};
