import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MessageCircle } from 'lucide-react';
import { DEFAULT_STORE_CONFIG } from './data/catalog';
import {
  auth,
  isVerifiedAdminUser,
  signInWithGoogle,
  signOutAccount,
} from './lib/firebase';
import {
  fetchActiveBookByIdFromSupabase,
  fetchActiveBooksFromSupabase,
  fetchActiveCategoriesFromSupabase,
} from './services/supabaseCatalogService';
import {
  createOrderInCloud,
  createReviewInCloud,
  createSourcingRequestInCloud,
  deleteBookFromCloud,
  ensureUserProfile,
  fetchAllOrdersForAdmin,
  fetchReviewsFromCloud,
  fetchSourcingRequestsForAdmin,
  fetchStoreConfigFromCloud,
  fetchUserOrdersFromCloud,
  fetchUserSourcingRequests,
  saveBookToCloud,
  saveStoreConfigToCloud,
  subscribeNewsletterInCloud,
  updateOrderStatusInCloud,
  updateSourcingStatusInCloud,
  updateUserProfileInCloud,
} from './services/storeService';
import type {
  AppPage,
  Book,
  CartItem,
  CatalogFilters,
  Category,
  Order,
  OrderStatus,
  PaymentMethod,
  Review,
  SourcingRequest,
  StoreConfig,
  UserProfile,
} from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { BookDetailPage } from './pages/BookDetailPage';
import {
  AuthorsPage,
  JournalPage,
  PublishersPage,
  WishlistPage,
} from './pages/DirectoriesAndJournalPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const DEFAULT_FILTERS: CatalogFilters = {
  search: '',
  language: 'All',
  category: 'All',
  categoryId: 'All',
  publisher: 'All',
  author: 'All',
  newArrivalsOnly: false,
  bestsellersOnly: false,
  inStockOnly: false,
  sortBy: 'featured',
};

