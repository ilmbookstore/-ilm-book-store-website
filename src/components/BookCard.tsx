import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import type { Book } from '../types';
import { BookCoverArt } from './BookCoverArt';

interface BookCardProps {
  book: Book;
  isWishlisted: boolean;
  onToggleWishlist: (bookId: string) => void;
  onAddToCart: (book: Book, quantity: number) => void;
  onSelectBook: (bookId: string) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onSelectBook,
}) => {
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const discountPercent =
    book.originalPrice > book.price
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : 0;

  const hasPrice = book.price > 0;
  const inStock = book.stock > 0;
  const canOrder = hasPrice && inStock;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canOrder) return;
    onAddToCart(book, qty);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E4DFD5] rounded-md transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(20,69,54,0.18)]">
      {/* Cover Area */}
      <div
        onClick={() => onSelectBook(book.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectBook(book.id);
          }
        }}
        className="relative cursor-pointer bg-[#F5F2EB] px-7 pt-6 pb-5 flex items-center justify-center border-b border-[#ECE7DD]"
      >
        {/* Single subtle discount or stock label */}
        {discountPercent > 0 && (
          <span className="absolute top-3 left-3 text-[11px] font-semibold tracking-wide text-[#144536] bg-white/95 border border-[#DCD6C9] px-2 py-0.5 rounded-sm tabular-nums">
            Save {discountPercent}%
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(book.id);
          }}
          aria-label={isWishlisted ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
          className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 border border-[#E4DFD5] text-[#525E57] hover:text-[#144536] hover:border-[#144536] transition-colors focus-visible:outline-2 focus-visible:outline-[#144536]"
        >
          <Heart
            className={`h-4 w-4 ${isWishlisted ? 'fill-[#9A2E2E] text-[#9A2E2E]' : ''}`}
          />
        </button>

        <div className="w-36 sm:w-40 transition-transform duration-200 group-hover:scale-[1.02]">
          <BookCoverArt book={book} size="md" />
        </div>
      </div>

      {/* Product Metadata & Actions */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-[#525E57] mb-1.5 truncate">
          <span className="truncate">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span>{book.language}</span>
          {book.binding && (
            <>
              <span aria-hidden="true">·</span>
              <span>{book.binding}</span>
            </>
          )}
        </div>

        {/* Title (Urdu Nastaliq if Urdu title present) */}
        <button
          type="button"
          onClick={() => onSelectBook(book.id)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#144536] rounded-sm"
        >
          {book.urduTitle && (
            <p
              className="font-urdu text-base text-[#144536] leading-loose text-right mb-0.5"
              dir="rtl"
              lang="ur"
            >
              {book.urduTitle}
            </p>
          )}
          <h3 className="font-body text-[15px] font-semibold text-[#1C2420] leading-snug line-clamp-2 group-hover:text-[#144536] transition-colors">
            {book.title}
          </h3>
        </button>

        <p className="mt-1 text-xs text-[#525E57] line-clamp-1">{book.author}</p>

        {/* Rating & Stock Line */}
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          {(book.ratingCount ?? 0) > 0 && (book.ratingAvg ?? 0) > 0 ? (
            <div className="flex items-center gap-1 text-[#1C2420] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#B68D40] text-[#B68D40]" />
              <span className="font-semibold">{book.ratingAvg!.toFixed(1)}</span>
              <span className="text-[#525E57]">({book.ratingCount})</span>
            </div>
          ) : (
            <span className="text-[#525E57] truncate">{book.publisher}</span>
          )}
          <span
            className={`font-medium shrink-0 ${
              !hasPrice ? 'text-[#8E6A1C]' : inStock ? 'text-[#144536]' : 'text-[#8C2D2D]'
            }`}
          >
            {!hasPrice
              ? 'Pending update'
              : inStock
              ? book.stock <= 5
                ? `Only ${book.stock} left`
                : 'In stock'
              : 'Out of stock'}
          </span>
        </div>

        {/* Price Row */}
        <div className="mt-3 pt-3 border-t border-[#F0ECE3] flex items-baseline gap-2 tabular-nums">
          {hasPrice ? (
            <>
              <span className="text-lg font-bold text-[#1C2420]">
                ₹{book.price.toLocaleString('en-IN')}
              </span>
              {book.originalPrice > book.price && (
                <span className="text-xs text-[#6E7872] line-through">
                  ₹{book.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </>
          ) : (
            <span className="text-xs font-semibold text-[#525E57]">
              Price pending admin completion
            </span>
          )}
        </div>

        {/* Quantity + Add to Cart */}
        <div className="mt-3.5 flex items-center gap-2">
          <div className="flex items-center border border-[#D8D1C4] rounded-sm bg-[#FAF9F6] h-10">
            <button
              type="button"
              onClick={() => setQty((prev) => Math.max(1, prev - 1))}
              aria-label="Decrease quantity"
              disabled={!canOrder || qty <= 1}
              className="px-2 h-full text-[#525E57] hover:text-[#1C2420] disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#1C2420]">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((prev) => Math.min(Math.max(1, book.stock), prev + 1))}
              aria-label="Increase quantity"
              disabled={!canOrder || qty >= book.stock}
              className="px-2 h-full text-[#525E57] hover:text-[#1C2420] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!canOrder}
            className={`flex-1 h-10 px-3 rounded-sm text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !canOrder
                ? 'bg-[#E5E0D8] text-[#6E7872] cursor-not-allowed'
                : justAdded
                  ? 'bg-[#0E3328] text-white'
                  : 'bg-[#144536] text-white hover:bg-[#0E3328]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>
              {!hasPrice
                ? 'Price Pending'
                : !inStock
                ? 'Unavailable'
                : justAdded
                ? 'Added'
                : 'Add to Cart'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};
