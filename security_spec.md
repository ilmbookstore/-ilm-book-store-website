# Ilm Book Store Security Specification

## 1. Data Invariants
- **Catalog (`books/{bookId}`)**: Publicly readable storefront inventory. Only verified store admins (`isAdmin()`) may create, update, or delete catalog items. All string fields enforce `maxLength` bounds and numeric fields (`price`, `originalPrice`, `stock`, `pages`) enforce non-negative bounds.
- **Store Configuration (`store_config/{configId}`)**: Publicly readable configuration (announcement messages, COD toggle, free shipping threshold, support contact). Only verified store admins may modify store settings.
- **User Profiles (`users/{userId}`)**: PII-isolated (`email`, `phone`, `address`, `city`, `state`, `pincode`). Only the authenticated owner (`request.auth.uid == userId`) or a verified admin may read or write a user document. Users cannot escalate privileges or inject arbitrary fields.
- **Orders (`orders/{orderId}`)**: Contains customer PII (`customerName`, `customerEmail`, `phone`, `address`). Only the order owner (`resource.data.userId == request.auth.uid`) or a verified admin may read/list. Creation requires verified email auth (`request.auth.token.email_verified == true`), `incoming().userId == request.auth.uid`, valid status (`'Placed'`), and valid server timestamp (`request.time`). Status transitions after placement are restricted to admins (or owner cancellation while status is `'Placed'`).
- **Reviews (`reviews/{reviewId}`)**: Publicly readable verified reviews. Authenticated verified-email users can create reviews referencing an existing `/books/{bookId}` document (`exists(...)`) with `userId == request.auth.uid` and rating between 1 and 5.
- **Sourcing Requests (`sourcing_requests/{requestId}`)**: Private to requester (`userId == request.auth.uid`) and admins. Requires verified-email auth on creation.
- **Newsletter Subscribers (`newsletter_subscribers/{subId}`)**: Write-once creation with strict email validation; readable only by admins to protect subscriber emails from scraping.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated write to `/books/hack-book` -> `PERMISSION_DENIED` (requires `isAdmin()`).
2. Non-admin verified user toggling `codEnabled` in `/store_config/main` -> `PERMISSION_DENIED` (requires `isAdmin()`).
3. Unverified email claim spoofing admin email (`email_verified: false`) -> `PERMISSION_DENIED` (`email_verified == true` enforced).
4. Authenticated user reading another user's `/users/{otherUid}` PII document -> `PERMISSION_DENIED`.
5. Authenticated user creating `/users/{uid}` with shadow field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` blocks shadow fields).
6. Authenticated user listing `/orders` without `userId == request.auth.uid` filter -> `PERMISSION_DENIED` (`allow list` evaluates `resource.data.userId == request.auth.uid`).
7. User creating an order with `status: 'Delivered'` or spoofed `userId` -> `PERMISSION_DENIED`.
8. User updating their own order to change `total` from `1200` to `1` -> `PERMISSION_DENIED`.
9. User submitting a review for a non-existent `bookId: 'fake-id'` -> `PERMISSION_DENIED` (`exists(/databases/$(database)/documents/books/...)` enforced).
10. Resource exhaustion payload with 10,000-character ID or title string -> `PERMISSION_DENIED` (`isValidId` and `.size()` bounds).
11. User reading `/newsletter_subscribers` list to harvest customer emails -> `PERMISSION_DENIED` (admin-only read).
12. Creating `/orders/{id}` with backdated client `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
