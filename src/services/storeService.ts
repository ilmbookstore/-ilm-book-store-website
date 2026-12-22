import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_STORE_CONFIG,
  INITIAL_BOOKS,
} from '../data/catalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Book,
  Order,
  OrderStatus,
  Review,
  SourcingRequest,
  StoreConfig,
  UserProfile,
} from '../types';

function toIsoString(value: unknown, fallback = new Date().toISOString()): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return fallback;
}

export async function fetchBooksFromCloud(): Promise<Book[]> {
  try {
    const snap = await getDocs(query(collection(db, 'books'), limit(100)));
    if (snap.empty) return INITIAL_BOOKS;
    const cloudBooks = snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        updatedAt: toIsoString(data.updatedAt),
      } as Book;
    });
    // Merge cloud books over initial baseline so edited/added books reflect immediately
    const map = new Map<string, Book>();
    for (const b of INITIAL_BOOKS) map.set(b.id, b);
    for (const b of cloudBooks) map.set(b.id, b);
    return Array.from(map.values());
  } catch (error) {
    console.warn('Using bundled catalog fallback:', error);
    return INITIAL_BOOKS;
  }
}

export async function saveBookToCloud(book: Book): Promise<void> {
  const path = `books/${book.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: book.id,
      title: book.title.slice(0, 200),
      author: book.author.slice(0, 120),
      publisher: book.publisher.slice(0, 120),
      language: book.language,
      category: book.category,
      price: Number(book.price),
      originalPrice: Number(book.originalPrice),
      stock: Number(book.stock),
      binding: book.binding || 'Hardcover',
      pages: Number(book.pages || 1),
      isbn: book.isbn.slice(0, 32),
      description: book.description.slice(0, 3000),
      ratingAvg: Number(book.ratingAvg || 5),
      ratingCount: Number(book.ratingCount || 0),
      isBestseller: Boolean(book.isBestseller),
      isNewArrival: Boolean(book.isNewArrival),
      isFeaturedQuran: Boolean(book.isFeaturedQuran),
      coverTheme: book.coverTheme || 'emerald',
      updatedAt: serverTimestamp(),
    };
    if (book.urduTitle) payload.urduTitle = book.urduTitle.slice(0, 200);
    if (book.arabicSubtitle) payload.arabicSubtitle = book.arabicSubtitle.slice(0, 200);
    if (book.excerpt) payload.excerpt = book.excerpt.slice(0, 2000);
    if (book.excerptArabicOrUrdu) {
      payload.excerptArabicOrUrdu = book.excerptArabicOrUrdu.slice(0, 1000);
    }
    if (book.videoPreviewSummary) {
      payload.videoPreviewSummary = book.videoPreviewSummary.slice(0, 500);
    }
    await setDoc(doc(db, 'books', book.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBookFromCloud(bookId: string): Promise<void> {
  const path = `books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStoreConfigFromCloud(): Promise<StoreConfig> {
  try {
    const snap = await getDoc(doc(db, 'store_config', 'main'));
    if (!snap.exists()) return DEFAULT_STORE_CONFIG;
    const data = snap.data();
    const rawWhatsapp = String(data.whatsappNumber || '').replace(/\D/g, '');
    const resolvedWhatsapp =
      !rawWhatsapp || rawWhatsapp === '919422009767'
        ? DEFAULT_STORE_CONFIG.whatsappNumber
        : rawWhatsapp;
    return {
      announcements: Array.isArray(data.announcements) && data.announcements.length > 0
        ? data.announcements
        : DEFAULT_STORE_CONFIG.announcements,
      codEnabled: Boolean(data.codEnabled),
      freeShippingThreshold: Number(data.freeShippingThreshold ?? 999),
      whatsappNumber: resolvedWhatsapp,
      storeEmail: String(data.storeEmail || DEFAULT_STORE_CONFIG.storeEmail),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch {
    return DEFAULT_STORE_CONFIG;
  }
}

export async function saveStoreConfigToCloud(config: StoreConfig): Promise<void> {
  const path = 'store_config/main';
  try {
    const safeAnnouncements = config.announcements
      .map((s) => s.trim().slice(0, 160))
      .filter(Boolean)
      .slice(0, 6);
    await setDoc(doc(db, 'store_config', 'main'), {
      announcements: safeAnnouncements.length > 0 ? safeAnnouncements : ['Delivery Across India'],
      codEnabled: Boolean(config.codEnabled),
      freeShippingThreshold: Number(config.freeShippingThreshold),
      whatsappNumber: config.whatsappNumber.slice(0, 24),
      storeEmail: config.storeEmail.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchReviewsFromCloud(): Promise<Review[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(60)),
    );
    if (snap.empty) return [];
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: toIsoString(data.createdAt),
      } as Review;
    });
  } catch {
    return [];
  }
}

export async function createReviewInCloud(
  review: Omit<Review, 'id' | 'createdAt'>,
): Promise<Review> {
  const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      bookId: review.bookId,
      userId: review.userId,
      authorName: review.authorName.slice(0, 100),
      rating: Math.min(5, Math.max(1, Number(review.rating))),
      title: review.title.slice(0, 140),
      comment: review.comment.slice(0, 1500),
      verifiedPurchase: Boolean(review.verifiedPurchase),
      createdAt: serverTimestamp(),
    };
    if (review.city) payload.city = review.city.slice(0, 80);
    await setDoc(doc(db, 'reviews', id), payload);
    return {
      ...review,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        displayName: String(data.displayName || displayName),
        email: String(data.email || email),
        phone: data.phone ? String(data.phone) : '',
        address: data.address ? String(data.address) : '',
        city: data.city ? String(data.city) : '',
        state: data.state ? String(data.state) : '',
        pincode: data.pincode ? String(data.pincode) : '',
        wishlistIds: Array.isArray(data.wishlistIds) ? data.wishlistIds : [],
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    }
    const newProfile = {
      uid,
      displayName: (displayName || 'Reader').slice(0, 120),
      email: email.slice(0, 150),
      wishlistIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    const now = new Date().toISOString();
    return {
      uid,
      displayName: displayName || 'Reader',
      email,
      wishlistIds: [],
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfileInCloud(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'phone' | 'address' | 'city' | 'state' | 'pincode' | 'wishlistIds'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) clean.displayName = updates.displayName.slice(0, 120);
    if (updates.phone !== undefined) clean.phone = updates.phone.slice(0, 24);
    if (updates.address !== undefined) clean.address = updates.address.slice(0, 300);
    if (updates.city !== undefined) clean.city = updates.city.slice(0, 80);
    if (updates.state !== undefined) clean.state = updates.state.slice(0, 80);
    if (updates.pincode !== undefined) clean.pincode = updates.pincode.slice(0, 12);
    if (updates.wishlistIds !== undefined) clean.wishlistIds = updates.wishlistIds.slice(0, 100);
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createOrderInCloud(
  orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<Order> {
  const id = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      ...orderData,
      id,
      customerName: orderData.customerName.slice(0, 120),
      customerEmail: orderData.customerEmail.slice(0, 150),
      phone: orderData.phone.slice(0, 24),
      address: orderData.address.slice(0, 300),
      city: orderData.city.slice(0, 80),
      state: orderData.state.slice(0, 80),
      pincode: orderData.pincode.slice(0, 12),
      items: orderData.items.slice(0, 50),
      status: 'Placed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      ...orderData,
      id,
      status: 'Placed',
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrdersFromCloud(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(
      query(
        collection(db, 'orders'),
        where('userId', '==', uid),
        limit(30),
      ),
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        } as Order;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(50)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as Order;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusInCloud(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSourcingRequestInCloud(
  reqData: Omit<SourcingRequest, 'id' | 'createdAt' | 'status'>,
): Promise<SourcingRequest> {
  const id = `src_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `sourcing_requests/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      userId: reqData.userId,
      requesterName: reqData.requesterName.slice(0, 120),
      phone: reqData.phone.slice(0, 24),
      bookTitle: reqData.bookTitle.slice(0, 200),
      status: 'Requested',
      createdAt: serverTimestamp(),
    };
    if (reqData.authorOrPublisher) {
      payload.authorOrPublisher = reqData.authorOrPublisher.slice(0, 150);
    }
    if (reqData.language) payload.language = reqData.language.slice(0, 40);
    if (reqData.notes) payload.notes = reqData.notes.slice(0, 600);
    await setDoc(doc(db, 'sourcing_requests', id), payload);
    return {
      ...reqData,
      id,
      status: 'Requested',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSourcingRequestsForAdmin(): Promise<SourcingRequest[]> {
  const path = 'sourcing_requests';
  try {
    const snap = await getDocs(
      query(collection(db, 'sourcing_requests'), orderBy('createdAt', 'desc'), limit(40)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: toIsoString(data.createdAt),
      } as SourcingRequest;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUserSourcingRequests(uid: string): Promise<SourcingRequest[]> {
  const path = 'sourcing_requests';
  try {
    const snap = await getDocs(
      query(collection(db, 'sourcing_requests'), where('userId', '==', uid), limit(25)),
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          createdAt: toIsoString(data.createdAt),
        } as SourcingRequest;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSourcingStatusInCloud(
  requestId: string,
  status: SourcingRequest['status'],
): Promise<void> {
  const path = `sourcing_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'sourcing_requests', requestId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function subscribeNewsletterInCloud(email: string): Promise<void> {
  const id = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `newsletter_subscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletter_subscribers', id), {
      id,
      email: email.trim().slice(0, 150),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
