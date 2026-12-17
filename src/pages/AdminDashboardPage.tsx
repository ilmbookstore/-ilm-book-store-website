import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  Book,
  BookCategory,
  BookLanguage,
  CoverTheme,
  Order,
  OrderStatus,
  SourcingRequest,
  StoreConfig,
} from '../types';

interface AdminDashboardPageProps {
  books: Book[];
  orders: Order[];
  sourcingRequests: SourcingRequest[];
  storeConfig: StoreConfig;
  isAdmin: boolean;
  userEmail?: string | null;
  onSignIn: () => Promise<void>;
  onSaveBook: (book: Book) => Promise<void>;
  onDeleteBook: (bookId: string) => Promise<void>;
  onSaveStoreConfig: (config: StoreConfig) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateSourcingStatus: (
    requestId: string,
    status: SourcingRequest['status'],
  ) => Promise<void>;
}

const CATEGORIES: BookCategory[] = [
  'Quran & Tafsir',
  'Hadith & Sunnah',
  'Seerah & History',
  'Spirituality',
  'Self-Development',
  'Fiqh & Aqeedah',
  "Children's Books",
  'Urdu Literature',
  'Dua & Dhikr',
  'Gift Sets & Bundles',
];

const THEMES: CoverTheme[] = [
  'emerald',
  'burgundy',
  'navy',
  'parchment',
  'ochre',
  'sage',
  'terracotta',
  'charcoal',
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  books,
  orders,
  sourcingRequests,
  storeConfig,
  isAdmin,
  userEmail,
  onSignIn,
  onSaveBook,
  onDeleteBook,
  onSaveStoreConfig,
  onUpdateOrderStatus,
  onUpdateSourcingStatus,
}) => {
  const [tab, setTab] = useState<'inventory' | 'config' | 'orders' | 'sourcing'>('inventory');
  const [notice, setNotice] = useState<string | null>(null);

  // Store config state
  const [codEnabled, setCodEnabled] = useState(storeConfig.codEnabled);
  const [freeShipping, setFreeShipping] = useState(String(storeConfig.freeShippingThreshold));
  const [whatsapp, setWhatsapp] = useState(storeConfig.whatsappNumber);
  const [storeEmail, setStoreEmail] = useState(storeConfig.storeEmail);
  const [announcementsText, setAnnouncementsText] = useState(
    storeConfig.announcements.join('\n'),
  );
  const [configSaving, setConfigSaving] = useState(false);

  // Add / Edit Book Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [urduTitle, setUrduTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publisher, setPublisher] = useState('Kube Publishing');
  const [language, setLanguage] = useState<BookLanguage>('English');
  const [category, setCategory] = useState<BookCategory>('Quran & Tafsir');
  const [price, setPrice] = useState('499');
  const [originalPrice, setOriginalPrice] = useState('599');
  const [stock, setStock] = useState('15');
  const [binding, setBinding] = useState<Book['binding']>('Hardcover');
  const [pages, setPages] = useState('240');
  const [isbn, setIsbn] = useState('978-1-84774-000-0');
  const [description, setDescription] = useState('');
  const [coverTheme, setCoverTheme] = useState<CoverTheme>('emerald');
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestseller, setIsBestseller] = useState(false);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const totalInventoryUnits = books.reduce((sum, b) => sum + b.stock, 0);
  const outOfStockCount = books.filter((b) => b.stock === 0).length;

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    try {
      const announcements = announcementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await onSaveStoreConfig({
        announcements: announcements.length > 0 ? announcements : ['Delivery Across India'],
        codEnabled,
        freeShippingThreshold: Number(freeShipping) || 999,
        whatsappNumber: whatsapp.trim() || '919422009767',
        storeEmail: storeEmail.trim() || 'care@ilmbookstore.in',
        updatedAt: new Date().toISOString(),
      });
      flashNotice(
        isAdmin
          ? 'Store configuration saved to Firestore.'
          : 'Updated in local Demo Preview mode.',
      );
    } finally {
      setConfigSaving(false);
    }
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60);
    const id = `${slug || 'book'}-${Date.now().toString(36)}`;
    const newBook: Book = {
      id,
      title: title.trim(),
      urduTitle: urduTitle.trim() || undefined,
      author: author.trim(),
      publisher: publisher.trim(),
      language,
      category,
      price: Number(price) || 450,
      originalPrice: Number(originalPrice) || Number(price) || 550,
      stock: Math.max(0, Number(stock) || 0),
      binding,
      pages: Math.max(1, Number(pages) || 200),
      isbn: isbn.trim() || '978-1-84774-000-0',
      description:
        description.trim() ||
        'Authentic Islamic book edition stocked by Ilm Book Store.',
      excerpt: 'Read, reflect, and apply authentic knowledge in everyday life.',
      ratingAvg: 5.0,
      ratingCount: 1,
      isBestseller,
      isNewArrival,
      isFeaturedQuran: category === 'Quran & Tafsir',
      coverTheme,
      updatedAt: new Date().toISOString(),
    };
    await onSaveBook(newBook);
    setShowAddForm(false);
    setTitle('');
    setUrduTitle('');
    setAuthor('');
    setDescription('');
    flashNotice(`Added "${newBook.title}" to catalog.`);
  };

  const handleAdjustStock = async (book: Book, delta: number) => {
    const updated: Book = {
      ...book,
      stock: Math.max(0, book.stock + delta),
      updatedAt: new Date().toISOString(),
    };
    await onSaveBook(updated);
    flashNotice(`Updated stock for "${book.title}" to ${updated.stock}.`);
  };

  return (
    <main className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#E4DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#144536]">
            Store Operations
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-[#1C2420]">
            Ilm Book Store Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#525E57]">
            {isAdmin
              ? `Signed in as verified store admin (${userEmail}). All updates persist to Firestore.`
              : 'Interactive Demo Admin Preview. Sign in with the store admin account to persist changes to Firestore.'}
          </p>
        </div>

        {!isAdmin && (
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="h-10 px-5 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Sign In as Store Admin</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="p-3.5 bg-[#EDF5F1] border border-[#C3DDD0] rounded-sm text-sm font-medium text-[#144536] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-[#E4DFD5] rounded-md">
          <p className="text-xs text-[#525E57]">Catalog Titles</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#1C2420] tabular-nums">
            {books.length}
          </p>
        </div>
        <div className="p-5 bg-white border border-[#E4DFD5] rounded-md">
          <p className="text-xs text-[#525E57]">Total Units in Stock</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#1C2420] tabular-nums">
            {totalInventoryUnits}
          </p>
          {outOfStockCount > 0 && (
            <p className="text-xs text-[#8C2D2D] mt-0.5 tabular-nums">
              {outOfStockCount} out of stock
            </p>
          )}
        </div>
        <div className="p-5 bg-white border border-[#E4DFD5] rounded-md">
          <p className="text-xs text-[#525E57]">Orders Recorded</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#1C2420] tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="p-5 bg-white border border-[#E4DFD5] rounded-md">
          <p className="text-xs text-[#525E57]">Cash on Delivery</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#144536]">
            {storeConfig.codEnabled ? 'Enabled' : 'Disabled'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F2EFE9] rounded-md w-fit">
        {[
          { id: 'inventory', label: 'Catalog & Stock', icon: BookOpen },
          { id: 'config', label: 'Storefront & COD Config', icon: Settings },
          { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
          { id: 'sourcing', label: `Book Sourcing (${sourcingRequests.length})`, icon: ShieldCheck },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-[#144536] text-white'
                  : 'text-[#37413C] hover:text-[#144536]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INVENTORY */}
      {tab === 'inventory' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-bold text-[#1C2420]">
              Book Catalog Management
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="h-10 px-4 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? 'Cancel' : 'Add New Book'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddBook}
              className="bg-white border border-[#E4DFD5] rounded-md p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Book Title (English)"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
              <input
                type="text"
                dir="rtl"
                value={urduTitle}
                onChange={(e) => setUrduTitle(e.target.value)}
                placeholder="اردو عنوان (اختیاری)"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm font-urdu"
              />
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author Name"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
              <input
                type="text"
                required
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Publisher"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as BookLanguage)}
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              >
                <option value="English">English</option>
                <option value="Urdu">Urdu</option>
                <option value="Arabic">Arabic</option>
                <option value="Bilingual">Bilingual</option>
              </select>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BookCategory)}
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Selling Price (₹)"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
              />
              <input
                type="number"
                min="1"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="Original MRP (₹)"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
              />
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="Initial Stock"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
              />
              <select
                value={binding}
                onChange={(e) => setBinding(e.target.value as Book['binding'])}
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              >
                <option value="Hardcover">Hardcover</option>
                <option value="Paperback">Paperback</option>
                <option value="Boxed Set">Boxed Set</option>
                <option value="Board Book">Board Book</option>
              </select>
              <input
                type="number"
                min="1"
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                placeholder="Pages"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
              />
              <select
                value={coverTheme}
                onChange={(e) => setCoverTheme(e.target.value as CoverTheme)}
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              >
                {THEMES.map((t) => (
                  <option key={t} value={t}>
                    Cover Theme: {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="ISBN"
                className="h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Book synopsis & edition highlights..."
                className="p-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm sm:col-span-2"
              />
              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isNewArrival}
                      onChange={(e) => setIsNewArrival(e.target.checked)}
                      className="accent-[#144536]"
                    />
                    <span>New Arrival</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBestseller}
                      onChange={(e) => setIsBestseller(e.target.checked)}
                      className="accent-[#144536]"
                    />
                    <span>Bestseller</span>
                  </label>
                </div>
                <button
                  type="submit"
                  className="h-10 px-6 bg-[#144536] text-white text-xs font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
                >
                  Save Book to Catalog
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4DFD5] rounded-md overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] border-b border-[#E4DFD5] text-xs uppercase text-[#525E57]">
                <tr>
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Language / Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE3]">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1C2420]">{book.title}</p>
                      <p className="text-xs text-[#525E57]">
                        {book.author} · {book.publisher}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#525E57]">
                      {book.language} · {book.category}
                    </td>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      ₹{book.price.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-2 tabular-nums">
                        <button
                          type="button"
                          onClick={() => void handleAdjustStock(book, -1)}
                          className="w-6 h-6 border border-[#D8D1C4] rounded-sm text-xs hover:border-[#144536] cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-7 text-center font-semibold">{book.stock}</span>
                        <button
                          type="button"
                          onClick={() => void handleAdjustStock(book, 1)}
                          className="w-6 h-6 border border-[#D8D1C4] rounded-sm text-xs hover:border-[#144536] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void onDeleteBook(book.id)}
                        aria-label={`Delete ${book.title}`}
                        className="p-1.5 text-[#6E7872] hover:text-[#8C2D2D] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: STOREFRONT & COD CONFIG */}
      {tab === 'config' && (
        <section className="bg-white border border-[#E4DFD5] rounded-md p-6 max-w-2xl">
          <h2 className="font-heading text-xl font-bold text-[#1C2420] mb-4">
            Storefront Configuration
          </h2>
          <form onSubmit={handleSaveConfig} className="space-y-5">
            <label className="flex items-start gap-3 p-4 bg-[#FAF9F6] border border-[#E4DFD5] rounded-sm cursor-pointer">
              <input
                type="checkbox"
                checked={codEnabled}
                onChange={(e) => setCodEnabled(e.target.checked)}
                className="mt-1 accent-[#144536] h-4 w-4"
              />
              <div>
                <p className="text-sm font-semibold text-[#1C2420]">
                  Enable Cash on Delivery (COD)
                </p>
                <p className="text-xs text-[#525E57] mt-0.5">
                  When disabled, Cash on Delivery notices are automatically hidden from the
                  announcement bar, trust strip, and checkout options.
                </p>
              </div>
            </label>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-1.5">
                Announcement Bar Messages (one per line, up to 6)
              </label>
              <textarea
                rows={4}
                value={announcementsText}
                onChange={(e) => setAnnouncementsText(e.target.value)}
                className="w-full p-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm focus:outline-none focus:border-[#144536]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-1.5">
                  Free Shipping Threshold (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={freeShipping}
                  onChange={(e) => setFreeShipping(e.target.value)}
                  className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-1.5">
                  WhatsApp Support Number
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#525E57] mb-1.5">
                Customer Support Email
              </label>
              <input
                type="email"
                value={storeEmail}
                onChange={(e) => setStoreEmail(e.target.value)}
                className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={configSaving}
              className="h-11 px-6 bg-[#144536] text-white text-sm font-semibold rounded-sm hover:bg-[#0E3328] cursor-pointer"
            >
              {configSaving ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </section>
      )}

      {/* TAB 3: ORDERS */}
      {tab === 'orders' && (
        <section className="bg-white border border-[#E4DFD5] rounded-md overflow-x-auto">
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#525E57]">
              No customer orders have been placed yet in this session.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] border-b border-[#E4DFD5] text-xs uppercase text-[#525E57]">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Customer &amp; City</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE3]">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      #{ord.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1C2420]">{ord.customerName}</p>
                      <p className="text-xs text-[#525E57]">
                        {ord.city}, {ord.state} — {ord.pincode}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs">{ord.paymentMethod}</td>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      ₹{ord.total.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Order status for ${ord.orderNumber}`}
                        value={ord.status}
                        onChange={(e) =>
                          void onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)
                        }
                        className="h-8 px-2 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-xs font-semibold"
                      >
                        {(['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ),
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* TAB 4: BOOK SOURCING */}
      {tab === 'sourcing' && (
        <section className="bg-white border border-[#E4DFD5] rounded-md overflow-x-auto">
          {sourcingRequests.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#525E57]">
              No WhatsApp book sourcing requests submitted yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF9F6] border-b border-[#E4DFD5] text-xs uppercase text-[#525E57]">
                <tr>
                  <th className="py-3 px-4">Requested Title</th>
                  <th className="py-3 px-4">Reader</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE3]">
                {sourcingRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1C2420]">{req.bookTitle}</p>
                      {req.authorOrPublisher && (
                        <p className="text-xs text-[#525E57]">{req.authorOrPublisher}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium">{req.requesterName}</p>
                      <p className="text-xs text-[#525E57] tabular-nums">{req.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">{req.language || 'English'}</td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Sourcing status for ${req.bookTitle}`}
                        value={req.status}
                        onChange={(e) =>
                          void onUpdateSourcingStatus(
                            req.id,
                            e.target.value as SourcingRequest['status'],
                          )
                        }
                        className="h-8 px-2 bg-[#FAF9F6] border border-[#D8D1C4] rounded-sm text-xs font-semibold"
                      >
                        {(['Requested', 'Sourcing', 'Available', 'Closed'] as SourcingRequest['status'][]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ),
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </main>
  );
};
