import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import type { Book, CartItem, StoreConfig } from '../types';
import { BookCoverArt } from './BookCoverArt';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  books: Book[];
  cart: CartItem[];
  storeConfig: StoreConfig;
  onUpdateQty: (bookId: string, quantity: number) => void;
  onRemoveItem: (bookId: string) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  books,
  cart,
  storeConfig,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  if (!open) return null;

  const lineItems = cart
    .map((item) => {
      const book = books.find((b) => b.id === item.bookId);
      return book ? { book, quantity: item.quantity } : null;
    })
    .filter((entry): entry is { book: Book; quantity: number } => Boolean(entry));

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.book.price * item.quantity,
    0,
  );
  const freeThreshold = storeConfig.freeShippingThreshold;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const shippingFee = subtotal === 0 || subtotal >= freeThreshold ? 0 : 79;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E4DFD5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E4DFD5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#144536]" />
            <h2 className="font-heading text-lg font-bold text-[#1C2420]">
              Your Reading Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-1.5 text-[#525E57] hover:text-[#1C2420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* India Free Shipping Progress */}
        <div className="px-6 py-3 bg-[#F2EFE9] border-b border-[#E4DFD5] text-xs text-[#1C2420]">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#144536] shrink-0" />
            {remainingForFree === 0 && subtotal > 0 ? (
              <span className="font-semibold text-[#144536]">
                Unlocked Free Delivery Across India!
              </span>
            ) : (
              <span>
                Add{' '}
                <strong className="tabular-nums">
                  ₹{remainingForFree.toLocaleString('en-IN')}
                </strong>{' '}
                more for free pan-India shipping (above ₹
                {freeThreshold.toLocaleString('en-IN')}).
              </span>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {lineItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-heading text-lg font-semibold text-[#1C2420]">
                Your bag is currently empty
              </p>
              <p className="mt-1.5 text-sm text-[#525E57]">
                Explore English, Urdu, and children&apos;s Islamic books to add titles here.
              </p>
            </div>
          ) : (
            lineItems.map(({ book, quantity }) => (
              <div
                key={book.id}
                className="flex gap-3.5 p-3.5 bg-white border border-[#E4DFD5] rounded-md"
              >
                <div className="w-16 shrink-0">
                  <BookCoverArt book={book} size="sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1C2420] line-clamp-2">
                      {book.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(book.id)}
                      aria-label={`Remove ${book.title}`}
                      className="text-[#6E7872] hover:text-[#8C2D2D] p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#525E57] mt-0.5">{book.author}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center border border-[#D8D1C4] rounded-sm h-8 bg-[#FAF9F6]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(book.id, quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2 h-full text-[#525E57] hover:text-[#1C2420]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(book.id, Math.min(book.stock, quantity + 1))}
                        aria-label="Increase quantity"
                        className="px-2 h-full text-[#525E57] hover:text-[#1C2420]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#1C2420] tabular-nums">
                      ₹{(book.price * quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout */}
        {lineItems.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E4DFD5] space-y-3">
            <div className="flex items-center justify-between text-sm text-[#525E57]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1C2420] tabular-nums">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-[#525E57]">
              <span>India Shipping</span>
              <span className="font-semibold text-[#144536] tabular-nums">
                {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
              </span>
            </div>
            <div className="pt-2 border-t border-[#F0ECE3] flex items-center justify-between text-base font-bold text-[#1C2420]">
              <span>Total</span>
              <span className="tabular-nums">
                ₹{(subtotal + shippingFee).toLocaleString('en-IN')}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-11 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
