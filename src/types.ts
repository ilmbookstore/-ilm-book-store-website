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
  whatsappNumber: string;
  storeEmail: string;
  updatedAt: string;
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

export interface OrderItemSnapshot {
  bookId: string;
  title: string;
  author: string;
  price: number;
  quantity: number;
}

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'UPI / Card' | 'Cash on Delivery';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: PaymentMethod;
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
  | 'book'
  | 'publishers'
  | 'authors'
  | 'journal'
  | 'wishlist'
  | 'checkout'
  | 'account'
  | 'admin';

export interface CatalogFilters {
  search: string;
  language: string;
  category: string;
  categoryId?: string;
  publisher: string;
  author: string;
  newArrivalsOnly: boolean;
  bestsellersOnly: boolean;
  inStockOnly: boolean;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
}
