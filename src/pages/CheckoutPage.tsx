import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import type {
  AppPage,
  Book,
  CartItem,
  Order,
  PaymentMethod,
  StoreConfig,
  UserProfile,
} from '../types';
import { BookCoverArt } from '../components/BookCoverArt';
import {
  isValidIndianPincode,
  normalizeIndianMobile,
} from '../services/razorpayCheckoutService';

interface CheckoutPageProps {
  books: Book[];
  cart: CartItem[];
  storeConfig: StoreConfig;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onUpdateCartQty: (bookId: string, quantity: number) => void;
  onRemoveCartItem: (bookId: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerEmail: string;
    phone: string;
    address: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
    orderNote?: string;
    paymentMethod: PaymentMethod;
  }) => Promise<Order>;
  onNavigate: (page: AppPage) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  books,
  cart,
  storeConfig,
  userProfile,
  isSignedIn,
  onSignIn,
  onUpdateCartQty,
  onRemoveCartItem,
  onPlaceOrder,
  onNavigate,
}) => {
  const [customerName, setCustomerName] = useState(userProfile?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [area, setArea] = useState('');
  const [city, setCity] = useState(userProfile?.city || '');
  const [stateName, setStateName] = useState(userProfile?.state || '');
  const [pincode, setPincode] = useState(userProfile?.pincode || '');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI / Card');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!userProfile) return;
    setCustomerName((prev) => prev || userProfile.displayName || '');
    setCustomerEmail((prev) => prev || userProfile.email || '');
    setPhone((prev) => prev || userProfile.phone || '');
    setAddress((prev) => prev || userProfile.address || '');
    setCity((prev) => prev || userProfile.city || '');
    setStateName((prev) => prev || userProfile.state || '');
    setPincode((prev) => prev || userProfile.pincode || '');
  }, [userProfile]);

  const lineItems = cart
    .map((c) => {
      const book = books.find((b) => b.id === c.bookId);
      return book ? { book, quantity: c.quantity } : null;
    })
    .filter((entry): entry is { book: Book; quantity: number } => Boolean(entry));

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.book.price * item.quantity,
    0,
  );
  const configuredFee = storeConfig.shippingFee ?? 79;
  const shippingFee =
    subtotal === 0 || subtotal >= storeConfig.freeShippingThreshold ? 0 : configuredFee;
  const total = subtotal + shippingFee;

  if (confirmedOrder) {
    const isPaid = confirmedOrder.paymentStatus === 'Paid';
    return (
      <main className="mx-auto max-w-[780px] px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E4DFD5] rounded-md p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="h-9 w-9 text-[#144536] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
                {isPaid ? 'Payment Verified · Order Confirmed' : 'Order Confirmed'}
              </p>
              <h1 className="mt-1 font-heading text-3xl font-bold text-[#1C2420]">
                Order #{confirmedOrder.orderNumber}
              </h1>
              <p className="mt-2 text-sm text-[#525E57]">
                JazakAllahu Khayran, {confirmedOrder.customerName}. Your books will be packed with
                protective wrapping and dispatched across India.
              </p>
            </div>
          </div>

          <div className="p-5 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#525E57]">Delivering To</p>
              <p className="font-semibold text-[#1C2420] mt-0.5">{confirmedOrder.customerName}</p>
              <p className="text-[#45504A]">{confirmedOrder.address}</p>
              <p className="text-[#45504A]">
                {confirmedOrder.city}, {confirmedOrder.state} — {confirmedOrder.pincode}
              </p>
              <p className="text-[#45504A] mt-1 tabular-nums">{confirmedOrder.phone}</p>
              {confirmedOrder.orderNote && (
                <p className="text-xs text-[#525E57] mt-1">Note: {confirmedOrder.orderNote}</p>
              )}
            </div>
            <div>
              <p className="text-xs text-[#525E57]">Payment &amp; Status</p>
              <p className="font-semibold text-[#1C2420] mt-0.5">
                {confirmedOrder.paymentMethod}
                {confirmedOrder.paymentStatus ? ` (${confirmedOrder.paymentStatus})` : ''}
              </p>
              <p className="text-[#144536] font-semibold mt-1">
                Order Status: {confirmedOrder.status}
              </p>
              {confirmedOrder.razorpayPaymentId && (
                <p className="text-xs text-[#525E57] mt-1 font-mono break-all">
                  Payment ID: {confirmedOrder.razorpayPaymentId}
                </p>
              )}
              <p className="text-lg font-bold text-[#1C2420] mt-2 tabular-nums">
                Total: ₹{confirmedOrder.total.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#E4DFD5] pt-4">
            <h2 className="font-heading text-base font-bold text-[#1C2420]">
              Items in This Order
            </h2>
            {confirmedOrder.items.map((item) => (
              <div
                key={item.bookId}
                className="flex items-center justify-between text-sm py-1.5 border-b border-[#F0ECE3] last:border-b-0"
              >
                <span>
                  {item.title} × {item.quantity}
                </span>
                <span className="font-semibold tabular-nums">
                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="h-11 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
            >
              Continue Browsing
            </button>
            {isSignedIn && (
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="h-11 px-5 bg-white border border-[#CFC8BA] text-sm font-semibold text-[#1C2420] rounded-sm hover:border-[#144536] cursor-pointer"
              >
                View Order History
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  if (lineItems.length === 0) {
    return (
      <main className="mx-auto max-w-[780px] px-4 py-16 text-center">
        <ShoppingBag className="h-9 w-9 text-[#6E7872] mx-auto mb-3" />
        <h1 className="font-heading text-2xl font-bold text-[#1C2420]">
          Your reading bag is empty
        </h1>
        <p className="mt-1.5 text-sm text-[#525E57]">
          Add Islamic books to your cart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="mt-5 h-10 px-5 bg-[#144536] text-white text-sm font-semibold rounded-sm cursor-pointer"
        >
          Explore All Books
        </button>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim().toLowerCase();
    const normalizedPhone = normalizeIndianMobile(phone);
    const cleanStreet = address.trim();
    const cleanArea = area.trim();
    const cleanCity = city.trim();
    const cleanState = stateName.trim();
    const cleanPincode = pincode.trim();

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!normalizedPhone) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number (starting with 6–9).');
      return;
    }
    if (cleanStreet.length < 4) {
      setErrorMsg('Please enter your house/flat number and street name.');
      return;
    }
    if (cleanArea.length < 2) {
      setErrorMsg('Please enter your area or locality.');
      return;
    }
    if (cleanCity.length < 2 || cleanState.length < 2) {
      setErrorMsg('Please enter your city and state.');
      return;
    }
    if (!isValidIndianPincode(cleanPincode)) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    const activePayment: PaymentMethod =
      paymentMethod === 'Cash on Delivery' && !storeConfig.codEnabled
        ? 'UPI / Card'
        : paymentMethod;

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: cleanName,
        customerEmail: cleanEmail,
        phone: `+91 ${normalizedPhone}`,
        address: cleanStreet,
        area: cleanArea,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPincode,
        orderNote: orderNote.trim() || undefined,
        paymentMethod: activePayment,
      });
      setConfirmedOrder(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete order. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Ilm Book Store Checkout
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-[#1C2420]">
            Shipping &amp; Payment
          </h1>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer text-left sm:text-right"
          >
            Sign in to save order history (or continue as Guest)
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Delivery Details & Payment */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E4DFD5] rounded-md p-6 space-y-4">
            <h2 className="font-heading text-xl font-bold text-[#1C2420]">
              Indian Delivery Address
            </h2>

            {errorMsg && (
              <div className="p-3 bg-[#FDF2F2] border border-[#E8B8B8] text-xs text-[#8C2D2D] rounded-sm">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ayesha Siddiqui"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  Mobile Number (India) *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile or +91 98XXXXXXXX"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  PIN Code *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="e.g. 500001"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  House / Flat No. &amp; Street *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat 302, Noor Residency, Main Road..."
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  Area / Locality / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Banjara Hills, Near Masjid..."
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Hyderabad / Delhi / Mumbai"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Telangana / Maharashtra"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  Order Note <span className="font-normal">(optional)</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Delivery instructions or gift note..."
                  className="w-full p-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
            </div>
          </div>

          {/* Payment Options */}
          <div className="bg-white border border-[#E4DFD5] rounded-md p-6 space-y-4">
            <h2 className="font-heading text-xl font-bold text-[#1C2420]">
              Payment Method
            </h2>

            <div className="space-y-3">
              <label
                className={`flex items-start gap-3 p-4 border rounded-sm cursor-pointer ${
                  paymentMethod === 'UPI / Card'
                    ? 'border-[#144536] bg-[#FAF9F6]'
                    : 'border-[#E4DFD5]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'UPI / Card'}
                  onChange={() => setPaymentMethod('UPI / Card')}
                  className="mt-1 accent-[#144536]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#1C2420]">
                    Pay Online via Razorpay (UPI, Debit/Credit Card, NetBanking)
                  </p>
                  <p className="text-xs text-[#525E57] mt-0.5">
                    Secured checkout in INR with server-side signature verification.
                  </p>
                </div>
              </label>

              {storeConfig.codEnabled ? (
                <label
                  className={`flex items-start gap-3 p-4 border rounded-sm cursor-pointer ${
                    paymentMethod === 'Cash on Delivery'
                      ? 'border-[#144536] bg-[#FAF9F6]'
                      : 'border-[#E4DFD5]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Cash on Delivery'}
                    onChange={() => setPaymentMethod('Cash on Delivery')}
                    className="mt-1 accent-[#144536]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1C2420]">
                      Cash on Delivery (Pay at Doorstep)
                    </p>
                    <p className="text-xs text-[#525E57] mt-0.5">
                      Available across eligible Indian PIN codes. Pay in cash or UPI upon delivery.
                    </p>
                  </div>
                </label>
              ) : (
                <p className="text-xs text-[#6E7872] px-1">
                  Cash on Delivery is currently disabled in Store Configuration; prepaid Razorpay
                  checkout is active.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E4DFD5] rounded-md p-6 space-y-5">
          <h2 className="font-heading text-xl font-bold text-[#1C2420]">Order Summary</h2>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {lineItems.map(({ book, quantity }) => (
              <div
                key={book.id}
                className="flex items-start gap-3 pb-3 border-b border-[#F0ECE3] last:border-b-0"
              >
                <div className="w-12 shrink-0">
                  <BookCoverArt book={book} size="sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#1C2420] line-clamp-1">
                    {book.title}
                  </p>
                  <p className="text-xs text-[#525E57] tabular-nums">
                    ₹{book.price.toLocaleString('en-IN')} each
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="inline-flex items-center border border-[#D8D1C4] rounded-sm bg-[#FAF9F6] h-7">
                      <button
                        type="button"
                        onClick={() => onUpdateCartQty(book.id, quantity - 1)}
                        aria-label={`Decrease quantity for ${book.title}`}
                        className="px-2 h-full text-[#525E57] hover:text-[#1C2420] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2 text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCartQty(book.id, Math.min(Math.max(1, book.stock), quantity + 1))
                        }
                        disabled={book.stock > 0 && quantity >= book.stock}
                        aria-label={`Increase quantity for ${book.title}`}
                        className="px-2 h-full text-[#525E57] hover:text-[#1C2420] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveCartItem(book.id)}
                      aria-label={`Remove ${book.title} from cart`}
                      className="text-xs text-[#525E57] hover:text-[#9A2E2E] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
                <p className="text-sm font-bold text-[#1C2420] tabular-nums">
                  ₹{(book.price * quantity).toLocaleString('en-IN')}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E4DFD5] text-sm">
            <div className="flex justify-between text-[#525E57]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1C2420] tabular-nums">
                ₹{subtotal.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-[#525E57]">
              <span>Delivery Across India</span>
              <span className="font-semibold text-[#144536] tabular-nums">
                {shippingFee === 0 ? 'Free' : `₹${shippingFee}`}
              </span>
            </div>
            <div className="pt-2 border-t border-[#F0ECE3] flex justify-between text-lg font-bold text-[#1C2420]">
              <span>Total Payable</span>
              <span className="tabular-nums">₹{total.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span>
              {submitting
                ? paymentMethod === 'UPI / Card'
                  ? 'Processing Payment...'
                  : 'Confirming Order...'
                : paymentMethod === 'UPI / Card'
                  ? `Pay ₹${total.toLocaleString('en-IN')} via Razorpay`
                  : `Place COD Order · ₹${total.toLocaleString('en-IN')}`}
            </span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#525E57]">
            <Truck className="h-4 w-4 text-[#144536] shrink-0" />
            <span>
              Orders above ₹{storeConfig.freeShippingThreshold.toLocaleString('en-IN')} ship free
              anywhere in India. Final totals are verified securely on the server.
            </span>
          </div>
        </aside>
      </form>
    </main>
  );
};
