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
import { supabase } from './lib/supabase';
import {
  fetchActiveBestSellersFromSupabase,
  fetchActiveBookByIdFromSupabase,
  fetchActiveBooksFromSupabase,
  fetchActiveCategoriesFromSupabase,
  fetchApprovedCustomerReviewsFromSupabase,
  fetchHeroTrendingBooksFromSupabase,
  fetchStoreConfigFromSupabase,
  submitCustomerReviewToSupabase,
} from './services/supabaseCatalogService';
import {
  clearCustomerCart,
  checkCurrentAdminUser,
  ensureCustomerRecord,
  fetchCustomerCartItems,
  fetchCustomerOrdersFromSupabase,
  fetchCustomerWishlistBookIds,
  removeCustomerCartItem,
  removeCustomerWishlistItem,
  signInCustomerWithPassword,
  signOutSupabase,
  signUpCustomerWithPassword,
  updateCustomerRecord,
  upsertCustomerCartItem,
  addCustomerWishlistItem,
} from './services/supabaseAuthAndCustomerService';
import {
  createCheckoutOrderOnServer,
  loadRazorpayCheckoutScript,
  recordRazorpayFailureOnServer,
  verifyRazorpayPaymentOnServer,
} from './services/razorpayCheckoutService';
import {
  createReviewInCloud,
  createSourcingRequestInCloud,
  ensureUserProfile,
  fetchReviewsFromCloud,
  fetchStoreConfigFromCloud,
  fetchUserOrdersFromCloud,
  fetchUserSourcingRequests,
  subscribeNewsletterInCloud,
  updateUserProfileInCloud,
} from './services/storeService';
import type {
  AdminUser,
  AppPage,
  BestSellerRecord,
  Book,
  CartItem,
  CatalogFilters,
  Category,
  CustomerRecord,
  CustomerReview,
  HeroTrendingSlot,
  Order,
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
import { BestSellersPage } from './pages/BestSellersPage';
import { BookDetailPage } from './pages/BookDetailPage';
import {
  AuthorsPage,
  ContactPage,
  JournalPage,
  PublishersAndAuthorsPage,
  PublishersPage,
  WishlistPage,
} from './pages/DirectoriesAndJournalPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';

const DEFAULT_FILTERS: CatalogFilters = {
  search: '',
  language: 'All',
  category: 'All',
  categoryId: 'All',
  categoryTopic: undefined,
  categories: [],
  publisher: 'All',
  publishers: [],
  author: 'All',
  newArrivalsOnly: false,
  bestsellersOnly: false,
  inStockOnly: false,
  availability: 'all',
  minPrice: null,
  maxPrice: null,
  minDiscount: null,
  sortBy: 'popularity',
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

const PATH_TO_PAGE: Record<string, AppPage> = {
  '/': 'home',
  '/catalog': 'catalog',
  '/best-sellers': 'best-sellers',
  '/book': 'book',
  '/publishers': 'publishers',
  '/authors': 'authors',
  '/publishers-authors': 'publishers-authors',
  '/contact': 'contact',
  '/journal': 'journal',
  '/wishlist': 'wishlist',
  '/checkout': 'checkout',
  '/account': 'account',
  '/admin': 'admin',
  '/admin-login': 'admin-login',
};

function getPageFromPath(pathname: string): AppPage {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/category/') || clean.startsWith('/categories/')) {
    return 'catalog';
  }
  return PATH_TO_PAGE[clean] ?? 'home';
}

function getPathForPage(page: AppPage): string {
  return page === 'home' ? '/' : `/${page}`;
}

function parseFiltersFromLocation(pathname: string, search: string): CatalogFilters {
  const next: CatalogFilters = { ...DEFAULT_FILTERS };
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (cleanPath.startsWith('/category/') || cleanPath.startsWith('/categories/')) {
    const rawSlug = cleanPath.split('/').filter(Boolean)[1];
    if (rawSlug) {
      next.category = decodeURIComponent(rawSlug).replace(/-/g, ' ');
    }
  }

  const params = new URLSearchParams(search);
  const categoryParam = params.get('category');
  const categoryIdParam = params.get('categoryId');
  const topicParam = params.get('topic');
  const qParam = params.get('q');
  const newParam = params.get('new');
  const publisherParam = params.get('publisher');
  const authorParam = params.get('author');
  const languageParam = params.get('language');

  if (categoryParam) next.category = categoryParam;
  if (categoryIdParam) next.categoryId = categoryIdParam;
  if (topicParam) next.categoryTopic = topicParam;
  if (qParam) next.search = qParam;
  if (newParam === '1') next.newArrivalsOnly = true;
  if (publisherParam) next.publisher = publisherParam;
  if (authorParam) next.author = authorParam;
  if (languageParam) next.language = languageParam;

  return next;
}

function buildCatalogUrl(nextFilters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (nextFilters.category && nextFilters.category !== 'All') {
    params.set('category', nextFilters.category);
  } else if (nextFilters.categoryId && nextFilters.categoryId !== 'All') {
    params.set('categoryId', nextFilters.categoryId);
  }
  if (nextFilters.categoryTopic) params.set('topic', nextFilters.categoryTopic);
  if (nextFilters.search.trim()) params.set('q', nextFilters.search.trim());
  if (nextFilters.newArrivalsOnly) params.set('new', '1');
  if (nextFilters.publisher && nextFilters.publisher !== 'All') {
    params.set('publisher', nextFilters.publisher);
  }
  if (nextFilters.author && nextFilters.author !== 'All') {
    params.set('author', nextFilters.author);
  }
  if (nextFilters.language && nextFilters.language !== 'All') {
    params.set('language', nextFilters.language);
  }
  const qs = params.toString();
  return qs ? `/catalog?${qs}` : '/catalog';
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
  const [customerReviews, setCustomerReviews] = useState<CustomerReview[]>([]);
  const [heroTrendingSlots, setHeroTrendingSlots] = useState<HeroTrendingSlot[]>([]);
  const [heroTrendingLoading, setHeroTrendingLoading] = useState<boolean>(true);
  const [bestSellers, setBestSellers] = useState<BestSellerRecord[]>([]);
  const [bestSellersLoading, setBestSellersLoading] = useState<boolean>(true);
  const [bestSellersError, setBestSellersError] = useState<string | null>(null);
  const [reviewFormSignal, setReviewFormSignal] = useState(0);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [adminAuthChecked, setAdminAuthChecked] = useState(false);
  const [supabaseCustomer, setSupabaseCustomer] = useState<CustomerRecord | null>(null);
  const [customerWishlistIds, setCustomerWishlistIds] = useState<string[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() =>
    readJsonStorage<CartItem[]>(STORAGE_KEYS.cart, []),
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readJsonStorage<Order[]>(STORAGE_KEYS.guestOrders, []),
  );
  const [sourcingRequests, setSourcingRequests] = useState<SourcingRequest[]>(() =>
    readJsonStorage<SourcingRequest[]>(STORAGE_KEYS.guestSourcing, []),
  );

  const [activePage, setActivePage] = useState<AppPage>(() =>
    getPageFromPath(window.location.pathname),
  );
  const [catalogNavVersion, setCatalogNavVersion] = useState(0);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogFilters>(() =>
    parseFiltersFromLocation(window.location.pathname, window.location.search),
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isAdmin = Boolean(adminUser);
  const isCustomerSignedIn = Boolean(supabaseCustomer || (authReady && firebaseUser));
  const wishlistIds = supabaseCustomer
    ? customerWishlistIds
    : userProfile
      ? userProfile.wishlistIds
      : [];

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

  const loadSupabaseStoreConfig = useCallback(async () => {
    try {
      const supaConfig = await fetchStoreConfigFromSupabase();
      if (supaConfig) {
        setStoreConfig(supaConfig);
        return;
      }
    } catch {
      // Fallback gracefully if store_config table is not yet created
    }
    try {
      const cloudConfig = await fetchStoreConfigFromCloud();
      setStoreConfig(cloudConfig);
    } catch {
      setStoreConfig(DEFAULT_STORE_CONFIG);
    }
  }, []);

  // Load store config, reviews & hero trending books
  const loadSupabaseCustomerReviews = useCallback(async () => {
    try {
      const approved = await fetchApprovedCustomerReviewsFromSupabase();
      setCustomerReviews(approved);
    } catch {
      // Gracefully keep empty if reviews migration hasn't been executed yet
    }
  }, []);

  const loadSupabaseHeroTrendingBooks = useCallback(async () => {
    setHeroTrendingLoading(true);
    try {
      const slots = await fetchHeroTrendingBooksFromSupabase();
      setHeroTrendingSlots(slots);
    } catch (err) {
      console.error('Supabase hero trending books load failed:', err);
      setHeroTrendingSlots([]);
    } finally {
      setHeroTrendingLoading(false);
    }
  }, []);

  const loadSupabaseBestSellers = useCallback(async () => {
    setBestSellersLoading(true);
    setBestSellersError(null);
    try {
      const rows = await fetchActiveBestSellersFromSupabase();
      setBestSellers(rows);
    } catch (err) {
      console.error('Supabase best sellers load failed:', err);
      setBestSellersError(
        err instanceof Error ? err.message : 'Unable to load Best Sellers.',
      );
      setBestSellers([]);
    } finally {
      setBestSellersLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      await Promise.all([
        loadSupabaseStoreConfig(),
        loadSupabaseCustomerReviews(),
        loadSupabaseHeroTrendingBooks(),
        loadSupabaseBestSellers(),
      ]);
      const cloudReviews = await fetchReviewsFromCloud();
      if (!active) return;
      setReviews(cloudReviews);
    })();
    return () => {
      active = false;
    };
  }, [
    loadSupabaseBestSellers,
    loadSupabaseCustomerReviews,
    loadSupabaseHeroTrendingBooks,
    loadSupabaseStoreConfig,
  ]);

  // Persist guest cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  // Sync Supabase Auth (Admin verification + Customer wishlist, cart & orders)
  const syncSupabaseSession = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setAdminUser(null);
        setSupabaseCustomer(null);
        setCustomerWishlistIds([]);
        setAdminAuthChecked(true);
        return;
      }

      const verifiedAdmin = await checkCurrentAdminUser();
      setAdminUser(verifiedAdmin);
      setAdminAuthChecked(true);

      if (verifiedAdmin) {
        // Admin sessions stay separated from regular customer wishlist/cart state
        setSupabaseCustomer(null);
        setCustomerWishlistIds([]);
        return;
      }

      const customer = await ensureCustomerRecord(session.user);
      setSupabaseCustomer(customer);

      const savedAddr = readJsonStorage<{
        address?: string;
        city?: string;
        state?: string;
        pincode?: string;
      }>(`ilm_customer_addr_${customer.id}`, {});

      setUserProfile({
        uid: customer.authUserId,
        displayName: customer.fullName || 'Reader',
        email: customer.email,
        phone: customer.phone || '',
        address: savedAddr.address || '',
        city: savedAddr.city || '',
        state: savedAddr.state || '',
        pincode: savedAddr.pincode || '',
        wishlistIds: [],
        createdAt: customer.createdAt,
        updatedAt: customer.createdAt,
      });

      const [dbWishlist, dbCart, dbOrders] = await Promise.all([
        fetchCustomerWishlistBookIds(customer.id),
        fetchCustomerCartItems(customer.id),
        fetchCustomerOrdersFromSupabase(customer),
      ]);

      setCustomerWishlistIds(dbWishlist);
      setOrders(dbOrders);

      // Merge any pre-login guest cart items into customer's Supabase cart
      const guestCart = readJsonStorage<CartItem[]>(STORAGE_KEYS.cart, []);
      if (guestCart.length > 0 && dbCart.length === 0) {
        await Promise.all(
          guestCart.map((item) =>
            upsertCustomerCartItem(customer.id, item.bookId, item.quantity),
          ),
        );
        setCart(guestCart);
      } else if (dbCart.length > 0) {
        setCart(dbCart);
      }
    } catch (err) {
      console.error('Supabase session sync error:', err);
      setAdminAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void syncSupabaseSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncSupabaseSession();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [syncSupabaseSession]);

  // Sync browser Back/Forward navigation with SPA routes
  useEffect(() => {
    const onPopState = () => {
      setActivePage(getPageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Redirect unauthorised users attempting to view the admin route
  useEffect(() => {
    if (activePage === 'admin' && adminAuthChecked && !adminUser) {
      setActivePage('admin-login');
      if (window.location.pathname !== '/admin-login') {
        window.history.replaceState(null, '', '/admin-login');
      }
    }
  }, [activePage, adminAuthChecked, adminUser]);

  // Existing Firebase Auth listener (preserved for existing profiles/sourcing requests)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        return;
      }

      try {
        const profile = await ensureUserProfile(
          user.uid,
          user.displayName || 'Reader',
          user.email || '',
        );
        setUserProfile((prev) => prev ?? profile);

        const [userOrders, userSourcing] = await Promise.all([
          fetchUserOrdersFromCloud(user.uid),
          fetchUserSourcingRequests(user.uid),
        ]);
        setOrders((prev) => (prev.length > 0 ? prev : userOrders));
        setSourcingRequests(userSourcing);
      } catch (err) {
        console.error('Error syncing Firebase account data:', err);
      }
    });

    return () => unsubscribe();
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
      if (page === 'admin' && !adminUser) {
        setActivePage('admin-login');
        if (window.location.pathname !== '/admin-login') {
          window.history.pushState(null, '', '/admin-login');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setActivePage(page);
      if (page === 'catalog' || page === 'best-sellers') {
        setCatalogNavVersion((prev) => prev + 1);
      }

      const nextFilters =
        opts?.filters !== undefined
          ? { ...DEFAULT_FILTERS, ...opts.filters }
          : page === 'catalog'
            ? DEFAULT_FILTERS
            : null;

      const nextUrl =
        page === 'catalog' && nextFilters
          ? buildCatalogUrl(nextFilters)
          : getPathForPage(page);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }

      if (opts?.bookId !== undefined) setSelectedBookId(opts.bookId);
      if (opts?.articleId !== undefined) setSelectedArticleId(opts.articleId);
      if (nextFilters) {
        setFilters(nextFilters);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [adminUser],
  );

  useEffect(() => {
    const handlePopState = () => {
      const nextPage = getPageFromPath(window.location.pathname);
      setActivePage(nextPage);
      if (nextPage === 'catalog') {
        setFilters(
          parseFiltersFromLocation(window.location.pathname, window.location.search),
        );
        setCatalogNavVersion((prev) => prev + 1);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSignIn = async () => {
    handleNavigate('account');
  };

  const handleSignOut = async () => {
    await signOutSupabase();
    if (firebaseUser) {
      await signOutAccount();
    }
    setAdminUser(null);
    setSupabaseCustomer(null);
    setCustomerWishlistIds([]);
    setUserProfile(null);
    setCart([]);
    window.localStorage.removeItem(STORAGE_KEYS.cart);
    setOrders(readJsonStorage<Order[]>(STORAGE_KEYS.guestOrders, []));
    showToast('Signed out');
  };

  const handleToggleWishlist = async (bookId: string) => {
    if (!supabaseCustomer) {
      showToast('Please sign in to save books to your wishlist');
      handleNavigate('account');
      return;
    }

    const exists = customerWishlistIds.includes(bookId);
    const next = exists
      ? customerWishlistIds.filter((id) => id !== bookId)
      : [...customerWishlistIds, bookId];

    setCustomerWishlistIds(next);
    try {
      if (exists) {
        await removeCustomerWishlistItem(supabaseCustomer.id, bookId);
        showToast('Removed from wishlist');
      } else {
        await addCustomerWishlistItem(supabaseCustomer.id, bookId);
        showToast('Saved to wishlist');
      }
    } catch (err) {
      setCustomerWishlistIds(customerWishlistIds);
      showToast(err instanceof Error ? err.message : 'Unable to update wishlist');
    }
  };

  const handleAddToCart = (book: Book, quantity: number) => {
    const currentItem = cart.find((item) => item.bookId === book.id);
    const nextQty = currentItem
      ? Math.min(book.stock, currentItem.quantity + quantity)
      : Math.min(book.stock, quantity);

    setCart((prev) => {
      if (currentItem) {
        return prev.map((item) =>
          item.bookId === book.id ? { ...item, quantity: nextQty } : item,
        );
      }
      return [...prev, { bookId: book.id, quantity: nextQty }];
    });

    if (supabaseCustomer) {
      void upsertCustomerCartItem(supabaseCustomer.id, book.id, nextQty);
    }
    showToast(`Added "${book.title}" to cart`);
  };

  const handleUpdateCartQty = (bookId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.bookId !== bookId));
      if (supabaseCustomer) {
        void removeCustomerCartItem(supabaseCustomer.id, bookId);
      }
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.bookId === bookId ? { ...item, quantity } : item)),
    );
    if (supabaseCustomer) {
      void upsertCustomerCartItem(supabaseCustomer.id, bookId, quantity);
    }
  };

  const handleRemoveCartItem = (bookId: string) => {
    setCart((prev) => prev.filter((item) => item.bookId !== bookId));
    if (supabaseCustomer) {
      void removeCustomerCartItem(supabaseCustomer.id, bookId);
    }
  };

  const handlePlaceOrder = async (payload: {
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
  }): Promise<Order> => {
    const cartPayload = cart.map((c) => ({
      bookId: c.bookId,
      quantity: c.quantity,
    }));

    const serverOrder = await createCheckoutOrderOnServer({
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      phone: payload.phone,
      address: payload.address,
      area: payload.area,
      city: payload.city,
      state: payload.state,
      pincode: payload.pincode,
      orderNote: payload.orderNote,
      paymentMethod:
        payload.paymentMethod === 'Cash on Delivery' ? 'Cash on Delivery' : 'Razorpay',
      items: cartPayload,
    });

    const mappedItems = serverOrder.items.map((item) => ({
      bookId: item.bookId,
      title: item.title,
      author: item.author,
      price: item.unitPrice,
      quantity: item.quantity,
    }));

    const fullAddress = `${payload.address}, ${payload.area}`;

    if (serverOrder.mode === 'cod') {
      if (supabaseCustomer) {
        await clearCustomerCart(supabaseCustomer.id);
      }
      setCart([]);
      void loadSupabaseCatalog();

      const now = new Date().toISOString();
      const codOrder: Order = {
        id: serverOrder.orderId,
        orderNumber: serverOrder.orderNumber,
        userId: supabaseCustomer?.authUserId || 'guest',
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        phone: payload.phone,
        address: fullAddress,
        area: payload.area,
        city: payload.city,
        state: payload.state,
        pincode: payload.pincode,
        orderNote: payload.orderNote,
        paymentMethod: 'Cash on Delivery',
        paymentStatus: serverOrder.paymentStatus || 'Pending COD',
        status: 'Confirmed',
        items: mappedItems,
        subtotal: serverOrder.subtotal,
        shippingFee: serverOrder.shippingFee,
        total: serverOrder.total,
        createdAt: now,
        updatedAt: now,
      };
      setOrders((prev) => [codOrder, ...prev]);
      return codOrder;
    }

    if (!serverOrder.keyId || !serverOrder.razorpayOrderId || !serverOrder.failureToken || !serverOrder.amountPaise) {
      throw new Error('Server did not return valid Razorpay order details.');
    }

    await loadRazorpayCheckoutScript();
    if (!window.Razorpay) {
      throw new Error('Razorpay Checkout could not be initialized.');
    }

    const verifiedResult = await new Promise<Awaited<ReturnType<typeof verifyRazorpayPaymentOnServer>>>(
      (resolve, reject) => {
        let settled = false;
        const rzp = new window.Razorpay!({
          key: serverOrder.keyId,
          amount: serverOrder.amountPaise,
          currency: serverOrder.currency || 'INR',
          name: 'Ilm Book Store',
          description: `Order #${serverOrder.orderNumber}`,
          order_id: serverOrder.razorpayOrderId,
          prefill: {
            name: payload.customerName,
            email: payload.customerEmail,
            contact: payload.phone.replace(/\s+/g, ''),
          },
          notes: {
            order_number: serverOrder.orderNumber,
          },
          theme: {
            color: '#144536',
          },
          modal: {
            ondismiss: () => {
              if (!settled) {
                settled = true;
                void recordRazorpayFailureOnServer({
                  razorpay_order_id: serverOrder.razorpayOrderId!,
                  failure_token: serverOrder.failureToken!,
                  reason: 'Checkout popup closed before completing payment',
                }).finally(() => {
                  void loadSupabaseCatalog();
                });
                reject(
                  new Error(
                    'Payment popup was closed before completion. No payment was charged or confirmed.',
                  ),
                );
              }
            },
          },
          handler: async (response: {
            razorpay_order_id?: string;
            razorpay_payment_id?: string;
            razorpay_signature?: string;
          }) => {
            if (settled) return;
            settled = true;
            try {
              const verifyRes = await verifyRazorpayPaymentOnServer({
                razorpay_order_id: String(response.razorpay_order_id || serverOrder.razorpayOrderId),
                razorpay_payment_id: String(response.razorpay_payment_id || ''),
                razorpay_signature: String(response.razorpay_signature || ''),
              });
              resolve(verifyRes);
            } catch (verifyErr) {
              reject(verifyErr);
            }
          },
        });

        rzp.on('payment.failed', (failureRes) => {
          const errObj = (failureRes?.error || {}) as Record<string, unknown>;
          const metaObj = (errObj?.metadata || {}) as Record<string, unknown>;
          const reason = String(
            errObj.description || errObj.reason || 'Payment failed in Razorpay.',
          );
          void recordRazorpayFailureOnServer({
            razorpay_order_id: String(metaObj.order_id || serverOrder.razorpayOrderId),
            failure_token: serverOrder.failureToken!,
            razorpay_payment_id: metaObj.payment_id ? String(metaObj.payment_id) : undefined,
            reason,
          }).finally(() => {
            void loadSupabaseCatalog();
          });
          if (!settled) {
            settled = true;
            reject(new Error(`Payment failed: ${reason}`));
          }
        });

        rzp.open();
      },
    );

    if (supabaseCustomer) {
      await clearCustomerCart(supabaseCustomer.id);
    }
    setCart([]);
    void loadSupabaseCatalog();

    const now = new Date().toISOString();
    const paidOrder: Order = {
      id: verifiedResult.order_id || serverOrder.orderId,
      orderNumber: verifiedResult.order_number || serverOrder.orderNumber,
      userId: supabaseCustomer?.authUserId || 'guest',
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      phone: payload.phone,
      address: fullAddress,
      area: payload.area,
      city: payload.city,
      state: payload.state,
      pincode: payload.pincode,
      orderNote: payload.orderNote,
      paymentMethod: 'UPI / Card',
      paymentStatus: verifiedResult.payment_status || 'Paid',
      razorpayOrderId: verifiedResult.razorpay_order_id || serverOrder.razorpayOrderId,
      razorpayPaymentId: verifiedResult.razorpay_payment_id,
      status: 'Confirmed',
      items: mappedItems,
      subtotal: Number(verifiedResult.subtotal_amount ?? serverOrder.subtotal),
      shippingFee: Number(verifiedResult.shipping_fee ?? serverOrder.shippingFee),
      total: Number(verifiedResult.total_amount ?? serverOrder.total),
      createdAt: now,
      updatedAt: now,
    };

    setOrders((prev) => [paidOrder, ...prev]);
    return paidOrder;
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

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const selectedBook =
    (detailBook &&
      (detailBook.id === selectedBookId || detailBook.slug === selectedBookId)
      ? detailBook
      : undefined) ||
    books.find((b) => b.id === selectedBookId || b.slug === selectedBookId);

  if (activePage === 'admin' && !adminAuthChecked) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-4">
        <div className="bg-white border border-[#E4DFD5] rounded-2xl px-8 py-6 text-center shadow-xs">
          <p className="font-serif text-lg font-bold text-[#1C2420]">
            Ilm Book Store Admin
          </p>
          <p className="text-xs text-[#525E57] mt-1">
            Verifying administrator session...
          </p>
        </div>
      </div>
    );
  }

  if (activePage === 'admin' && adminUser) {
    return (
      <ErrorBoundary>
        <AdminDashboardPage
          adminUser={adminUser}
          storeConfig={storeConfig}
          onStorefrontRefresh={async () => {
            await Promise.all([
              loadSupabaseCatalog(),
              loadSupabaseStoreConfig(),
              loadSupabaseCustomerReviews(),
              loadSupabaseHeroTrendingBooks(),
              loadSupabaseBestSellers(),
            ]);
          }}
          onSignOut={async () => {
            await signOutSupabase();
            setAdminUser(null);
            setActivePage('admin-login');
            window.history.replaceState(null, '', '/admin-login');
            showToast('Signed out of Admin Portal');
          }}
          onBackToStore={() => handleNavigate('home')}
        />
      </ErrorBoundary>
    );
  }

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
          userEmail={supabaseCustomer?.email || firebaseUser?.email || adminUser?.email}
          isAdmin={isAdmin}
          activePage={activePage}
          isNewArrivalsActive={activePage === 'catalog' && filters.newArrivalsOnly}
          showAnnouncement={showAnnouncement}
          onDismissAnnouncement={() => setShowAnnouncement(false)}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
        />

        <div className="flex-1">
          {activePage === 'home' && (
            <HomePage
              books={books}
              categories={categories}
              reviews={reviews}
              customerReviews={customerReviews}
              heroTrendingSlots={heroTrendingSlots}
              heroTrendingLoading={heroTrendingLoading}
              openReviewFormSignal={reviewFormSignal}
              showAnnouncement={showAnnouncement}
              onDismissAnnouncement={() => setShowAnnouncement(false)}
              storeConfig={storeConfig}
              wishlistIds={wishlistIds}
              loading={catalogLoading}
              error={catalogError}
              onRetry={() => void loadSupabaseCatalog()}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
              onSubscribeNewsletter={handleSubscribeNewsletter}
              onSubmitCustomerReview={submitCustomerReviewToSupabase}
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
              onUpdateFilters={(next) =>
                setFilters((prev) => {
                  const updated = { ...prev, ...next };
                  const nextUrl = buildCatalogUrl(updated);
                  const currentUrl = `${window.location.pathname}${window.location.search}`;
                  if (currentUrl !== nextUrl) {
                    window.history.replaceState(null, '', nextUrl);
                  }
                  return updated;
                })
              }
              onResetFilters={() => {
                setFilters(DEFAULT_FILTERS);
                if (`${window.location.pathname}${window.location.search}` !== '/catalog') {
                  window.history.replaceState(null, '', '/catalog');
                }
              }}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
              navigationKey={catalogNavVersion}
            />
          )}

          {activePage === 'best-sellers' && (
            <BestSellersPage
              bestSellers={bestSellers}
              categories={categories}
              wishlistIds={wishlistIds}
              loading={bestSellersLoading}
              error={bestSellersError}
              onRetry={() => void loadSupabaseBestSellers()}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onNavigate={handleNavigate}
              navigationKey={catalogNavVersion}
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
              isSignedIn={isCustomerSignedIn}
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

          {activePage === 'publishers-authors' && (
            <PublishersAndAuthorsPage books={books} onNavigate={handleNavigate} />
          )}

          {activePage === 'contact' && (
            <ContactPage
              storeConfig={storeConfig}
              onSubmitSourcing={handleSubmitSourcing}
            />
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
              isSignedIn={Boolean(supabaseCustomer)}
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
              isSignedIn={isCustomerSignedIn}
              onSignIn={handleSignIn}
              onUpdateCartQty={handleUpdateCartQty}
              onRemoveCartItem={handleRemoveCartItem}
              onPlaceOrder={handlePlaceOrder}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {activePage === 'account' && (
            <AccountPage
              isSignedIn={Boolean(supabaseCustomer || (authReady && firebaseUser))}
              isAdmin={isAdmin}
              userProfile={userProfile}
              orders={orders}
              sourcingRequests={sourcingRequests}
              onSignInCustomer={async (email, password) => {
                const { customer } = await signInCustomerWithPassword(email, password);
                setSupabaseCustomer(customer);
                await syncSupabaseSession();
                showToast('Signed in to your customer account');
              }}
              onSignUpCustomer={async (params) => {
                const res = await signUpCustomerWithPassword(params);
                if (!res.needsEmailConfirmation && res.customer) {
                  setSupabaseCustomer(res.customer);
                  await syncSupabaseSession();
                  showToast('Customer account created');
                }
                return { needsEmailConfirmation: res.needsEmailConfirmation };
              }}
              onSignOut={handleSignOut}
              onSaveProfile={async (updates) => {
                if (supabaseCustomer) {
                  const updated = await updateCustomerRecord(supabaseCustomer.id, {
                    fullName: updates.displayName,
                    phone: updates.phone,
                  });
                  setSupabaseCustomer(updated);
                  window.localStorage.setItem(
                    `ilm_customer_addr_${supabaseCustomer.id}`,
                    JSON.stringify({
                      address: updates.address,
                      city: updates.city,
                      state: updates.state,
                      pincode: updates.pincode,
                    }),
                  );
                }
                if (firebaseUser) {
                  await updateUserProfileInCloud(firebaseUser.uid, updates);
                }
                setUserProfile((prev) =>
                  prev
                    ? { ...prev, ...updates }
                    : {
                      uid: supabaseCustomer?.authUserId || firebaseUser?.uid || '',
                      displayName: updates.displayName,
                      email: supabaseCustomer?.email || firebaseUser?.email || '',
                      phone: updates.phone,
                      address: updates.address,
                      city: updates.city,
                      state: updates.state,
                      pincode: updates.pincode,
                      wishlistIds: [],
                      createdAt: supabaseCustomer?.createdAt || new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    },
                );
              }}
              onNavigate={(p) => handleNavigate(p)}
            />
          )}

          {(activePage === 'admin-login' || (activePage === 'admin' && !adminUser)) && (
            <AdminLoginPage
              onLoginSuccess={async (verifiedAdmin) => {
                setAdminUser(verifiedAdmin);
                setAdminAuthChecked(true);
                setActivePage('admin');
                window.history.replaceState(null, '', '/admin');
                showToast(`Signed in as ${verifiedAdmin.fullName}`);
              }}
              onNavigateHome={() => handleNavigate('home')}
            />
          )}
        </div>

        <Footer
          storeConfig={storeConfig}
          categories={categories}
          isAdmin={isAdmin}
          onNavigate={handleNavigate}
          onOpenWriteReview={() => {
            handleNavigate('home');
            setReviewFormSignal((n) => n + 1);
          }}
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
