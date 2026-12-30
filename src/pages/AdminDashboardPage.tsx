import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  FolderTree,
  Heart,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  addBestSellerForAdmin,
  deleteAdminReview,
  deleteBookForAdmin,
  deleteCategorySafelyForAdmin,
  fetchAdminCarts,
  fetchAdminCustomers,
  fetchAdminOrders,
  fetchAdminReviews,
  fetchAdminWishlists,
  fetchAllBooksForAdmin,
  fetchAllCategoriesForAdmin,
  fetchBestSellersForAdmin,
  fetchHeroTrendingBooksForAdmin,
  patchBookFlagsForAdmin,
  removeBestSellerForAdmin,
  saveBookForAdmin,
  saveCategoryForAdmin,
  saveHeroTrendingBooksForAdmin,
  saveStoreConfigInSupabase,
  updateAdminOrderStatus,
  updateAdminReview,
  updateBestSellerForAdmin,
  uploadStoreImage,
} from '../services/supabaseAdminService';
import { BestSellersAdminSection } from '../components/BestSellersAdminSection';
import { HeroTrendingAdminSection } from '../components/HeroTrendingAdminSection';
import type {
  AdminCartRecord,
  AdminCustomerSummary,
  AdminOrderRecord,
  AdminUser,
  AdminWishlistRecord,
  BestSellerRecord,
  Book,
  Category,
  CustomerReview,
  CustomerReviewStatus,
  HeroTrendingSlot,
  StoreConfig,
} from '../types';

type AdminSection =
  | 'overview'
  | 'books'
  | 'categories'
  | 'new-arrivals'
  | 'best-sellers'
  | 'hero-trending'
  | 'orders'
  | 'reviews'
  | 'customers'
  | 'wishlists'
  | 'cart'
  | 'settings';

interface AdminDashboardPageProps {
  adminUser: AdminUser;
  storeConfig: StoreConfig;
  onStorefrontRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToStore: () => void;
}

const STARTER_CATEGORY_NAMES = [
  'Children Islamic Books',
  'Prophets Stories',
  'Quran Tafseer',
  'Urdu Novels',
];

const LANGUAGES = [
  'English',
  'Urdu',
  'Arabic',
  'Arabic & English',
  'Arabic & Urdu',
  'Hindi',
  'Bilingual',
];

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

const EMPTY_BOOK_FORM = {
  id: '' as string,
  title: '',
  author: '',
  publisher: 'Ilm Book Store',
  language: 'English',
  categoryId: '',
  description: '',
  sellingPrice: '',
  originalPrice: '',
  stock: '10',
  isbn: '',
  imageUrl: '',
  isActive: true,
  isFeatured: false,
  isNewArrival: false,
  newArrivalOrder: '0',
};

