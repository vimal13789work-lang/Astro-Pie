# Surya Panchang Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Every unspecified path in Firestore denies all read and write access (`match /{document=**} { allow read, write: if false; }`).
2. **Verified Identity Mandate**: All read/write operations require an authenticated Firebase Auth user (`request.auth != null`) with `request.auth.token.email_verified == true`.
3. **Strict Owner Isolation (Zero Cross-User Access & Zero PII Storage)**:
   - `/users/{userId}` can ONLY be accessed (`get`, `create`, `update`, `delete`) when `request.auth.uid == userId`. No `list` queries are permitted on `/users` or `/users/{userId}/vaults`.
   - No PII fields (`email`, `phone`, `address`) are stored in Firestore documents.
4. **Master Gate Relational Integrity**:
   - Any read/write on `/users/{userId}/vaults/{vaultId}` MUST verify via `get()` that the parent `/users/{userId}` document exists and its `ownerId == request.auth.uid`.
5. **Path Variable Hardening**:
   - `{userId}` and `{vaultId}` MUST satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1..128) on single-document operations.
6. **Immutable Ownership & Temporal Integrity**:
   - `ownerId` and `createdAt` are immutable after creation.
   - `createdAt == request.time` on `create`; `updatedAt == request.time` on `create` and `update`.
7. **Strict Schema & Volumetric Bounds**:
   - `hasAll` + `hasOnly` on create; action-based `affectedKeys().hasOnly(...)` + `isValid[Entity]()` on every update.
   - Every string has explicit `.size()` bounds; every array has explicit `.size() <= MAX` bounds and first-element type validation when non-empty.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Vault Read**: Unauthenticated client calls `get(/users/uid1/vaults/main)`.
2. **Cross-User Vault Read (PII/Data Leak)**: User `uid2` calls `get(/users/uid1/vaults/main)`.
3. **Collection Enumeration (`list`)**: Authenticated user `uid1` calls `list(/users)` or `list(/users/uid1/vaults)`.
4. **Unverified Email Write**: Authenticated user `uid1` with `email_verified: false` attempts to `create` `/users/uid1`.
5. **Identity Spoofing on Create**: User `uid1` attempts to `create` `/users/uid1` with `{ ownerId: "uid2", ... }`.
6. **Shadow Field Injection on Create**: User `uid1` attempts to `create` `/users/uid1` with extra ghost field `{ isAdmin: true }`.
7. **Orphaned Vault Creation (Master Gate Bypass)**: User `uid1` attempts to `create` `/users/uid1/vaults/main` before parent `/users/uid1` exists.
8. **ID Poisoning Attack**: User `uid1` attempts to `create` `/users/uid1/vaults/bad$id..with spaces` or a 200-char ID.
9. **Client Timestamp Forgery**: User `uid1` attempts to `create` `/users/uid1/vaults/main` with a client-forged `createdAt` or `updatedAt` != `request.time`.
10. **Immutable Field Tampering on Update**: User `uid1` attempts to `update` `/users/uid1/vaults/main` changing `ownerId` or `createdAt`.
11. **Value Poisoning & Array Overflow**: User `uid1` attempts to `update` `/users/uid1/vaults/main` with `profiles` containing 30 items (> 25 limit) or `deviceLabel` exceeding 80 chars, or `babyNameShortlist: [12345]` (non-string first element).
12. **Shadow Field Injection on Update**: User `uid1` attempts to `update` `/users/uid1/vaults/main` adding `{ role: "admin" }` alongside valid `updatedAt`.