const STORAGE_KEYS = {
  cart: 'ilm_bookstore_cart',
  wishlist: 'ilm_bookstore_wishlist',
  guestOrders: 'ilm_bookstore_guest_orders',
  guestSourcing: 'ilm_bookstore_guest_sourcing',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() =>
    readJsonStorage<CartItem[]>(STORAGE_KEYS.cart, []),
  );
  const [localWishlist, setLocalWishlist] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.wishlist, []),
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readJsonStorage<Order[]>(STORAGE_KEYS.guestOrders, []),
  );
  const [sourcingRequests, setSourcingRequests] = useState<SourcingRequest[]>(() =>
    readJsonStorage<SourcingRequest[]>(STORAGE_KEYS.guestSourcing, []),
  );

  const [activePage, setActivePage] = useState<AppPage>('home');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogFilters>(DEFAULT_FILTERS);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isAdmin = isVerifiedAdminUser(firebaseUser);
  const wishlistIds = userProfile ? userProfile.wishlistIds : localWishlist;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const loadSupabaseCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const activeCategories = await fetchActiveCategoriesFromSupabase();
      const activeBooks = await fetchActiveBooksFromSupabase({
        categories: activeCategories,
      });
      setCategories(activeCategories);
      setBooks(activeBooks);
    } catch (err) {
      console.error('Supabase catalog load failed:', err);
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'Unable to load books and categories from Supabase.',
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadSelectedBook = useCallback(async (bookId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const record = await fetchActiveBookByIdFromSupabase(bookId);
      setDetailBook(record);
    } catch (err) {
      console.error('Supabase book detail load failed:', err);
      setDetailError(
        err instanceof Error ? err.message : 'Unable to load book details from Supabase.',
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Load live books and categories from Supabase on startup
  useEffect(() => {
    void loadSupabaseCatalog();
  }, [loadSupabaseCatalog]);

  // Fetch live book record from Supabase when viewing a product detail page
  useEffect(() => {
    if (activePage !== 'book' || !selectedBookId) {
      setDetailBook(null);
      setDetailError(null);
      return;
    }
    void loadSelectedBook(selectedBookId);
  }, [activePage, loadSelectedBook, selectedBookId]);

  // Load store config & reviews from existing cloud service
  useEffect(() => {
    let active = true;
    void (async () => {
      const [cloudConfig, cloudReviews] = await Promise.all([
        fetchStoreConfigFromCloud(),
        fetchReviewsFromCloud(),
      ]);
      if (!active) return;
      setStoreConfig(cloudConfig);
      setReviews(cloudReviews);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist cart & local wishlist
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(localWishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [localWishlist]);

  // Auth listener & user cloud sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setUserProfile(null);
        setOrders(readJsonStorage<Order[]>(STORAGE_KEYS.guestOrders, []));
        setSourcingRequests(
          readJsonStorage<SourcingRequest[]>(STORAGE_KEYS.guestSourcing, []),
        );
        return;
      }

      try {
        const profile = await ensureUserProfile(
          user.uid,
          user.displayName || 'Reader',
          user.email || '',
        );
        // Merge any local wishlist items into cloud profile once
        const mergedWishlist = Array.from(
          new Set([...profile.wishlistIds, ...localWishlist]),
        );
        if (mergedWishlist.length !== profile.wishlistIds.length) {
          await updateUserProfileInCloud(user.uid, { wishlistIds: mergedWishlist });
          profile.wishlistIds = mergedWishlist;
        }
        setUserProfile(profile);

        if (isVerifiedAdminUser(user)) {
          const [allOrders, allSourcing] = await Promise.all([
            fetchAllOrdersForAdmin(),
            fetchSourcingRequestsForAdmin(),
          ]);
          setOrders(allOrders);
          setSourcingRequests(allSourcing);
        } else {
          const [userOrders, userSourcing] = await Promise.all([
            fetchUserOrdersFromCloud(user.uid),
            fetchUserSourcingRequests(user.uid),
          ]);
          setOrders(userOrders);
          setSourcingRequests(userSourcing);
        }
      } catch (err) {
        console.error('Error syncing account data:', err);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNavigate = useCallback(
    (
      page: AppPage,
      opts?: {
        bookId?: string;
        articleId?: string;
        filters?: Partial<CatalogFilters>;
      },
    ) => {
      setActivePage(page);
      if (opts?.bookId !== undefined) setSelectedBookId(opts.bookId);
      if (opts?.articleId !== undefined) setSelectedArticleId(opts.articleId);
      if (opts?.filters) {
        setFilters({ ...DEFAULT_FILTERS, ...opts.filters });
      } else if (page === 'catalog' && !opts?.filters) {
        setFilters(DEFAULT_FILTERS);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in successfully');
    } catch (err) {
      console.error('Sign-in failed:', err);
      showToast('Sign-in popup was closed or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    showToast('Signed out');
  };

  const handleToggleWishlist = async (bookId: string) => {
    const exists = wishlistIds.includes(bookId);
    const next = exists
      ? wishlistIds.filter((id) => id !== bookId)
      : [...wishlistIds, bookId];

    setLocalWishlist(next);
    if (firebaseUser && userProfile) {
      setUserProfile({ ...userProfile, wishlistIds: next });
      await updateUserProfileInCloud(firebaseUser.uid, { wishlistIds: next });
    }
    showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const handleAddToCart = (book: Book, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.bookId === book.id);
      if (existing) {
        return prev.map((item) =>
          item.bookId === book.id
            ? { ...item, quantity: Math.min(book.stock, item.quantity + quantity) }
            : item,
        );
      }
      return [...prev, { bookId: book.id, quantity: Math.min(book.stock, quantity) }];
    });
    showToast(`Added "${book.title}" to cart`);
  };

  const handleUpdateCartQty = (bookId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.bookId !== bookId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.bookId === bookId ? { ...item, quantity } : item)),
    );
  };

  const handleRemoveCartItem = (bookId: string) => {
    setCart((prev) => prev.filter((item) => item.bookId !== bookId));
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: PaymentMethod;
  }): Promise<Order> => {
    const items = cart
      .map((c) => {
        const b = books.find((book) => book.id === c.bookId);
        return b
          ? {
              bookId: b.id,
              title: b.title,
              author: b.author,
              price: b.price,
              quantity: c.quantity,
            }
          : null;
      })
      .filter((i): i is NonNullable<typeof i> => Boolean(i));

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingFee =
      subtotal >= storeConfig.freeShippingThreshold ? 0 : 79;
    const total = subtotal + shippingFee;
    const orderNumber = `ILM-${Math.floor(100000 + Math.random() * 900000)}`;

    let createdOrder: Order;
    if (firebaseUser && firebaseUser.emailVerified) {
      createdOrder = await createOrderInCloud({
        orderNumber,
        userId: firebaseUser.uid,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        state: payload.state,
        pincode: payload.pincode,
        paymentMethod: payload.paymentMethod,
        status: 'Placed',
        items,
        subtotal,
        shippingFee,
        total,
      });
    } else {
      const now = new Date().toISOString();
      createdOrder = {
        id: `guest_${Date.now()}`,
        orderNumber,
        userId: 'guest',
        ...payload,
        status: 'Placed',
        items,
        subtotal,
        shippingFee,
        total,
        createdAt: now,
        updatedAt: now,
      };
      const updatedGuest = [createdOrder, ...orders];
      window.localStorage.setItem(
        STORAGE_KEYS.guestOrders,
        JSON.stringify(updatedGuest),
      );
    }

    setOrders((prev) => [createdOrder, ...prev]);
    setCart([]);
    return createdOrder;
  };

  const handleSubmitReview = async (payload: {
    bookId: string;
    rating: number;
    title: string;
    comment: string;
    city: string;
  }) => {
    if (!firebaseUser) return;
    const newRev = await createReviewInCloud({
      bookId: payload.bookId,
      userId: firebaseUser.uid,
      authorName: userProfile?.displayName || firebaseUser.displayName || 'Reader',
      city: payload.city,
      rating: payload.rating,
      title: payload.title,
      comment: payload.comment,
      verifiedPurchase: true,
    });
    setReviews((prev) => [newRev, ...prev]);
    showToast('Review published');
  };

  const handleSubmitSourcing = async (payload: {
    requesterName: string;
    phone: string;
    bookTitle: string;
    authorOrPublisher: string;
    language: string;
    notes: string;
  }) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      const created = await createSourcingRequestInCloud({
        userId: firebaseUser.uid,
        ...payload,
      });
      setSourcingRequests((prev) => [created, ...prev]);
    } else {
      const created: SourcingRequest = {
        id: `src_local_${Date.now()}`,
        userId: 'guest',
        ...payload,
        status: 'Requested',
        createdAt: new Date().toISOString(),
      };
      const next = [created, ...sourcingRequests];
      setSourcingRequests(next);
      window.localStorage.setItem(STORAGE_KEYS.guestSourcing, JSON.stringify(next));
    }
    showToast('Sourcing request submitted');
  };

  const handleSubscribeNewsletter = async (email: string) => {
    try {
      await subscribeNewsletterInCloud(email);
    } catch {
      // Allow graceful confirmation if offline
    }
    showToast('Subscribed to Ilm Book Store updates');
  };

  // Admin handlers (persist to Firestore when verified admin, or update local demo state)
  const handleAdminSaveBook = async (book: Book) => {
    setBooks((prev) => {
      const exists = prev.some((b) => b.id === book.id);
      return exists
        ? prev.map((b) => (b.id === book.id ? book : b))
        : [book, ...prev];
    });
    if (isAdmin) {
      await saveBookToCloud(book);
    }
  };

  const handleAdminDeleteBook = async (bookId: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    if (isAdmin) {
      await deleteBookFromCloud(bookId);
    }
  };

  const handleAdminSaveStoreConfig = async (config: StoreConfig) => {
    setStoreConfig(config);
    if (isAdmin) {
      await saveStoreConfigToCloud(config);
    }
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
  ) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o)),
    );
    if (isAdmin && !orderId.startsWith('guest_')) {
      await updateOrderStatusInCloud(orderId, status);
    }
  };

  const handleAdminUpdateSourcingStatus = async (
    requestId: string,
    status: SourcingRequest['status'],
  ) => {
    setSourcingRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status } : r)),
    );
    if (isAdmin && !requestId.startsWith('src_local_')) {
      await updateSourcingStatusInCloud(requestId, status);
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const selectedBook =
    (detailBook &&
    (detailBook.id === selectedBookId || detailBook.slug === selectedBookId)
      ? detailBook
      : undefined) ||
    books.find((b) => b.id === selectedBookId || b.slug === selectedBookId);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C2420]">
        <Header
          books={books}
          categories={categories}
          catalogLoading={catalogLoading}
          storeConfig={storeConfig}
          cartCount={cartCount}
          wishlistCount={wishlistIds.length}
          userEmail={firebaseUser?.email}
          isAdmin={isAdmin}
          activePage={activePage}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
        />

        <div className="flex-1">
          {activePage === 'home' && (
            <HomePage
              books={books}
              categories={categories}
              reviews={reviews}
              storeConfig={storeConfig}
              wishlistIds={wishlistIds}
              loading={catalogLoading}
              error={catalogError}
              onRetry={() => void loadSupabaseCatalog()}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
              onSubmitSourcing={handleSubmitSourcing}
              onSubscribeNewsletter={handleSubscribeNewsletter}
            />
          )}

          {activePage === 'catalog' && (
            <CatalogPage
              books={books}
              categories={categories}
              loading={catalogLoading}
              error={catalogError}
              onRetry={() => void loadSupabaseCatalog()}
              filters={filters}
              wishlistIds={wishlistIds}
              onUpdateFilters={(next) => setFilters((prev) => ({ ...prev, ...next }))}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'book' && (
            <BookDetailPage
              book={selectedBook}
              books={books}
              reviews={reviews}
              storeConfig={storeConfig}
              wishlistIds={wishlistIds}
              loading={detailLoading || catalogLoading}
              error={detailError || catalogError}
              onRetry={() => {
                if (selectedBookId) void loadSelectedBook(selectedBookId);
                void loadSupabaseCatalog();
              }}
              isSignedIn={Boolean(authReady && firebaseUser)}
              onSignIn={handleSignIn}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onSubmitReview={handleSubmitReview}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'publishers' && (
            <PublishersPage books={books} onNavigate={handleNavigate} />
          )}

          {activePage === 'authors' && (
            <AuthorsPage books={books} onNavigate={handleNavigate} />
          )}

          {activePage === 'journal' && (
            <JournalPage
              books={books}
              selectedArticleId={selectedArticleId}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'wishlist' && (
            <WishlistPage
              books={books}
              wishlistIds={wishlistIds}
              loading={catalogLoading}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'checkout' && (
            <CheckoutPage
              books={books}
              cart={cart}
              storeConfig={storeConfig}
              userProfile={userProfile}
              isSignedIn={Boolean(authReady && firebaseUser)}
              onSignIn={handleSignIn}
              onPlaceOrder={handlePlaceOrder}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {activePage === 'account' && (
            <AccountPage
              isSignedIn={Boolean(authReady && firebaseUser)}
              isAdmin={isAdmin}
              userProfile={userProfile}
              orders={orders}
              sourcingRequests={sourcingRequests}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSaveProfile={async (updates) => {
                if (!firebaseUser || !userProfile) return;
                await updateUserProfileInCloud(firebaseUser.uid, updates);
                setUserProfile({ ...userProfile, ...updates });
              }}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {activePage === 'admin' && (
            <AdminDashboardPage
              books={books}
              orders={orders}
              sourcingRequests={sourcingRequests}
              storeConfig={storeConfig}
              isAdmin={isAdmin}
              userEmail={firebaseUser?.email}
              onSignIn={handleSignIn}
              onSaveBook={handleAdminSaveBook}
              onDeleteBook={handleAdminDeleteBook}
              onSaveStoreConfig={handleAdminSaveStoreConfig}
              onUpdateOrderStatus={handleAdminUpdateOrderStatus}
              onUpdateSourcingStatus={handleAdminUpdateSourcingStatus}
            />
          )}
        </div>

        <Footer
          storeConfig={storeConfig}
          categories={categories}
          onNavigate={handleNavigate}
        />

        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          books={books}
          cart={cart}
          storeConfig={storeConfig}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onCheckout={() => {
            setCartOpen(false);
            handleNavigate('checkout');
          }}
        />

        {/* Compact WhatsApp Quick-Help Button */}
        <a
          href={`https://wa.me/${storeConfig.whatsappNumber}?text=${encodeURIComponent(
            'Assalamu Alaikum Ilm Book Store, I have a question about a book.',
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-30 h-11 px-4 bg-[#144536] text-white text-xs font-semibold rounded-full shadow-lg hover:bg-[#0E3328] inline-flex items-center gap-2 transition-transform hover:scale-[1.03]"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp Help</span>
        </a>

        {/* Subtle Action Toast */}
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-5 z-50 px-4 py-2.5 bg-[#1C2420] text-white text-xs font-medium rounded-sm shadow-lg"
          >
            {toastMsg}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