const EMPTY_CATEGORY_FORM = {
  id: '',
  name: '',
  description: '',
  imageUrl: '',
  isActive: true,
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  adminUser,
  storeConfig,
  onStorefrontRefresh,
  onSignOut,
  onBackToStore,
}) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Core data state
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [wishlists, setWishlists] = useState<AdminWishlistRecord[]>([]);
  const [carts, setCarts] = useState<AdminCartRecord[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [savedHeroSlots, setSavedHeroSlots] = useState<HeroTrendingSlot[]>(
    ([1, 2, 3, 4] as const).map((pos) => ({ position: pos, bookId: null, book: null })),
  );
  const [heroSlotsDraft, setHeroSlotsDraft] = useState<HeroTrendingSlot[]>(
    ([1, 2, 3, 4] as const).map((pos) => ({ position: pos, bookId: null, book: null })),
  );
  const [heroTableMissing, setHeroTableMissing] = useState(false);
  const [bestSellers, setBestSellers] = useState<BestSellerRecord[]>([]);
  const [bestSellersTableMissing, setBestSellersTableMissing] = useState(false);
  const [pendingNavSection, setPendingNavSection] = useState<AdminSection | null>(null);

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Manage Books UI state
  const [bookSearch, setBookSearch] = useState('');
  const [bookCategoryFilter, setBookCategoryFilter] = useState('all');
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showBookForm, setShowBookForm] = useState(false);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);
  const [uploadingBookImage, setUploadingBookImage] = useState(false);

  // Categories UI state
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [managingCategoryBooks, setManagingCategoryBooks] = useState<Category | null>(null);

  // New Arrivals UI state
  const [selectedBookForNewArrival, setSelectedBookForNewArrival] = useState('');

  // Orders & Customers filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [customerSearch, setCustomerSearch] = useState('');

  // Customer Reviews management state
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | CustomerReviewStatus>('all');
  const [reviewSearch, setReviewSearch] = useState('');
  const [editingReview, setEditingReview] = useState<CustomerReview | null>(null);

  // Storefront Settings form
  const [configDraft, setConfigDraft] = useState<StoreConfig>(storeConfig);
  const [announcementsText, setAnnouncementsText] = useState(
    (storeConfig.announcements || []).join('\n'),
  );

  useEffect(() => {
    setConfigDraft(storeConfig);
    setAnnouncementsText((storeConfig.announcements || []).join('\n'));
  }, [storeConfig]);

  const notify = (type: 'success' | 'error', message: string) => {
    setStatusBanner({ type, message });
  };

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        bookRows,
        categoryRows,
        orderRows,
        customerRows,
        wishlistRows,
        cartRows,
        reviewRows,
        heroResult,
        bestSellersResult,
      ] = await Promise.all([
        fetchAllBooksForAdmin(),
        fetchAllCategoriesForAdmin(),
        fetchAdminOrders(),
        fetchAdminCustomers(),
        fetchAdminWishlists(),
        fetchAdminCarts(),
        fetchAdminReviews(),
        fetchHeroTrendingBooksForAdmin(),
        fetchBestSellersForAdmin(),
      ]);

      setBooks(bookRows);
      setCategories(categoryRows);
      setOrders(orderRows);
      setCustomers(customerRows);
      setWishlists(wishlistRows);
      setCarts(cartRows);
      setReviews(reviewRows);
      setSavedHeroSlots(heroResult.slots);
      setHeroSlotsDraft(heroResult.slots);
      setHeroTableMissing(heroResult.tableMissing);
      setBestSellers(bestSellersResult.items);
      setBestSellersTableMissing(bestSellersResult.tableMissing);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to load admin dashboard records.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  // Derived collections
  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return books.filter((book) => {
      if (bookStatusFilter === 'active' && book.isActive === false) return false;
      if (bookStatusFilter === 'inactive' && book.isActive !== false) return false;
      if (bookCategoryFilter !== 'all' && book.categoryId !== bookCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.publisher.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [books, bookSearch, bookCategoryFilter, bookStatusFilter]);

  const newArrivalBooks = useMemo(
    () =>
      books
        .filter((b) => b.isNewArrival)
        .sort(
          (a, b) =>
            (a.newArrivalOrder ?? 0) - (b.newArrivalOrder ?? 0) ||
            (b.createdAt || '').localeCompare(a.createdAt || ''),
        ),
    [books],
  );

  const nonNewArrivalBooks = useMemo(
    () => books.filter((b) => !b.isNewArrival),
    [books],
  );

  const missingStarterCategories = useMemo(
    () =>
      STARTER_CATEGORY_NAMES.filter(
        (name) =>
          !categories.some(
            (cat) => cat.name.trim().toLowerCase() === name.toLowerCase(),
          ),
      ),
    [categories],
  );

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter(
      (order) => order.orderStatus.toLowerCase() === orderStatusFilter.toLowerCase(),
    );
  }, [orders, orderStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q),
    );
  }, [customers, customerSearch]);

  const categoryBookCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const book of books) {
      if (book.categoryId) {
        map.set(book.categoryId, (map.get(book.categoryId) ?? 0) + 1);
      }
    }
    return map;
  }, [books]);

  const overviewStats = useMemo(() => {
    const activeBooksCount = books.filter((b) => b.isActive !== false).length;
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const lowStockBooks = books.filter((b) => b.stock <= 3);
    return {
      totalBooks: books.length,
      activeBooksCount,
      categoriesCount: categories.length,
      newArrivalsCount: newArrivalBooks.length,
      ordersCount: orders.length,
      totalRevenue,
      customersCount: customers.length,
      wishlistsCount: wishlists.length,
      cartsCount: carts.length,
      lowStockBooks,
    };
  }, [books, categories, newArrivalBooks, orders, customers, wishlists, carts]);

  // ---------------------------------------------------------------------------
  // Handlers: Books
  // ---------------------------------------------------------------------------

  const openNewBookForm = () => {
    setBookForm({
      ...EMPTY_BOOK_FORM,
      categoryId: categories[0]?.id || '',
    });
    setShowBookForm(true);
  };

  const openEditBookForm = (book: Book) => {
    setBookForm({
      id: book.id,
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      language: book.language || 'English',
      categoryId: book.categoryId || '',
      description: book.description || '',
      sellingPrice: String(book.price),
      originalPrice: String(book.originalPrice || book.price),
      stock: String(book.stock),
      isbn: book.isbn || '',
      imageUrl: book.imageUrl || '',
      isActive: book.isActive !== false,
      isFeatured: Boolean(book.isFeatured),
      isNewArrival: Boolean(book.isNewArrival),
      newArrivalOrder: String(book.newArrivalOrder ?? 0),
    });
    setShowBookForm(true);
  };

  const handleBookImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBookImage(true);
    try {
      const publicUrl = await uploadStoreImage(file, 'books');
      setBookForm((prev) => ({ ...prev, imageUrl: publicUrl }));
      notify('success', 'Book cover image uploaded successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingBookImage(false);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.author.trim()) {
      notify('error', 'Book title and author name are required.');
      return;
    }

    setBusyAction('save-book');
    try {
      await saveBookForAdmin({
        id: bookForm.id || undefined,
        title: bookForm.title,
        author: bookForm.author,
        publisher: bookForm.publisher,
        language: bookForm.language,
        categoryId: bookForm.categoryId || null,
        description: bookForm.description,
        sellingPrice: Number(bookForm.sellingPrice || 0),
        originalPrice: Number(bookForm.originalPrice || bookForm.sellingPrice || 0),
        stock: Number(bookForm.stock || 0),
        isbn: bookForm.isbn,
        imageUrl: bookForm.imageUrl || null,
        isActive: bookForm.isActive,
        isFeatured: bookForm.isFeatured,
        isNewArrival: bookForm.isNewArrival,
        newArrivalOrder: Number(bookForm.newArrivalOrder || 0),
      });

      setShowBookForm(false);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify(
        'success',
        bookForm.id
          ? 'Book updated and published to storefront.'
          : 'New book added and synced with storefront.',
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save book.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleBookFlag = async (
    book: Book,
    field: 'is_active' | 'is_featured' | 'is_new_arrival',
    value: boolean,
  ) => {
    setBusyAction(`flag-${book.id}-${field}`);
    try {
      await patchBookFlagsForAdmin(book.id, { [field]: value });
      await loadAllAdminData();
      await onStorefrontRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update book flag.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    if (!window.confirm(`Delete "${book.title}" permanently?`)) return;
    setBusyAction(`delete-book-${book.id}`);
    try {
      await deleteBookForAdmin(book.id);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', `"${book.title}" deleted.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete book.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Categories
  // ---------------------------------------------------------------------------

  const openNewCategoryForm = () => {
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setShowCategoryForm(true);
  };

  const openEditCategoryForm = (cat: Category) => {
    setCategoryForm({
      id: cat.id,
      name: cat.name,
      description: cat.description || '',
      imageUrl: cat.imageUrl || '',
      isActive: cat.isActive,
    });
    setShowCategoryForm(true);
  };

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCategoryImage(true);
    try {
      const publicUrl = await uploadStoreImage(file, 'categories');
      setCategoryForm((prev) => ({ ...prev, imageUrl: publicUrl }));
      notify('success', 'Category image uploaded successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingCategoryImage(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-category');
    try {
      await saveCategoryForAdmin({
        id: categoryForm.id || undefined,
        name: categoryForm.name,
        description: categoryForm.description,
        imageUrl: categoryForm.imageUrl || null,
        isActive: categoryForm.isActive,
      });
      setShowCategoryForm(false);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', 'Book category saved successfully.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedStarterCategories = async () => {
    setBusyAction('seed-categories');
    try {
      for (const name of missingStarterCategories) {
        await saveCategoryForAdmin({ name, isActive: true });
      }
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', 'Starter categories added without duplicates.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to seed categories.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setBusyAction(`delete-cat-${cat.id}`);
    try {
      await deleteCategorySafelyForAdmin(cat.id);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', `Category "${cat.name}" removed.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleAssignBookToCategory = async (bookId: string, categoryId: string | null) => {
    setBusyAction(`assign-${bookId}`);
    try {
      await patchBookFlagsForAdmin(bookId, { category_id: categoryId });
      await loadAllAdminData();
      await onStorefrontRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to update book category.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: New Arrivals
  // ---------------------------------------------------------------------------

  const handleAddToNewArrivals = async () => {
    if (!selectedBookForNewArrival) return;
    setBusyAction('add-new-arrival');
    try {
      const nextOrder =
        newArrivalBooks.reduce((max, b) => Math.max(max, b.newArrivalOrder ?? 0), 0) + 1;
      await patchBookFlagsForAdmin(selectedBookForNewArrival, {
        is_new_arrival: true,
        new_arrival_order: nextOrder,
      });
      setSelectedBookForNewArrival('');
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', 'Book added to New Arrivals.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to add to New Arrivals.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleMoveNewArrival = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newArrivalBooks.length) return;
    const reordered = [...newArrivalBooks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setBusyAction('reorder-new-arrivals');
    try {
      await Promise.all(
        reordered.map((book, idx) =>
          patchBookFlagsForAdmin(book.id, { new_arrival_order: idx + 1 }),
        ),
      );
      await loadAllAdminData();
      await onStorefrontRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to reorder New Arrivals.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleHomepageNewArrivals = async (show: boolean) => {
    setBusyAction('toggle-homepage-new-arrivals');
    try {
      const nextConfig: StoreConfig = {
        ...configDraft,
        showNewArrivals: show,
      };
      await saveStoreConfigInSupabase(nextConfig);
      setConfigDraft(nextConfig);
      await onStorefrontRefresh();
      notify(
        'success',
        show
          ? 'New Arrivals section is now visible on the homepage.'
          : 'New Arrivals section is now hidden from the homepage.',
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update homepage visibility.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Orders & Settings
  // ---------------------------------------------------------------------------

  const handleOrderStatusChange = async (orderId: string, nextStatus: string) => {
    setBusyAction(`order-${orderId}`);
    try {
      await updateAdminOrderStatus(orderId, nextStatus);
      await loadAllAdminData();
      notify('success', `Order status updated to ${nextStatus}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setBusyAction(null);
    }
  };

  // ---------------------------------------------------------------------------
  // Handlers: Customer Reviews
  // ---------------------------------------------------------------------------

  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === 'pending').length,
    [reviews],
  );

  const approvedReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === 'approved').length,
    [reviews],
  );

  const rejectedReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === 'rejected').length,
    [reviews],
  );

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (reviewStatusFilter !== 'all' && rev.status !== reviewStatusFilter) return false;
      if (!q) return true;
      return (
        rev.customerName.toLowerCase().includes(q) ||
        (rev.customerEmail || '').toLowerCase().includes(q) ||
        rev.reviewTitle.toLowerCase().includes(q) ||
        rev.reviewMessage.toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewSearch, reviewStatusFilter]);

  const handleReviewStatusChange = async (
    review: CustomerReview,
    nextStatus: CustomerReviewStatus,
  ) => {
    setBusyAction(`review-${review.id}`);
    try {
      await updateAdminReview(review.id, {
        status: nextStatus,
        ...(nextStatus !== 'approved' ? { is_featured: false } : {}),
      });
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', `Review marked as ${nextStatus}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update review status.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleReviewFeatured = async (review: CustomerReview) => {
    setBusyAction(`review-feature-${review.id}`);
    try {
      await updateAdminReview(review.id, {
        is_featured: !review.isFeatured,
      });
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify(
        'success',
        review.isFeatured
          ? 'Review removed from featured homepage highlights.'
          : 'Review marked as featured for homepage display.',
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update featured flag.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveEditedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    setBusyAction('save-review-edit');
    try {
      await updateAdminReview(editingReview.id, {
        customer_name: editingReview.customerName.trim(),
        customer_email: (editingReview.customerEmail || '').trim().toLowerCase(),
        rating: Math.min(5, Math.max(1, Number(editingReview.rating) || 5)),
        review_title: editingReview.reviewTitle.trim() || null,
        review_message: editingReview.reviewMessage.trim(),
        status: editingReview.status,
        is_featured: editingReview.status === 'approved' ? editingReview.isFeatured : false,
      });
      setEditingReview(null);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', 'Customer review updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save review changes.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteReview = async (review: CustomerReview) => {
    if (
      !window.confirm(
        `Delete review from "${review.customerName}"? This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusyAction(`delete-review-${review.id}`);
    try {
      await deleteAdminReview(review.id);
      await loadAllAdminData();
      await onStorefrontRefresh();
      notify('success', 'Review deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete review.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-settings');
    try {
      const nextConfig: StoreConfig = {
        ...configDraft,
        announcements: announcementsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      };
      await saveStoreConfigInSupabase(nextConfig);
      setConfigDraft(nextConfig);
      await onStorefrontRefresh();
      notify('success', 'Storefront configuration saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setBusyAction(null);
    }
  };

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    {
      id: 'books',
      label: 'Manage Books',
      icon: <BookOpen size={17} />,
      badge: books.length,
    },
    {
      id: 'categories',
      label: 'Book Categories',
      icon: <FolderTree size={17} />,
      badge: categories.length,
    },
    {
      id: 'new-arrivals',
      label: 'New Arrivals',
      icon: <Sparkles size={17} />,
      badge: newArrivalBooks.length,
    },
    {
      id: 'best-sellers',
      label: 'Best Sellers',
      icon: <Award size={17} />,
      badge: bestSellers.length,
    },
    {
      id: 'hero-trending',
      label: 'Hero Trending Books',
      icon: <TrendingUp size={17} />,
      badge: 4,
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ShoppingBag size={17} />,
      badge: orders.length,
    },
    {
      id: 'reviews',
      label: 'Customer Reviews',
      icon: <MessageSquare size={17} />,
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : reviews.length,
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: <Users size={17} />,
      badge: customers.length,
    },
    {
      id: 'wishlists',
      label: 'Wishlists',
      icon: <Heart size={17} />,
      badge: wishlists.length,
    },
    {
      id: 'cart',
      label: 'Cart',
      icon: <ShoppingCart size={17} />,
      badge: carts.length,
    },
    { id: 'settings', label: 'Admin Settings', icon: <Settings size={17} /> },
  ];

  const hasUnsavedHeroChanges = useMemo(
    () =>
      heroSlotsDraft.some(
        (slot, idx) =>
          slot.position !== savedHeroSlots[idx]?.position ||
          (slot.bookId || null) !== (savedHeroSlots[idx]?.bookId || null),
      ),
    [heroSlotsDraft, savedHeroSlots],
  );

  const handleSaveHeroTrendingBooks = async () => {
    setBusyAction('save-hero-trending');
    try {
      await saveHeroTrendingBooksForAdmin(
        heroSlotsDraft.map((s) => ({ position: s.position, bookId: s.bookId })),
      );
      const refreshed = await fetchHeroTrendingBooksForAdmin();
      setSavedHeroSlots(refreshed.slots);
      setHeroSlotsDraft(refreshed.slots);
      setHeroTableMissing(refreshed.tableMissing);
      await onStorefrontRefresh();
      notify('success', 'Hero Trending Books saved and published to the homepage.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to save Hero Trending Books.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const refreshBestSellersAndStorefront = async () => {
    const refreshed = await fetchBestSellersForAdmin();
    setBestSellers(refreshed.items);
    setBestSellersTableMissing(refreshed.tableMissing);
    await onStorefrontRefresh();
  };

  const handleAddBestSeller = async (input: {
    bookId: string;
    displayOrder: number;
    isActive: boolean;
  }) => {
    setBusyAction('bs-add');
    try {
      await addBestSellerForAdmin(input);
      await refreshBestSellersAndStorefront();
      notify('success', 'Book added to Best Sellers.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to add book to Best Sellers.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateBestSeller = async (
    id: string,
    updates: Partial<{ is_active: boolean; display_order: number }>,
  ) => {
    setBusyAction(
      typeof updates.is_active === 'boolean' && updates.display_order === undefined
        ? `bs-toggle-${id}`
        : `bs-update-${id}`,
    );
    try {
      await updateBestSellerForAdmin(id, updates);
      await refreshBestSellersAndStorefront();
      notify('success', 'Best Seller updated.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to update Best Seller.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleReorderBestSeller = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= bestSellers.length) return;
    const current = bestSellers[index];
    const swapTarget = bestSellers[targetIdx];
    const currentOrder = current.displayOrder === swapTarget.displayOrder ? index + 1 : current.displayOrder;
    const targetOrder = current.displayOrder === swapTarget.displayOrder ? targetIdx + 1 : swapTarget.displayOrder;

    setBusyAction(`bs-reorder-${current.id}`);
    try {
      await Promise.all([
        updateBestSellerForAdmin(current.id, { display_order: targetOrder }),
        updateBestSellerForAdmin(swapTarget.id, { display_order: currentOrder }),
      ]);
      await refreshBestSellersAndStorefront();
      notify('success', 'Best Sellers order updated.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to reorder Best Sellers.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveBestSeller = async (id: string) => {
    setBusyAction(`bs-remove-${id}`);
    try {
      await removeBestSellerForAdmin(id);
      await refreshBestSellersAndStorefront();
      notify('success', 'Book removed from Best Sellers (catalogue book kept intact).');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to remove Best Seller.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const selectSection = (section: AdminSection) => {
    if (activeSection === 'hero-trending' && section !== 'hero-trending' && hasUnsavedHeroChanges) {
      setPendingNavSection(section);
      setMobileSidebarOpen(false);
      return;
    }
    setActiveSection(section);
    setMobileSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C2420]">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 bg-[#144536] text-white border-b border-[#0E3328]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
              aria-label="Toggle admin sidebar"
            >
              {mobileSidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
                <ShieldCheck size={18} className="text-[#D9BC7A]" />
              </div>
              <div>
                <p className="font-serif font-bold text-base leading-tight text-white">
                  Ilm Book Store Admin
                </p>
                <p className="text-[11px] text-[#D9E7E1]">
                  Official Store Management Dashboard
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={loading}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <ArrowLeft size={13} />
              View Storefront
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D9BC7A] hover:bg-[#cbb06e] text-xs font-bold text-[#144536] cursor-pointer"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto flex relative">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            mobileSidebarOpen ? 'fixed inset-y-16 left-0 z-20 block shadow-xl' : 'hidden'
          } lg:block lg:static w-64 shrink-0 bg-[#F2EFE9] border-r border-[#E4DFD5] min-h-[calc(100vh-4rem)] p-4`}
        >
          <div className="mb-4 px-3 py-2.5 rounded-xl bg-white border border-[#E4DFD5]">
            <p className="text-[11px] uppercase tracking-wider text-[#525E57] font-semibold">
              Signed in Admin
            </p>
            <p className="text-sm font-bold text-[#1C2420] truncate mt-0.5">
              {adminUser.fullName}
            </p>
            <p className="text-xs text-[#525E57] truncate">{adminUser.email}</p>
          </div>

          <nav aria-label="Admin Dashboard Navigation" className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#144536] text-white shadow-xs'
                      : 'text-[#1C2420] hover:bg-white/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={isActive ? 'text-[#D9BC7A]' : 'text-[#144536]'}>
                      {item.icon}
                    </span>
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white/15 text-white'
                          : 'bg-[#E4DFD5]/80 text-[#525E57]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-7 space-y-6">
          {statusBanner && (
            <div
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
                statusBanner.type === 'success'
                  ? 'bg-[#EEF5F1] border-[#144536]/25 text-[#144536]'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <span>{statusBanner.message}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* ---------------------------------------------------------------
              1. OVERVIEW SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'overview' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Store Overview
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Live snapshot of catalogue, categories, customer orders, and engagement.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      selectSection('books');
                      openNewBookForm();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    <Plus size={15} />
                    Add New Book
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSection('categories')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#E4DFD5] hover:border-[#144536] text-[#1C2420] text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    <FolderTree size={15} />
                    Manage Categories
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                    Catalogue Books
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#1C2420] mt-2">
                    {overviewStats.totalBooks}
                  </p>
                  <p className="text-xs text-[#144536] mt-1 font-medium">
                    {overviewStats.activeBooksCount} active on storefront
                  </p>
                </div>

                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                    Orders & Revenue
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#1C2420] mt-2">
                    ₹{overviewStats.totalRevenue.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-[#525E57] mt-1">
                    Across {overviewStats.ordersCount} total order(s)
                  </p>
                </div>

                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                    Registered Customers
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#1C2420] mt-2">
                    {overviewStats.customersCount}
                  </p>
                  <p className="text-xs text-[#525E57] mt-1">
                    {overviewStats.wishlistsCount} saved wishlists · {overviewStats.cartsCount}{' '}
                    cart lines
                  </p>
                </div>

                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                    Categories & New Arrivals
                  </p>
                  <p className="font-serif text-3xl font-bold text-[#1C2420] mt-2">
                    {overviewStats.categoriesCount}
                  </p>
                  <p className="text-xs text-[#525E57] mt-1">
                    {overviewStats.newArrivalsCount} book(s) in New Arrivals
                  </p>
                </div>
              </div>

              {missingStarterCategories.length > 0 && (
                <div className="bg-[#FFF9ED] border border-[#D9BC7A] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif font-bold text-base text-[#1C2420]">
                      Initial Book Categories Missing
                    </h2>
                    <p className="text-xs text-[#525E57] mt-0.5">
                      Missing starter categories: {missingStarterCategories.join(', ')}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedStarterCategories}
                    disabled={busyAction === 'seed-categories'}
                    className="px-4 py-2 bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    {busyAction === 'seed-categories'
                      ? 'Adding Categories...'
                      : 'Add Starter Categories'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Orders */}
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                      Recent Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection('orders')}
                      className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="text-sm text-[#525E57] py-6 text-center">
                      No orders placed yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E4DFD5]">
                      {orders.slice(0, 5).map((order) => (
                        <div
                          key={order.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1C2420]">
                              {order.orderNumber} · {order.customerName}
                            </p>
                            <p className="text-xs text-[#525E57]">
                              {order.items.length} item(s) · {order.paymentStatus}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-[#144536]">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </p>
                            <span className="inline-block text-[11px] px-2 py-0.5 rounded-full bg-[#F2EFE9] text-[#1C2420]">
                              {order.orderStatus}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Low Stock Alerts */}
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                      Low Stock Inventory
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection('books')}
                      className="text-xs font-semibold text-[#144536] hover:underline cursor-pointer"
                    >
                      Manage books
                    </button>
                  </div>
                  {overviewStats.lowStockBooks.length === 0 ? (
                    <p className="text-sm text-[#525E57] py-6 text-center">
                      All listed books have healthy stock levels.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E4DFD5]">
                      {overviewStats.lowStockBooks.slice(0, 5).map((book) => (
                        <div
                          key={book.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1C2420]">
                              {book.title}
                            </p>
                            <p className="text-xs text-[#525E57]">{book.author}</p>
                          </div>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              book.stock === 0
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {book.stock === 0 ? 'Out of stock' : `${book.stock} left`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              2. MANAGE BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'books' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Manage Books
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Add, edit, feature, activate/deactivate, and organise store books.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewBookForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus size={16} />
                  Add New Book
                </button>
              </div>

              {showBookForm && (
                <form
                  onSubmit={handleSaveBook}
                  className="bg-white border border-[#E4DFD5] rounded-2xl p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3">
                    <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                      {bookForm.id ? 'Edit Book Listing' : 'Add New Book'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowBookForm(false)}
                      className="text-sm text-[#525E57] hover:text-[#1C2420] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Book Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={bookForm.title}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, title: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="e.g. Stories of the Prophets"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Author Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={bookForm.author}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, author: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="e.g. Ibn Kathir"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Publisher
                      </label>
                      <input
                        type="text"
                        value={bookForm.publisher}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, publisher: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="e.g. Darussalam"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Category
                      </label>
                      <select
                        value={bookForm.categoryId}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, categoryId: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      >
                        <option value="">Select Category</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Language
                      </label>
                      <select
                        value={bookForm.language}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, language: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      >
                        {LANGUAGES.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        ISBN
                      </label>
                      <input
                        type="text"
                        value={bookForm.isbn}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, isbn: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="Optional ISBN"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Selling Price (₹) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={bookForm.sellingPrice}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, sellingPrice: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="450"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Original Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={bookForm.originalPrice}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, originalPrice: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                        placeholder="599"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Stock Quantity *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={bookForm.stock}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, stock: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      />
                    </div>
                  </div>

                  {/* Cover Image Upload & URL */}
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-center bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl p-4">
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#1C2420]">
                        Book Cover Image (Upload or paste URL)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold rounded-xl cursor-pointer">
                          <Upload size={13} />
                          {uploadingBookImage ? 'Uploading...' : 'Upload Image'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleBookImageUpload}
                            className="hidden"
                            disabled={uploadingBookImage}
                          />
                        </label>
                        <input
                          type="url"
                          value={bookForm.imageUrl}
                          onChange={(e) =>
                            setBookForm((p) => ({ ...p, imageUrl: e.target.value }))
                          }
                          placeholder="https://..."
                          className="flex-1 min-w-[200px] h-9 px-3 bg-white border border-[#E4DFD5] rounded-xl text-xs focus:outline-none focus:border-[#144536]"
                        />
                      </div>
                    </div>
                    {bookForm.imageUrl ? (
                      <img
                        src={bookForm.imageUrl}
                        alt="Book cover preview"
                        className="w-16 h-20 object-cover rounded-lg border border-[#E4DFD5]"
                      />
                    ) : (
                      <div className="w-16 h-20 rounded-lg border border-dashed border-[#E4DFD5] flex items-center justify-center text-[#525E57]">
                        <ImageIcon size={20} />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                      Book Description
                    </label>
                    <textarea
                      rows={3}
                      value={bookForm.description}
                      onChange={(e) =>
                        setBookForm((p) => ({ ...p, description: e.target.value }))
                      }
                      className="w-full p-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      placeholder="Write a clear, helpful description for readers..."
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bookForm.isActive}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, isActive: e.target.checked }))
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Active Listing
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bookForm.isFeatured}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, isFeatured: e.target.checked }))
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Mark as Featured
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bookForm.isNewArrival}
                        onChange={(e) =>
                          setBookForm((p) => ({ ...p, isNewArrival: e.target.checked }))
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Mark as New Arrival
                    </label>
                    {bookForm.isNewArrival && (
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#525E57]">
                          New Arrival Order:
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={bookForm.newArrivalOrder}
                          onChange={(e) =>
                            setBookForm((p) => ({
                              ...p,
                              newArrivalOrder: e.target.value,
                            }))
                          }
                          className="w-20 h-8 px-2 bg-[#FAF9F6] border border-[#E4DFD5] rounded-lg text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-2 border-t border-[#E4DFD5]">
                    <button
                      type="button"
                      onClick={() => setShowBookForm(false)}
                      className="px-4 py-2 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#525E57] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-book'}
                      className="px-5 py-2 rounded-xl bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {busyAction === 'save-book'
                        ? 'Saving...'
                        : bookForm.id
                        ? 'Update Book'
                        : 'Save Book'}
                    </button>
                  </div>
                </form>
              )}

              {/* Filters Bar */}
              <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
                <div className="relative flex-1 min-w-[220px]">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                  />
                  <input
                    type="text"
                    value={bookSearch}
                    onChange={(e) => setBookSearch(e.target.value)}
                    placeholder="Search by book title, author, or publisher..."
                    className="w-full h-10 pl-10 pr-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                  />
                </div>
                <select
                  value={bookCategoryFilter}
                  onChange={(e) => setBookCategoryFilter(e.target.value)}
                  className="h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                <select
                  value={bookStatusFilter}
                  onChange={(e) =>
                    setBookStatusFilter(
                      e.target.value as 'all' | 'active' | 'inactive',
                    )
                  }
                  className="h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>

              {/* Books List */}
              <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
                {filteredBooks.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#525E57]">
                    No books match the current filters.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F2EFE9] border-b border-[#E4DFD5] text-[11px] uppercase tracking-wider text-[#525E57]">
                          <th className="py-3 px-4">Book</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">Stock</th>
                          <th className="py-3 px-4">Visibility & Flags</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DFD5] text-sm">
                        {filteredBooks.map((book) => (
                          <tr key={book.id} className="hover:bg-[#FAF9F6]/70">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                {book.imageUrl ? (
                                  <img
                                    src={book.imageUrl}
                                    alt={book.title}
                                    className="w-11 h-14 object-contain bg-[#F7F4EC] rounded-lg border border-[#E4DFD5] shrink-0"
                                  />
                                ) : (
                                  <div className="w-11 h-14 rounded-lg bg-[#F2EFE9] border border-[#E4DFD5] flex items-center justify-center text-[#525E57] shrink-0">
                                    <BookOpen size={16} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#1C2420] line-clamp-1">
                                    {book.title}
                                  </p>
                                  <p className="text-xs text-[#525E57]">
                                    {book.author} · {book.publisher}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525E57]">
                              {book.category}
                            </td>
                            <td className="py-3.5 px-4">
                              {book.price > 0 ? (
                                <>
                                  <p className="font-bold text-[#144536]">
                                    ₹{book.price.toLocaleString('en-IN')}
                                  </p>
                                  {book.originalPrice > book.price && (
                                    <p className="text-[11px] line-through text-[#525E57]">
                                      ₹{book.originalPrice.toLocaleString('en-IN')}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                                  Needs price
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold">
                              {book.stock}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleBookFlag(
                                      book,
                                      'is_active',
                                      book.isActive === false,
                                    )
                                  }
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                    book.isActive !== false
                                      ? 'bg-[#EEF5F1] text-[#144536]'
                                      : 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {book.isActive !== false ? 'Active' : 'Inactive'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleBookFlag(
                                      book,
                                      'is_featured',
                                      !book.isFeatured,
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                    book.isFeatured
                                      ? 'bg-[#FFF4DC] text-[#8E6A1C]'
                                      : 'bg-[#FAF9F6] border border-[#E4DFD5] text-[#525E57]'
                                  }`}
                                >
                                  <Star size={11} />
                                  Featured
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleBookFlag(
                                      book,
                                      'is_new_arrival',
                                      !book.isNewArrival,
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                    book.isNewArrival
                                      ? 'bg-[#E6F1ED] text-[#144536]'
                                      : 'bg-[#FAF9F6] border border-[#E4DFD5] text-[#525E57]'
                                  }`}
                                >
                                  <Sparkles size={11} />
                                  New Arrival
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditBookForm(book)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold mr-1.5 cursor-pointer"
                              >
                                <Edit3 size={12} />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBook(book)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                              >
                                <Trash2 size={12} />
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              3. BOOK CATEGORIES SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'categories' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Book Categories
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Add categories, upload category images, prevent duplicates, and assign books.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {missingStarterCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSeedStarterCategories}
                      disabled={busyAction === 'seed-categories'}
                      className="px-3.5 py-2 rounded-xl border border-[#144536] text-[#144536] text-xs font-semibold hover:bg-[#EEF5F1] cursor-pointer"
                    >
                      Seed 4 Starter Categories
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openNewCategoryForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    <Plus size={16} />
                    Add Category
                  </button>
                </div>
              </div>

              {showCategoryForm && (
                <form
                  onSubmit={handleSaveCategory}
                  className="bg-white border border-[#E4DFD5] rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3">
                    <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                      {categoryForm.id ? 'Edit Book Category' : 'Add Book Category'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCategoryForm(false)}
                      className="text-sm text-[#525E57] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Category Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={categoryForm.name}
                        onChange={(e) =>
                          setCategoryForm((p) => ({ ...p, name: e.target.value }))
                        }
                        placeholder="e.g. Quran Tafseer"
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={categoryForm.isActive}
                          onChange={(e) =>
                            setCategoryForm((p) => ({
                              ...p,
                              isActive: e.target.checked,
                            }))
                          }
                          className="accent-[#144536] w-4 h-4"
                        />
                        Active Category (visible on storefront)
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={categoryForm.description}
                      onChange={(e) =>
                        setCategoryForm((p) => ({ ...p, description: e.target.value }))
                      }
                      className="w-full p-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm focus:outline-none focus:border-[#144536]"
                      placeholder="Short category summary..."
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl p-4">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold rounded-xl cursor-pointer">
                      <Upload size={13} />
                      {uploadingCategoryImage ? 'Uploading...' : 'Upload Category Image'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCategoryImageUpload}
                        className="hidden"
                        disabled={uploadingCategoryImage}
                      />
                    </label>
                    <input
                      type="url"
                      value={categoryForm.imageUrl}
                      onChange={(e) =>
                        setCategoryForm((p) => ({ ...p, imageUrl: e.target.value }))
                      }
                      placeholder="Or paste category image URL"
                      className="flex-1 min-w-[200px] h-9 px-3 bg-white border border-[#E4DFD5] rounded-xl text-xs"
                    />
                    {categoryForm.imageUrl && (
                      <img
                        src={categoryForm.imageUrl}
                        alt="Category preview"
                        className="w-14 h-14 rounded-xl object-cover border border-[#E4DFD5]"
                      />
                    )}
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowCategoryForm(false)}
                      className="px-4 py-2 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#525E57] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyAction === 'save-category'}
                      className="px-5 py-2 rounded-xl bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold cursor-pointer"
                    >
                      {busyAction === 'save-category' ? 'Saving...' : 'Save Category'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.map((cat) => {
                  const bookCount = categoryBookCounts.get(cat.id) ?? 0;
                  return (
                    <div
                      key={cat.id}
                      className="bg-white border border-[#E4DFD5] rounded-2xl p-5 flex gap-4"
                    >
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          className="w-20 h-20 rounded-xl object-cover border border-[#E4DFD5] shrink-0"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-xl bg-[#F2EFE9] border border-[#E4DFD5] flex items-center justify-center text-[#525E57] shrink-0">
                          <FolderTree size={22} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif font-bold text-base text-[#1C2420]">
                              {cat.name}
                            </h3>
                            <p className="text-xs text-[#525E57]">
                              {bookCount} book(s) · /{cat.slug}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              cat.isActive
                                ? 'bg-[#EEF5F1] text-[#144536]'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {cat.isActive ? 'Active' : 'Hidden'}
                          </span>
                        </div>

                        {cat.description && (
                          <p className="text-xs text-[#525E57] mt-1.5 line-clamp-2">
                            {cat.description}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 mt-3">
                          <button
                            type="button"
                            onClick={() => openEditCategoryForm(cat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold cursor-pointer"
                          >
                            <Edit3 size={12} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setManagingCategoryBooks(cat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold cursor-pointer"
                          >
                            <BookOpen size={12} />
                            Assign Books
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            disabled={bookCount > 0}
                            title={
                              bookCount > 0
                                ? 'Reassign all books before deleting this category'
                                : 'Delete category'
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-45 text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 size={12} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {managingCategoryBooks && (
                <div className="bg-white border border-[#144536]/30 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E4DFD5] pb-3">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                        Books in "{managingCategoryBooks.name}"
                      </h3>
                      <p className="text-xs text-[#525E57]">
                        Toggle which books belong to this category.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setManagingCategoryBooks(null)}
                      className="px-3 py-1 rounded-lg border border-[#E4DFD5] text-xs font-semibold cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
                    {books.map((book) => {
                      const inCategory = book.categoryId === managingCategoryBooks.id;
                      return (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() =>
                            handleAssignBookToCategory(
                              book.id,
                              inCategory ? null : managingCategoryBooks.id,
                            )
                          }
                          className={`p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            inCategory
                              ? 'bg-[#EEF5F1] border-[#144536] text-[#144536]'
                              : 'bg-[#FAF9F6] border-[#E4DFD5] text-[#1C2420]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{book.title}</p>
                            <p className="text-[11px] text-[#525E57] truncate">
                              Current: {book.category}
                            </p>
                          </div>
                          {inCategory && <Check size={15} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ---------------------------------------------------------------
              4. NEW ARRIVALS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'new-arrivals' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    New Arrivals Management
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Curate books shown in the homepage New Arrivals section and control display order.
                  </p>
                </div>

                <label className="inline-flex items-center gap-3 px-4 py-2.5 bg-white border border-[#E4DFD5] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configDraft.showNewArrivals !== false}
                    onChange={(e) => handleToggleHomepageNewArrivals(e.target.checked)}
                    className="accent-[#144536] w-4 h-4"
                  />
                  <span className="text-sm font-semibold text-[#1C2420]">
                    Show New Arrivals on Homepage
                  </span>
                </label>
              </div>

              {/* Add Book to New Arrivals */}
              <div className="bg-white border border-[#E4DFD5] rounded-2xl p-5 flex flex-wrap gap-3 items-center">
                <select
                  value={selectedBookForNewArrival}
                  onChange={(e) => setSelectedBookForNewArrival(e.target.value)}
                  className="flex-1 min-w-[240px] h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                >
                  <option value="">Select a book to add to New Arrivals...</option>
                  {nonNewArrivalBooks.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title} — {book.author}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddToNewArrivals}
                  disabled={!selectedBookForNewArrival || busyAction === 'add-new-arrival'}
                  className="inline-flex items-center gap-1.5 px-4 h-10 bg-[#144536] hover:bg-[#0E3328] disabled:opacity-50 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus size={15} />
                  Add to New Arrivals
                </button>
              </div>

              {/* Ordered New Arrivals List */}
              <div className="bg-white border border-[#E4DFD5] rounded-2xl divide-y divide-[#E4DFD5]">
                {newArrivalBooks.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[#525E57]">
                    No books are marked as New Arrivals yet.
                  </p>
                ) : (
                  newArrivalBooks.map((book, index) => (
                    <div
                      key={book.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#F2EFE9] text-[#144536] text-xs font-bold flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        {book.imageUrl && (
                          <img
                            src={book.imageUrl}
                            alt={book.title}
                            className="w-10 h-13 object-cover rounded-lg border border-[#E4DFD5]"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#1C2420] truncate">
                            {book.title}
                          </p>
                          <p className="text-xs text-[#525E57]">
                            {book.author} · ₹{book.price.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleMoveNewArrival(index, -1)}
                          disabled={index === 0}
                          aria-label="Move up"
                          className="p-2 rounded-lg border border-[#E4DFD5] hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveNewArrival(index, 1)}
                          disabled={index === newArrivalBooks.length - 1}
                          aria-label="Move down"
                          className="p-2 rounded-lg border border-[#E4DFD5] hover:border-[#144536] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleBookFlag(book, 'is_new_arrival', false)
                          }
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              5. ORDERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'orders' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Orders
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Review customer details, purchased books, totals, and fulfilment status.
                  </p>
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="h-10 px-3 bg-white border border-[#E4DFD5] rounded-xl text-sm"
                >
                  <option value="all">All Order Statuses</option>
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-10 text-center text-sm text-[#525E57]">
                  No orders found for this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-[#E4DFD5] rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DFD5] pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Package size={16} className="text-[#144536]" />
                            <h2 className="font-serif font-bold text-base text-[#1C2420]">
                              {order.orderNumber}
                            </h2>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F2EFE9] text-[#525E57]">
                              {order.paymentStatus}
                            </span>
                          </div>
                          <p className="text-xs text-[#525E57] mt-1">
                            {order.customerName} ({order.customerEmail}
                            {order.customerPhone ? ` · ${order.customerPhone}` : ''}) ·{' '}
                            {new Date(order.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-[11px] text-[#525E57]">Order Total</p>
                            <p className="font-serif text-lg font-bold text-[#144536]">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </p>
                          </div>
                          <select
                            value={order.orderStatus}
                            onChange={(e) =>
                              handleOrderStatusChange(order.id, e.target.value)
                            }
                            disabled={busyAction === `order-${order.id}`}
                            className="h-9 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-xs font-semibold"
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#1C2420] mb-1.5">
                            Purchased Books
                          </p>
                          <div className="space-y-1.5">
                            {order.items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between bg-[#FAF9F6] px-3 py-2 rounded-lg"
                              >
                                <span className="font-medium text-[#1C2420]">
                                  {item.bookTitle} × {item.quantity}
                                </span>
                                <span className="font-semibold text-[#144536]">
                                  ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="font-semibold text-[#1C2420] mb-1.5">
                            Shipping Destination
                          </p>
                          <div className="bg-[#FAF9F6] px-3 py-2 rounded-lg text-[#525E57] leading-relaxed">
                            {typeof order.shippingAddress === 'string' ? (
                              <span>{order.shippingAddress}</span>
                            ) : order.shippingAddress ? (
                              <>
                                <p>
                                  {String(order.shippingAddress.address || '')}
                                </p>
                                <p>
                                  {[
                                    order.shippingAddress.city,
                                    order.shippingAddress.state,
                                    order.shippingAddress.pincode,
                                  ]
                                    .filter(Boolean)
                                    .join(', ')}
                                </p>
                              </>
                            ) : (
                              <span>No shipping address recorded.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ---------------------------------------------------------------
              6. CUSTOMERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'customers' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Customers
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Customer account details and lifetime order summaries.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525E57]"
                  />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customers..."
                    className="w-full h-10 pl-10 pr-3 bg-white border border-[#E4DFD5] rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
                {filteredCustomers.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#525E57]">
                    No registered customers yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F2EFE9] border-b border-[#E4DFD5] text-[11px] uppercase tracking-wider text-[#525E57]">
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Phone</th>
                          <th className="py-3 px-4">Orders</th>
                          <th className="py-3 px-4">Total Spent</th>
                          <th className="py-3 px-4">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DFD5] text-sm">
                        {filteredCustomers.map((customer) => (
                          <tr key={customer.id} className="hover:bg-[#FAF9F6]/70">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#1C2420]">
                                {customer.fullName}
                              </p>
                              <p className="text-xs text-[#525E57]">{customer.email}</p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525E57]">
                              {customer.phone || '—'}
                            </td>
                            <td className="py-3.5 px-4 font-semibold">
                              {customer.orderCount}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#144536]">
                              ₹{customer.totalSpent.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525E57]">
                              {new Date(customer.createdAt).toLocaleDateString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              7. WISHLISTS SECTION (Admin Management View)
             --------------------------------------------------------------- */}
          {activeSection === 'wishlists' && (
            <section className="space-y-6">
              <div>
                <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                  Customer Wishlists
                </h1>
                <p className="text-sm text-[#525E57]">
                  Books saved by signed-in customers across the store.
                </p>
              </div>

              <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
                {wishlists.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#525E57]">
                    No customer wishlist entries yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F2EFE9] border-b border-[#E4DFD5] text-[11px] uppercase tracking-wider text-[#525E57]">
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Saved Book</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">Saved On</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DFD5] text-sm">
                        {wishlists.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#1C2420]">
                                {entry.customerName}
                              </p>
                              <p className="text-xs text-[#525E57]">
                                {entry.customerEmail}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#1C2420]">
                                {entry.bookTitle}
                              </p>
                              <p className="text-xs text-[#525E57]">{entry.bookAuthor}</p>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#144536]">
                              ₹{entry.bookPrice.toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525E57]">
                              {new Date(entry.createdAt).toLocaleDateString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              8. CART SECTION (Admin Management View)
             --------------------------------------------------------------- */}
          {activeSection === 'cart' && (
            <section className="space-y-6">
              <div>
                <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                  Customer Carts
                </h1>
                <p className="text-sm text-[#525E57]">
                  Active books currently held in signed-in customer shopping carts.
                </p>
              </div>

              <div className="bg-white border border-[#E4DFD5] rounded-2xl overflow-hidden">
                {carts.length === 0 ? (
                  <p className="p-10 text-center text-sm text-[#525E57]">
                    No active customer cart items recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F2EFE9] border-b border-[#E4DFD5] text-[11px] uppercase tracking-wider text-[#525E57]">
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Book</th>
                          <th className="py-3 px-4">Quantity</th>
                          <th className="py-3 px-4">Line Value</th>
                          <th className="py-3 px-4">Last Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4DFD5] text-sm">
                        {carts.map((item) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#1C2420]">
                                {item.customerName}
                              </p>
                              <p className="text-xs text-[#525E57]">
                                {item.customerEmail}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-[#1C2420]">
                              {item.bookTitle}
                            </td>
                            <td className="py-3.5 px-4 font-semibold">{item.quantity}</td>
                            <td className="py-3.5 px-4 font-bold text-[#144536]">
                              ₹{(item.bookPrice * item.quantity).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#525E57]">
                              {new Date(item.updatedAt).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              CUSTOMER REVIEWS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'reviews' && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                    Customer Reviews
                  </h1>
                  <p className="text-sm text-[#525E57]">
                    Moderate reader feedback before it appears on the storefront.
                  </p>
                </div>
              </div>

              {/* Summary Counters */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#525E57]">
                    Total Reviews
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#1C2420] mt-1">
                    {reviews.length}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8E6A1C]">
                    Pending Review
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#8E6A1C] mt-1">
                    {pendingReviewsCount}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#144536]">
                    Approved
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#144536] mt-1">
                    {approvedReviewsCount}
                  </p>
                </div>
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8C2D2D]">
                    Rejected
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#8C2D2D] mt-1">
                    {rejectedReviewsCount}
                  </p>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="bg-white border border-[#E4DFD5] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { key: 'all', label: `All (${reviews.length})` },
                      { key: 'pending', label: `Pending (${pendingReviewsCount})` },
                      { key: 'approved', label: `Approved (${approvedReviewsCount})` },
                      { key: 'rejected', label: `Rejected (${rejectedReviewsCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setReviewStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        reviewStatusFilter === tab.key
                          ? 'bg-[#144536] text-white'
                          : 'bg-[#FAF9F6] border border-[#E4DFD5] text-[#525E57] hover:border-[#144536]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525E57]"
                  />
                  <input
                    type="search"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder="Search by customer name or email..."
                    className="w-full h-10 pl-9 pr-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                  />
                </div>
              </div>

              {/* Edit Review Modal */}
              {editingReview && (
                <form
                  onSubmit={handleSaveEditedReview}
                  className="bg-white border-2 border-[#144536] rounded-2xl p-6 space-y-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-[#E4DFD5] pb-3">
                    <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                      Edit Customer Review
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingReview(null)}
                      className="p-1.5 rounded-lg text-[#525E57] hover:bg-[#F2EFE9] cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Customer Name
                      </label>
                      <input
                        type="text"
                        required
                        value={editingReview.customerName}
                        onChange={(e) =>
                          setEditingReview((p) =>
                            p ? { ...p, customerName: e.target.value } : null,
                          )
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Customer Email
                      </label>
                      <input
                        type="email"
                        required
                        value={editingReview.customerEmail || ''}
                        onChange={(e) =>
                          setEditingReview((p) =>
                            p ? { ...p, customerEmail: e.target.value } : null,
                          )
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Rating (1–5)
                      </label>
                      <select
                        value={editingReview.rating}
                        onChange={(e) =>
                          setEditingReview((p) =>
                            p ? { ...p, rating: Number(e.target.value) } : null,
                          )
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} Star{r > 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Moderation Status
                      </label>
                      <select
                        value={editingReview.status}
                        onChange={(e) =>
                          setEditingReview((p) =>
                            p
                              ? {
                                  ...p,
                                  status: e.target.value as CustomerReviewStatus,
                                  isFeatured:
                                    e.target.value === 'approved' ? p.isFeatured : false,
                                }
                              : null,
                          )
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                      Review Title
                    </label>
                    <input
                      type="text"
                      value={editingReview.reviewTitle}
                      onChange={(e) =>
                        setEditingReview((p) =>
                          p ? { ...p, reviewTitle: e.target.value } : null,
                        )
                      }
                      className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                      Review Message
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={editingReview.reviewMessage}
                      onChange={(e) =>
                        setEditingReview((p) =>
                          p ? { ...p, reviewMessage: e.target.value } : null,
                        )
                      }
                      className="w-full p-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1C2420] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingReview.isFeatured}
                        disabled={editingReview.status !== 'approved'}
                        onChange={(e) =>
                          setEditingReview((p) =>
                            p ? { ...p, isFeatured: e.target.checked } : null,
                          )
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Feature on Homepage (Approved reviews only)
                    </label>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingReview(null)}
                        className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busyAction === 'save-review-edit'}
                        className="px-4 h-9 rounded-xl bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold cursor-pointer"
                      >
                        {busyAction === 'save-review-edit' ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              {filteredReviews.length === 0 ? (
                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-10 text-center text-sm text-[#525E57]">
                  {reviews.length === 0
                    ? 'No customer reviews submitted yet (or run SQL migration 004_customer_reviews_table.sql in Supabase).'
                    : 'No reviews match the selected filter or search.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-white border border-[#E4DFD5] rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DFD5] pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-serif font-bold text-base text-[#1C2420]">
                              {rev.customerName}
                            </h2>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                                rev.status === 'approved'
                                  ? 'bg-[#E6F1ED] text-[#144536]'
                                  : rev.status === 'rejected'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-[#FFF4DB] text-[#8E6A1C]'
                              }`}
                            >
                              {rev.status}
                            </span>
                            {rev.isFeatured && (
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F2E4] border border-[#D9BC7A] text-[#7A5B1A]">
                                Featured on Homepage
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#525E57]">
                            {rev.customerEmail || 'No email'} ·{' '}
                            {new Date(rev.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="flex items-center gap-0.5 text-[#B68D40]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} size={15} className="fill-[#B68D40]" />
                          ))}
                          <span className="ml-1.5 text-xs font-semibold text-[#1C2420]">
                            ({rev.rating}/5)
                          </span>
                        </div>
                      </div>

                      <div>
                        {rev.reviewTitle && (
                          <p className="font-semibold text-sm text-[#1C2420] mb-1">
                            {rev.reviewTitle}
                          </p>
                        )}
                        <p className="text-sm text-[#45504A] leading-relaxed">
                          {rev.reviewMessage}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F0ECE3]">
                        {rev.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={busyAction === `review-${rev.id}`}
                            onClick={() => handleReviewStatusChange(rev, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#144536] hover:bg-[#0E3328] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Check size={13} />
                            Approve
                          </button>
                        )}
                        {rev.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busyAction === `review-${rev.id}`}
                            onClick={() => handleReviewStatusChange(rev, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                          >
                            <X size={13} />
                            Reject
                          </button>
                        )}
                        {rev.status === 'approved' && (
                          <button
                            type="button"
                            disabled={busyAction === `review-feature-${rev.id}`}
                            onClick={() => handleToggleReviewFeatured(rev)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              rev.isFeatured
                                ? 'bg-[#FFF4DB] border border-[#D9BC7A] text-[#7A5B1A]'
                                : 'border border-[#E4DFD5] text-[#525E57] hover:border-[#144536]'
                            }`}
                          >
                            <Star size={13} />
                            {rev.isFeatured ? 'Unfeature' : 'Feature on Homepage'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingReview({ ...rev })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E4DFD5] hover:border-[#144536] text-xs font-semibold cursor-pointer"
                        >
                          <Edit3 size={13} />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={busyAction === `delete-review-${rev.id}`}
                          onClick={() => handleDeleteReview(rev)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ---------------------------------------------------------------
              9. ADMIN SETTINGS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'settings' && (
            <section className="space-y-6">
              <div>
                <h1 className="font-serif text-2xl font-bold text-[#1C2420]">
                  Admin Settings
                </h1>
                <p className="text-sm text-[#525E57]">
                  Configure storefront announcements, delivery thresholds, payment options, and session controls.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleSaveSettings}
                  className="lg:col-span-2 bg-white border border-[#E4DFD5] rounded-2xl p-6 space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Free Shipping Threshold (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={configDraft.freeShippingThreshold}
                        onChange={(e) =>
                          setConfigDraft((p) => ({
                            ...p,
                            freeShippingThreshold: Number(e.target.value || 0),
                          }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        Store Email
                      </label>
                      <input
                        type="email"
                        value={configDraft.storeEmail}
                        onChange={(e) =>
                          setConfigDraft((p) => ({ ...p, storeEmail: e.target.value }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                        WhatsApp Number
                      </label>
                      <input
                        type="text"
                        value={configDraft.whatsappNumber}
                        onChange={(e) =>
                          setConfigDraft((p) => ({
                            ...p,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6">
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={configDraft.codEnabled}
                        onChange={(e) =>
                          setConfigDraft((p) => ({ ...p, codEnabled: e.target.checked }))
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Enable Cash on Delivery (COD)
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={configDraft.showNewArrivals !== false}
                        onChange={(e) =>
                          setConfigDraft((p) => ({
                            ...p,
                            showNewArrivals: e.target.checked,
                          }))
                        }
                        className="accent-[#144536] w-4 h-4"
                      />
                      Show New Arrivals on Homepage
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1C2420] mb-1">
                      Top Announcement Messages (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={announcementsText}
                      onChange={(e) => setAnnouncementsText(e.target.value)}
                      className="w-full p-3 bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl text-sm"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busyAction === 'save-settings'}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#144536] hover:bg-[#0E3328] text-white text-sm font-semibold rounded-xl cursor-pointer"
                    >
                      <CheckCircle2 size={15} />
                      {busyAction === 'save-settings' ? 'Saving...' : 'Save Store Settings'}
                    </button>
                  </div>
                </form>

                <div className="bg-white border border-[#E4DFD5] rounded-2xl p-6 space-y-4 h-fit">
                  <h2 className="font-serif text-lg font-bold text-[#1C2420]">
                    Administrator Security
                  </h2>
                  <div className="text-xs text-[#525E57] space-y-1.5">
                    <p>
                      <strong className="text-[#1C2420]">Name:</strong>{' '}
                      {adminUser.fullName}
                    </p>
                    <p>
                      <strong className="text-[#1C2420]">Email:</strong>{' '}
                      {adminUser.email}
                    </p>
                    <p>
                      <strong className="text-[#1C2420]">Role:</strong> {adminUser.role}
                    </p>
                  </div>
                  <p className="text-xs text-[#525E57] leading-relaxed bg-[#FAF9F6] border border-[#E4DFD5] rounded-xl p-3">
                    Admin registration is disabled on the public storefront. New administrators must be added directly via Supabase Authentication and the <code className="text-[#144536]">admin_users</code> table.
                  </p>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-sm font-semibold cursor-pointer"
                  >
                    <LogOut size={15} />
                    Sign Out of Admin Session
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ---------------------------------------------------------------
              4b. BEST SELLERS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'best-sellers' && (
            <BestSellersAdminSection
              books={books}
              bestSellers={bestSellers}
              tableMissing={bestSellersTableMissing}
              busyAction={busyAction}
              onAddBestSeller={handleAddBestSeller}
              onUpdateBestSeller={handleUpdateBestSeller}
              onReorderBestSeller={handleReorderBestSeller}
              onRemoveBestSeller={handleRemoveBestSeller}
              onEditUnderlyingBook={(book) => {
                setActiveSection('books');
                openEditBookForm(book);
              }}
              onCreateNewBook={() => {
                setActiveSection('books');
                openNewBookForm();
              }}
            />
          )}

          {/* ---------------------------------------------------------------
              4c. HERO TRENDING BOOKS SECTION
             --------------------------------------------------------------- */}
          {activeSection === 'hero-trending' && (
            <HeroTrendingAdminSection
              books={books}
              slots={heroSlotsDraft}
              tableMissing={heroTableMissing}
              hasUnsavedChanges={hasUnsavedHeroChanges}
              saving={busyAction === 'save-hero-trending'}
              onChangeSlots={setHeroSlotsDraft}
              onSave={handleSaveHeroTrendingBooks}
              onDiscard={() => setHeroSlotsDraft(savedHeroSlots)}
            />
          )}

          {pendingNavSection && (
            <div
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Unsaved Hero Trending Books warning"
            >
              <div className="bg-white border border-[#E4DFD5] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#1C2420]">
                  Leave without saving Hero Trending Books?
                </h3>
                <p className="text-sm text-[#525E57]">
                  You have unsaved changes to the homepage hero books. Discard those changes and switch sections?
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPendingNavSection(null)}
                    className="px-4 h-9 rounded-xl border border-[#E4DFD5] text-sm font-semibold text-[#1C2420] cursor-pointer"
                  >
                    Stay &amp; Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const dest = pendingNavSection;
                      setHeroSlotsDraft(savedHeroSlots);
                      setPendingNavSection(null);
                      setActiveSection(dest);
                    }}
                    className="px-4 h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    Discard &amp; Leave
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
