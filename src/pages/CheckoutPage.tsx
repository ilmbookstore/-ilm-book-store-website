import React, { useState } from 'react';
import { CheckCircle2, Lock, ShoppingBag, Truck } from 'lucide-react';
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

interface CheckoutPageProps {
  books: Book[];
  cart: CartItem[];
  storeConfig: StoreConfig;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onPlaceOrder: (payload: {
    customerName: string;
    customerEmail: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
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
  onPlaceOrder,
  onNavigate,
}) => {
  const [customerName, setCustomerName] = useState(userProfile?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [stateName, setStateName] = useState(userProfile?.state || '');
  const [pincode, setPincode] = useState(userProfile?.pincode || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    storeConfig.codEnabled ? 'Cash on Delivery' : 'UPI / Card',
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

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
  const shippingFee =
    subtotal === 0 || subtotal >= storeConfig.freeShippingThreshold ? 0 : 79;
  const total = subtotal + shippingFee;

  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-[780px] px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E4DFD5] rounded-md p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="h-9 w-9 text-[#144536] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
                Order Confirmed
              </p>
              <h1 className="mt-1 font-heading text-3xl font-bold text-[#1C2420]">
                Order #{confirmedOrder.orderNumber} — Preparing Shipment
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
            </div>
            <div>
              <p className="text-xs text-[#525E57]">Payment &amp; Status</p>
              <p className="font-semibold text-[#1C2420] mt-0.5">
                {confirmedOrder.paymentMethod}
              </p>
              <p className="text-[#144536] font-semibold mt-1">
                Status: {confirmedOrder.status}
              </p>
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
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="h-11 px-5 bg-white border border-[#CFC8BA] text-sm font-semibold text-[#1C2420] rounded-sm hover:border-[#144536] cursor-pointer"
            >
              View Order History
            </button>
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
    const activePayment: PaymentMethod =
      paymentMethod === 'Cash on Delivery' && !storeConfig.codEnabled
        ? 'UPI / Card'
        : paymentMethod;

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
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
            className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer"
          >
            Sign in with Google to save order to your cloud account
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
                  Full Name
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
                  Email Address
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
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  PIN Code
                </label>
                <input
                  type="text"
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 500001"
                  className="w-full h-11 px-3.5 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums focus:outline-none focus:border-[#144536]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  House / Flat, Street &amp; Landmark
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
              <div>
                <label className="block text-xs font-semibold text-[#525E57] mb-1">
                  City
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
                  State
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
                    UPI / Debit &amp; Credit Card / NetBanking (Demo Checkout)
                  </p>
                  <p className="text-xs text-[#525E57] mt-0.5">
                    Instant confirmation with encrypted order summary.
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
                  Cash on Delivery is currently disabled in Store Configuration; prepaid UPI &amp;
                  card checkout is active.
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
                className="flex items-center gap-3 pb-3 border-b border-[#F0ECE3] last:border-b-0"
              >
                <div className="w-12 shrink-0">
                  <BookCoverArt book={book} size="sm" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#1C2420] line-clamp-1">
                    {book.title}
                  </p>
                  <p className="text-xs text-[#525E57] tabular-nums">Qty: {quantity}</p>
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
                ? 'Confirming Order...'
                : `Place Order · ₹${total.toLocaleString('en-IN')}`}
            </span>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#525E57]">
            <Truck className="h-4 w-4 text-[#144536] shrink-0" />
            <span>
              Orders above ₹{storeConfig.freeShippingThreshold.toLocaleString('en-IN')} ship free
              anywhere in India.
            </span>
          </div>
        </aside>
      </form>
    </main>
  );
};
