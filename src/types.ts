export type BookLanguage = 'English' | 'Urdu' | 'Arabic' | 'Bilingual' | (string & {});

export type BookCategory = string;

export type CoverTheme =
  | 'emerald'
  | 'burgundy'
  | 'navy'
  | 'parchment'
  | 'ochre'
  | 'sage'
  | 'terracotta'
  | 'charcoal';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  slug?: string | null;
  urduTitle?: string;
  arabicSubtitle?: string;
  author: string;
  publisher: string;
  language: BookLanguage;
  categoryId?: string | null;
  category: BookCategory;
  categorySlug?: string | null;
  price: number;
  originalPrice: number;
  salePrice?: number | null;
  stock: number;
  binding?: 'Hardcover' | 'Paperback' | 'Boxed Set' | 'Board Book' | string;
  pages?: number;
  isbn: string;
  description: string;
  excerpt?: string;
  excerptArabicOrUrdu?: string;
  ratingAvg?: number;
  ratingCount?: number;
  isBestseller?: boolean;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  newArrivalOrder?: number;
  isFeaturedQuran?: boolean;
  isActive?: boolean;
  imageUrl?: string | null;
  coverTheme?: CoverTheme;
  videoPreviewSummary?: string;
  createdAt?: string;
  updatedAt: string;
}

export interface StoreConfig {
  announcements: string[];
  codEnabled: boolean;
  freeShippingThreshold: number;
  shippingFee?: number;
  whatsappNumber: string;
  storeEmail: string;
  showNewArrivals?: boolean;
  updatedAt?: string;
}

export interface CartItem {
  bookId: string;
  quantity: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  wishlistIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookId: string;
  userId: string;
  authorName: string;
  city?: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export type CustomerReviewStatus = 'pending' | 'approved' | 'rejected';

export interface CustomerReview {
  id: string;
  customerName: string;
  customerEmail?: string;
  rating: number;
  reviewTitle: string;
  reviewMessage: string;
  bookId?: string | null;
  status: CustomerReviewStatus;
  isFeatured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderItemSnapshot {
  bookId: string;
  title: string;
  author: string;
  price: number;
  quantity: number;
}

export type OrderStatus =
  | 'Payment Pending'
  | 'Pending'
  | 'Placed'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentMethod = 'UPI / Card' | 'Cash on Delivery';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  area?: string;
  city: string;
  state: string;
  pincode: string;
  orderNote?: string;
  paymentMethod: PaymentMethod;
  paymentStatus?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface SourcingRequest {
  id: string;
  userId: string;
  requesterName: string;
  phone: string;
  bookTitle: string;
  authorOrPublisher?: string;
  language?: string;
  notes?: string;
  status: 'Requested' | 'Sourcing' | 'Available' | 'Closed';
  createdAt: string;
}

export interface PublisherInfo {
  name: string;
  origin: 'International' | 'Indian';
  specialty: string;
  description: string;
}

export interface AuthorInfo {
  name: string;
  arabicOrUrduName?: string;
  era: string;
  bio: string;
  featuredTopics: string[];
}

export interface ReadingGuideArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  publishedDate: string;
  excerpt: string;
  content: string[];
  recommendedBookIds: string[];
}

export type AppPage =
  | 'home'
  | 'catalog'
  | 'best-sellers'
  | 'book'
  | 'publishers'
  | 'authors'
  | 'publishers-authors'
  | 'contact'
  | 'journal'
  | 'wishlist'
  | 'checkout'
  | 'account'
  | 'admin'
  | 'admin-login';

export interface CatalogFilters {
  search: string;
  language: string;
  category: string;
  categoryId?: string;
  categoryTopic?: string;
  categories?: string[];
  publisher: string;
  publishers?: string[];
  author: string;
  newArrivalsOnly: boolean;
  bestsellersOnly: boolean;
  inStockOnly: boolean;
  availability?: 'all' | 'in-stock' | 'out-of-stock';
  minPrice?: number | null;
  maxPrice?: number | null;
  minDiscount?: number | null;
  sortBy: 'featured' | 'popularity' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
}

export interface AdminUser {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  authUserId: string;
  email: string;
  fullName: string;
  phone: string;
  createdAt: string;
}

export interface AdminOrderItemRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  bookImageUrl?: string | null;
  quantity: number;
  unitPrice: number;
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number;
  shippingAddress: Record<string, unknown> | string | null;
  createdAt: string;
  items: AdminOrderItemRecord[];
}

export interface AdminCustomerSummary extends CustomerRecord {
  orderCount: number;
  totalSpent: number;
  lastOrderAt?: string | null;
}

export interface AdminWishlistRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookPrice: number;
  bookImageUrl?: string | null;
  createdAt: string;
}

export interface HeroTrendingSlot {
  position: 1 | 2 | 3 | 4;
  bookId: string | null;
  book?: Book | null;
  updatedAt?: string;
}

export interface BestSellerRecord {
  id: string;
  bookId: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  book: Book;
}

export interface AdminCartRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  bookId: string;
  bookTitle: string;
  bookPrice: number;
  bookImageUrl?: string | null;
  quantity: number;
  updatedAt: string;
}
