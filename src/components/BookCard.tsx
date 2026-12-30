import React, { useState } from 'react';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import type { Book } from '../types';
import { BookCoverArt } from './BookCoverArt';

interface BookCardProps {
  book: Book;
  isWishlisted: boolean;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onSelectBook: (bookId: string) => void;
  layout?: 'grid' | 'list';
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onSelectBook,
  layout = 'grid',
}) => {
  const [justAdded, setJustAdded] = useState(false);

  const discountPercent =
    book.originalPrice > book.price && book.price > 0
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : 0;

  const hasPrice = book.price > 0;
  const inStock = book.stock > 0;
  const canOrder = hasPrice && inStock;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canOrder) return;
    onAddToCart(book, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleCoverKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectBook(book.id);
    }
  };

  if (layout === 'list') {
    return (
      <article className="group bg-white border border-[#E5E7EB] rounded-[10px] p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-shadow flex flex-col sm:flex-row gap-4">
        {/* Book Cover Thumbnail */}
        <div
          onClick={() => onSelectBook(book.id)}
          role="button"
          tabIndex={0}
          onKeyDown={handleCoverKeyDown}
          className="relative shrink-0 w-full sm:w-[136px] h-[176px] sm:h-[182px] bg-[#F8F8F5] rounded-[6px] flex items-center justify-center p-2.5 cursor-pointer"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(book.id);
            }}
            aria-label={
              isWishlisted
                ? `Remove ${book.title} from wishlist`
                : `Save ${book.title} to wishlist`
            }
            className="sm:hidden absolute top-2 right-2 z-10 p-1.5 rounded-full bg-white/90 text-[#4B5563] hover:text-[#064E3B] cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-[#064E3B] text-[#064E3B]' : ''}`}
            />
          </button>
          <div className="h-full shrink-0 transition-transform duration-200 group-hover:scale-[1.02]">
            <BookCoverArt book={book} size="md" className="h-full" />
          </div>
        </div>

        {/* Center Info & Right Actions */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#6B7280] mb-1">
                <span>{book.category}</span>
                {book.publisher && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span>{book.publisher}</span>
                  </>
                )}
                {book.language && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span>{book.language}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectBook(book.id)}
                className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064E3B] rounded-sm"
              >
                {book.urduTitle && (
                  <p
                    className="font-urdu text-base text-[#064E3B] leading-loose text-right mb-0.5"
                    dir="rtl"
                    lang="ur"
                  >
                    {book.urduTitle}
                  </p>
                )}
                <h3 className="text-[15px] sm:text-[16px] font-bold text-[#111827] leading-snug group-hover:text-[#064E3B] transition-colors">
                  {book.title}
                </h3>
              </button>

              <p className="text-[12.5px] text-[#6B7280] mt-0.5">{book.author}</p>

              {book.description && (
                <p className="mt-2 text-[12.5px] text-[#4B5563] line-clamp-2 leading-relaxed max-w-2xl">
                  {book.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(book.id);
              }}
              aria-label={
                isWishlisted
                  ? `Remove ${book.title} from wishlist`
                  : `Save ${book.title} to wishlist`
              }
              className="hidden sm:inline-flex shrink-0 p-1.5 rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] hover:text-[#064E3B] hover:border-[#064E3B] transition-colors cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${isWishlisted ? 'fill-[#064E3B] text-[#064E3B]' : ''}`}
              />
            </button>
          </div>

          <div className="pt-2.5 border-t border-[#F3F4F6] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap tabular-nums">
              {hasPrice ? (
                <>
                  <span className="text-[16px] font-bold text-[#064E3B]">
                    ₹{book.price.toLocaleString('en-IN')}
                  </span>
                  {book.originalPrice > book.price && (
                    <span className="text-[12px] text-[#9CA3AF] line-through">
                      ₹{book.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7] text-[#92400E] text-[10.5px] font-bold leading-none">
                      {discountPercent}% OFF
                    </span>
                  )}
                </>
              ) : (
                <span className="text-[12px] font-semibold text-[#6B7280]">
                  Price pending
                </span>
              )}
              <span
                className={`text-[11px] font-medium ml-1 ${
                  !hasPrice
                    ? 'text-[#92400E]'
                    : inStock
                      ? 'text-[#064E3B]'
                      : 'text-[#991B1B]'
                }`}
              >
                &middot; {inStock ? (book.stock <= 5 ? `Only ${book.stock} left` : 'In Stock') : 'Out of Stock'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={!canOrder}
              className={`h-[36px] px-4 rounded-[6px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                !canOrder
                  ? 'bg-[#F3F4F6] border border-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                  : justAdded
                    ? 'bg-[#064E3B] border border-[#064E3B] text-white cursor-pointer'
                    : 'bg-[#EAF4EE] hover:bg-[#D7EBE0] border border-[#D4E6DC] text-[#064E3B] cursor-pointer'
              }`}
            >
              {justAdded ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {!hasPrice
                  ? 'Price Pending'
                  : !inStock
                    ? 'Out of Stock'
                    : justAdded
                      ? 'Added'
                      : 'Add to Cart'}
              </span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-white border border-[#E5E7EB] rounded-[10px] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-shadow flex flex-col justify-between">
      <div>
        {/* Centered Cover Box */}
        <div
          onClick={() => onSelectBook(book.id)}
          role="button"
          tabIndex={0}
          onKeyDown={handleCoverKeyDown}
          className="relative bg-[#F8F8F5] rounded-[6px] h-[176px] sm:h-[188px] flex items-center justify-center p-3 mb-2.5 cursor-pointer"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(book.id);
            }}
            aria-label={
              isWishlisted
                ? `Remove ${book.title} from wishlist`
                : `Save ${book.title} to wishlist`
            }
            className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-white/85 hover:bg-white text-[#4B5563] hover:text-[#064E3B] transition-colors cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-[#064E3B] text-[#064E3B]' : ''}`}
            />
          </button>

          <div className="h-full shrink-0 transition-transform duration-200 group-hover:scale-[1.02]">
            <BookCoverArt book={book} size="md" className="h-full" />
          </div>
        </div>

        {/* Title & Author */}
        <button
          type="button"
          onClick={() => onSelectBook(book.id)}
          className="text-left w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#064E3B] rounded-sm"
        >
          {book.urduTitle && (
            <p
              className="font-urdu text-sm text-[#064E3B] leading-loose text-right mb-0.5"
              dir="rtl"
              lang="ur"
            >
              {book.urduTitle}
            </p>
          )}
          <h3 className="text-[13.5px] font-bold text-[#111827] leading-snug line-clamp-2 group-hover:text-[#064E3B] transition-colors">
            {book.title}
          </h3>
        </button>

        <p className="text-[11.5px] text-[#6B7280] mt-0.5 line-clamp-1">
          {book.author}
        </p>
      </div>

      <div>
        {/* Price & Discount Badge Row */}
        <div className="mt-2.5 flex items-center gap-1.5 flex-wrap tabular-nums">
          {hasPrice ? (
            <>
              <span className="text-[15px] font-bold text-[#064E3B]">
                ₹{book.price.toLocaleString('en-IN')}
              </span>
              {book.originalPrice > book.price && (
                <span className="text-[11.5px] text-[#9CA3AF] line-through">
                  ₹{book.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold leading-none">
                  {discountPercent}% OFF
                </span>
              )}
            </>
          ) : (
            <span className="text-[11.5px] font-semibold text-[#6B7280]">
              Price pending
            </span>
          )}
        </div>

        {/* Light Green Add to Cart Button */}
        <button
          type="button"
          onClick={handleAdd}
          disabled={!canOrder}
          className={`mt-2.5 w-full h-[36px] rounded-[6px] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            !canOrder
              ? 'bg-[#F3F4F6] border border-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
              : justAdded
                ? 'bg-[#064E3B] border border-[#064E3B] text-white cursor-pointer'
                : 'bg-[#EAF4EE] hover:bg-[#D7EBE0] border border-[#D4E6DC] text-[#064E3B] cursor-pointer'
          }`}
        >
          {justAdded ? (
            <Check className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>
            {!hasPrice
              ? 'Price Pending'
              : !inStock
                ? 'Out of Stock'
                : justAdded
                  ? 'Added'
                  : 'Add to Cart'}
          </span>
        </button>
      </div>
    </article>
  );
};
