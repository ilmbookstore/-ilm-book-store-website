import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import type { AppPage, Book, CatalogFilters, Review, StoreConfig } from '../types';
import { BookCard } from '../components/BookCard';
import { BookCoverArt } from '../components/BookCoverArt';

interface BookDetailPageProps {
  book: Book | undefined;
  books: Book[];
  reviews: Review[];
  storeConfig: StoreConfig;
  wishlistIds: string[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onSubmitReview: (payload: {
    bookId: string;
    rating: number;
    title: string;
    comment: string;
    city: string;
  }) => Promise<void>;
  onNavigate: (
    page: AppPage,
    opts?: { bookId?: string; filters?: Partial<CatalogFilters> },
  ) => void;
}

export const BookDetailPage: React.FC<BookDetailPageProps> = ({
  book,
  books,
  reviews,
  storeConfig,
  wishlistIds,
  loading = false,
  error = null,
  onRetry,
  isSignedIn,
  onSignIn,
  onToggleWishlist,
  onAddToCart,
  onSubmitReview,
  onNavigate,
}) => {
  const [qty, setQty] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    setQty(1);
    setAddedNotice(false);
    setRevSuccess(false);
  }, [book?.id]);

  // Review form state
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revBusy, setRevBusy] = useState(false);
  const [revSuccess, setRevSuccess] = useState(false);

  const bookReviews = useMemo(
    () => (book ? reviews.filter((r) => r.bookId === book.id) : []),
    [book, reviews],
  );

  const relatedBooks = useMemo(() => {
    if (!book) return [];
    return books
      .filter(
        (b) =>
          b.id !== book.id &&
          ((book.categoryId && b.categoryId === book.categoryId) ||
            b.category === book.category ||
            b.language === book.language),
      )
      .slice(0, 4);
  }, [book, books]);

  if (loading && !book) {
    return (
      <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 lg:py-12" aria-busy="true">
        <div className="h-4 w-28 bg-[#EAE5DA] rounded-sm mb-6 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start animate-pulse">
          <div className="lg:col-span-5 bg-[#F2EFE9] border border-[#E4DFD5] rounded-md h-[440px]" />
          <div className="lg:col-span-7 space-y-5">
            <div className="h-4 w-40 bg-[#EAE5DA] rounded-sm" />
            <div className="h-10 w-3/4 bg-[#EAE5DA] rounded-sm" />
            <div className="h-4 w-48 bg-[#EAE5DA] rounded-sm" />
            <div className="h-40 w-full bg-white border border-[#E4DFD5] rounded-md" />
            <div className="h-24 w-full bg-[#EAE5DA] rounded-sm" />
          </div>
        </div>
      </main>
    );
  }

  if (error && !book) {
    return (
      <main className="mx-auto max-w-[1000px] px-4 py-16 text-center">
        <div className="bg-[#FDF2F2] border border-[#E8B8B8] rounded-md p-8 max-w-lg mx-auto">
          <AlertCircle className="h-8 w-8 text-[#8C2D2D] mx-auto mb-3" />
          <h1 className="font-heading text-2xl font-bold text-[#1C2420]">
            Unable to load book details
          </h1>
          <p className="mt-2 text-sm text-[#8C2D2D]">{error}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="h-10 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm cursor-pointer"
              >
                Try Again
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="h-10 px-5 bg-white border border-[#D8D1C4] text-[#1C2420] text-sm font-semibold rounded-sm cursor-pointer"
            >
              Return to Catalog
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!book) {
    return (
      <main className="mx-auto max-w-[1000px] px-4 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold text-[#1C2420]">Book not found</h1>
        <p className="mt-2 text-sm text-[#525E57]">
          This book may no longer be active or available in the catalog.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="mt-4 h-10 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm cursor-pointer"
        >
          Return to Catalog
        </button>
      </main>
    );
  }

  const displayRatingAvg =
    bookReviews.length > 0
      ? bookReviews.reduce((sum, r) => sum + r.rating, 0) / bookReviews.length
      : book.ratingAvg;
  const displayRatingCount = bookReviews.length || book.ratingCount || 0;
  const hasRating =
    displayRatingCount > 0 && displayRatingAvg !== undefined && displayRatingAvg > 0;

  const isWishlisted = wishlistIds.includes(book.id);
  const discountPercent =
    book.originalPrice > book.price
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : 0;
  const hasPrice = book.price > 0;
  const inStock = book.stock > 0;
  const canOrder = hasPrice && inStock;

  const handleAdd = () => {
    if (!canOrder) return;
    onAddToCart(book, qty);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 1500);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim() || !revComment.trim()) return;
    setRevBusy(true);
    try {
      await onSubmitReview({
        bookId: book.id,
        rating: revRating,
        title: revTitle.trim(),
        comment: revComment.trim(),
        city: revCity.trim(),
      });
      setRevTitle('');
      setRevComment('');
      setRevSuccess(true);
    } finally {
      setRevBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <button
        type="button"
        onClick={() => onNavigate('catalog')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525E57] hover:text-[#144536] mb-6 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Books</span>
      </button>

      {/* Main Contiguous Product Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Cover Presentation */}
        <div className="lg:col-span-5 bg-[#F2EFE9] border border-[#E4DFD5] rounded-md p-8 sm:p-12 flex flex-col items-center justify-center">
          <div className="w-56 sm:w-64">
            <BookCoverArt book={book} size="lg" />
          </div>
          <div className="mt-6 text-center text-xs text-[#525E57]">
            {book.binding && (
              <>
                <span>{book.binding}</span>
                <span aria-hidden="true"> · </span>
              </>
            )}
            {book.pages ? (
              <>
                <span className="tabular-nums">{book.pages} pages</span>
                <span aria-hidden="true"> · </span>
              </>
            ) : null}
            <span>{book.language}</span>
          </div>
        </div>

        {/* Right: Contiguous Purchase & Specification Module */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525E57]">
              <button
                type="button"
                onClick={() =>
                  onNavigate('catalog', {
                    filters: {
                      category: book.category,
                      categoryId: book.categoryId || 'All',
                    },
                  })
                }
                className="text-[#144536] font-semibold hover:underline cursor-pointer"
              >
                {book.category}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('catalog', { filters: { publisher: book.publisher } })}
                className="hover:text-[#144536] hover:underline cursor-pointer"
              >
                {book.publisher}
              </button>
            </div>

            {book.urduTitle && (
              <p
                className="font-urdu mt-3 text-2xl sm:text-3xl text-[#144536]"
                dir="rtl"
                lang="ur"
              >
                {book.urduTitle}
              </p>
            )}

            <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-[#1C2420] leading-tight">
              {book.title}
            </h1>

            <p className="mt-2 text-base text-[#45504A]">
              By{' '}
              <button
                type="button"
                onClick={() => onNavigate('catalog', { filters: { author: book.author } })}
                className="font-semibold text-[#1C2420] hover:text-[#144536] hover:underline cursor-pointer"
              >
                {book.author}
              </button>
            </p>

            {/* Rating & Availability */}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              {hasRating && (
                <>
                  <div className="flex items-center gap-1 text-[#1C2420] tabular-nums">
                    <Star className="h-4 w-4 fill-[#B68D40] text-[#B68D40]" />
                    <span className="font-bold">{displayRatingAvg!.toFixed(1)}</span>
                    <span className="text-[#525E57]">({displayRatingCount} reviews)</span>
                  </div>
                  <span aria-hidden="true" className="text-[#CFC8BA]">
                    |
                  </span>
                </>
              )}
              <span
                className={`font-semibold ${
                  !hasPrice
                    ? 'text-[#8E6A1C]'
                    : inStock
                    ? 'text-[#144536]'
                    : 'text-[#8C2D2D]'
                }`}
              >
                {!hasPrice
                  ? 'Pricing & stock pending admin update'
                  : inStock
                  ? `In Stock (${book.stock} available)`
                  : 'Currently Out of Stock'}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="p-5 bg-white border border-[#E4DFD5] rounded-md space-y-4">
            <div className="flex items-baseline gap-3 tabular-nums">
              {hasPrice ? (
                <>
                  <span className="text-3xl font-bold text-[#1C2420]">
                    ₹{book.price.toLocaleString('en-IN')}
                  </span>
                  {book.originalPrice > book.price && (
                    <>
                      <span className="text-base text-[#6E7872] line-through">
                        ₹{book.originalPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-semibold text-[#144536]">
                        Save {discountPercent}%
                      </span>
                    </>
                  )}
                </>
              ) : (
                <span className="text-sm font-semibold text-[#525E57]">
                  Price &amp; stock pending admin completion — enquire on WhatsApp for current edition availability.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-[#D8D1C4] rounded-sm h-11 bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  disabled={!canOrder || qty <= 1}
                  className="px-3 h-full text-[#525E57] hover:text-[#1C2420]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, book.stock), q + 1))}
                  aria-label="Increase quantity"
                  disabled={!canOrder || qty >= book.stock}
                  className="px-3 h-full text-[#525E57] hover:text-[#1C2420]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!canOrder}
                className="flex-1 min-w-[180px] h-11 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:bg-[#E4DFD5] disabled:text-[#6E7872] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {!hasPrice
                    ? 'Pending Price Update'
                    : !inStock
                    ? 'Out of Stock'
                    : addedNotice
                    ? 'Added to Cart'
                    : 'Add to Cart'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(book.id)}
                aria-label="Toggle wishlist"
                className="h-11 px-4 border border-[#D8D1C4] rounded-sm text-sm font-semibold text-[#1C2420] hover:border-[#144536] inline-flex items-center gap-2 cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? 'fill-[#9A2E2E] text-[#9A2E2E]' : ''}`}
                />
                <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-[#F0ECE3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#525E57]">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#144536]" />
                <span>
                  Pan-India delivery · Free above ₹
                  {storeConfig.freeShippingThreshold.toLocaleString('en-IN')}
                </span>
              </div>
              <a
                href={`https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(
                  `Assalamu Alaikum Ilm Book Store, I would like to order "${book.title}" (₹${book.price}).`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#144536] hover:underline"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Order via WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Description & Excerpt */}
          <div className="space-y-4">
            <h2 className="font-heading text-xl font-bold text-[#1C2420]">
              About This Edition
            </h2>
            <p className="text-base text-[#37413C] leading-relaxed">
              {book.description || 'Edition overview will be updated shortly.'}
            </p>

            {(book.excerpt || book.excerptArabicOrUrdu) && (
              <div className="p-5 bg-[#F2EFE9] border border-[#E4DFD5] rounded-md space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#525E57]">
                  Excerpt from the Book
                </p>
                {book.excerptArabicOrUrdu && (
                  <p
                    className={
                      book.language === 'Urdu'
                        ? 'font-urdu text-lg text-[#144536]'
                        : 'font-arabic text-xl text-[#144536]'
                    }
                    dir="rtl"
                  >
                    {book.excerptArabicOrUrdu}
                  </p>
                )}
                {book.excerpt && (
                  <p className="font-heading italic text-base text-[#1C2420] leading-relaxed">
                    &ldquo;{book.excerpt}&rdquo;
                  </p>
                )}
              </div>
            )}

            {/* Bibliographic Details */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E4DFD5] text-sm">
              <div>
                <dt className="text-xs text-[#525E57]">Publisher</dt>
                <dd className="font-semibold text-[#1C2420] mt-0.5">{book.publisher || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#525E57]">Language</dt>
                <dd className="font-semibold text-[#1C2420] mt-0.5">{book.language || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#525E57]">
                  {book.binding || book.pages ? 'Binding & Pages' : 'Category'}
                </dt>
                <dd className="font-semibold text-[#1C2420] mt-0.5 tabular-nums">
                  {book.binding || book.pages
                    ? [book.binding, book.pages ? `${book.pages}p` : null].filter(Boolean).join(' · ')
                    : book.category}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525E57]">ISBN</dt>
                <dd className="font-semibold text-[#1C2420] mt-0.5 tabular-nums">
                  {book.isbn || '—'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Reviews & Write a Review */}
      <section className="mt-14 pt-10 border-t border-[#E4DFD5] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-heading text-2xl font-bold text-[#1C2420]">
            Reader Reviews ({bookReviews.length})
          </h2>

          {bookReviews.length === 0 ? (
            <p className="text-sm text-[#525E57] bg-white border border-[#E4DFD5] rounded-md p-6">
              Be the first reader to share a thoughtful review of this edition.
            </p>
          ) : (
            <div className="space-y-4">
              {bookReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white border border-[#E4DFD5] rounded-md p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-[#B68D40] text-[#B68D40]" />
                      ))}
                    </div>
                    <span className="text-xs text-[#525E57]">
                      {rev.verifiedPurchase ? 'Verified Reader' : 'Reader Review'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-base font-bold text-[#1C2420]">
                    {rev.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#45504A] leading-relaxed">{rev.comment}</p>
                  <p className="mt-3 text-xs text-[#525E57]">
                    {rev.authorName}
                    {rev.city ? ` · ${rev.city}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Submission */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E4DFD5] rounded-md p-6">
            <h3 className="font-heading text-xl font-bold text-[#1C2420]">Write a Review</h3>
            {!isSignedIn ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-[#525E57]">
                  Sign in with Google to share a verified review for this book.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3.5">
                {revSuccess && (
                  <p className="p-3 bg-[#EDF5F1] text-xs font-medium text-[#144536] rounded-sm">
                    Thank you! Your review has been published.
                  </p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#525E57] mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRevRating(num)}
                        aria-label={`${num} stars`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            num <= revRating
                              ? 'fill-[#B68D40] text-[#B68D40]'
                              : 'text-[#D8D1C4]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Review headline"
                  className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
                <input
                  type="text"
                  value={revCity}
                  onChange={(e) => setRevCity(e.target.value)}
                  placeholder="Your city (e.g., Hyderabad, Delhi)"
                  className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
                <textarea
                  rows={3}
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share your thoughts on the translation, print quality, and content..."
                  className="w-full p-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
                <button
                  type="submit"
                  disabled={revBusy}
                  className="w-full h-10 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:opacity-60 cursor-pointer"
                >
                  {revBusy ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E4DFD5]">
          <h2 className="font-heading text-2xl font-bold text-[#1C2420] mb-6">
            Readers Also Explored
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedBooks.map((item) => (
              <BookCard
                key={item.id}
                book={item}
                isWishlisted={wishlistIds.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onSelectBook={(id) => onNavigate('book', { bookId: id })}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
