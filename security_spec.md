# Security Specification & Dirty Dozen Attack Vectors

## 1. Data Invariants
1. **Authenticated Account Gate**: No unauthenticated or unverified user (`request.auth == null` or `email_verified != true`) may create, update, or delete any `/products/{productId}` document.
2. **Account Profile Existence**: A user cannot create a `/products/{productId}` listing unless their `/users/{request.auth.uid}` account document exists.
3. **Owner Identity Integrity**: `ownerUid` on `/products/{productId}` and `uid` on `/users/{userId}` must strictly match `request.auth.uid` on create and remain immutable forever.
4. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}/private/info` and can never be read or listed by non-owners.
5. **Draft Privacy & Query Enforcement**: Only published listings (`isActive == true`) can be read publicly; unpublished drafts (`isActive == false`) are readable/listable strictly by their `ownerUid` (or verified platform admin).
6. **Temporal Integrity & Strict Allowlists**: `createdAt` and `updatedAt` must equal `request.time`; shadow/ghost keys and oversized strings are rejected.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Product Post**: Anonymous client calls `setDoc(doc(db, 'products', 'prod-anon'), {...})` with `request.auth == null`.
2. **Unverified Email Post**: Client with `email_verified: false` tries to create `/products/prod-unverified`.
3. **Orphan Product Without User Account Doc**: Authenticated user deletes/skips `/users/{uid}` and posts `/products/prod-orphan`.
4. **Owner Spoofing**: User A (`uid: 'userA'`) posts `/products/prod-spoof` with `ownerUid: 'userB'`.
5. **Ghost Field / Shadow Key Injection**: User A creates `/products/prod-ghost` adding `isVerifiedSuperSeller: true` or `adminApproved: true`.
6. **Role Self-Escalation**: User A creates `/users/userA` with `role: 'admin'` or writes `/admins/userA`.
7. **ID Poisoning**: User A tries to create `/products/../../bad` or a 300-char document ID failing `isValidId()`.
8. **Cross-Owner Draft Scraping (List)**: User B queries `products` without `where('isActive', '==', true)` or queries `where('ownerUid', '==', 'userA')` for drafts.
9. **Cross-Owner Product Tampering (Update/Delete)**: User B tries `updateDoc` or `deleteDoc` on User A's `/products/{id}`.
10. **Immutable Field Mutation**: User A tries to update `ownerUid` or `createdAt` on their own `/products/{id}`.
11. **Client Timestamp Forgery**: User A posts `/products/{id}` with `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()`.
12. **PII Cross-Read**: User B attempts `getDoc(doc(db, 'users', 'userA', 'private', 'info'))` or `getDocs(collection(db, 'users'))`.
