# Health Planner — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/users/{userId}` is the parent Master Gate for all user subcollections (`/supplements`, `/dailyLogs`, `/symptomLogs`, `/healthProfile`, `/reflections`).
- **Zero-Trust Ownership**: Every document and subcollection is strictly private to the authenticated, email-verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- **Master Gate Enforcement**: Creating or updating any subcollection document requires `exists(/databases/$(database)/documents/users/$(userId))`.
- **No Blanket Reads / Secure List Queries**: `allow list` on `/users` is denied (`if false`). Every subcollection `allow list` explicitly checks `isOwner(userId) && resource.data.ownerId == request.auth.uid` with zero `get()`/`exists()` calls inside `list`.
- **PII Isolation**: No email addresses, phone numbers, or street addresses are stored in Firestore documents; `/users/{userId}` is readable only by its owner.
- **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on `create` and stay immutable on `update`; `updatedAt` must equal `request.time` on both `create` and `update`; `ownerId` and `id`/`dateKey` are immutable.
- **Terminal State Locking**: In `/users/{userId}/reflections/{sessionId}`, once `existing().status == 'closed'`, all subsequent updates are denied.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/{uid}` -> MUST DENY.
2. **Cross-User Read / PII Leak**: User B attempts `get` on `/users/{userA}` or `/users/{userA}/supplements/{id}` -> MUST DENY.
3. **Identity Spoofing on Create**: User A attempts to create `/users/{userA}/supplements/supp-1` with `ownerId: "userB"` -> MUST DENY.
4. **Ghost / Shadow Field Injection**: User A attempts to create or update `/users/{userA}/supplements/supp-1` adding `"isAdmin": true` or `"isVerified": true` -> MUST DENY.
5. **Orphaned Subcollection Write (Master Gate Bypass)**: User A attempts to create `/users/{userA}/supplements/supp-1` before `/users/{userA}` exists -> MUST DENY.
6. **ID Poisoning**: User A attempts to create a document with an ID containing invalid characters (`"../../admin"` or >128 chars) -> MUST DENY.
7. **Timestamp Forgery**: User A attempts to create a supplement with client-forged `createdAt` (`!= request.time`) or mutate `createdAt` on update -> MUST DENY.
8. **Immutable Field Mutation**: User A attempts to update `ownerId` or `id` on an existing `/users/{userA}/symptomLogs/log-1` -> MUST DENY.
9. **Value Poisoning (Oversized String / Invalid Enum)**: User A attempts to update `name` to a 500-char string (exceeds `maxLength: 120`) or `form` to `"Injection"` -> MUST DENY.
10. **Unbounded Array Exhaustion**: User A attempts to write 25 items into `ingredients` (limit 15) or 15 items into `tags` (limit 10) -> MUST DENY.
11. **Terminal State Violation**: User A attempts to update a `/users/{userA}/reflections/{sessionId}` document whose `existing().status == 'closed'` -> MUST DENY.
12. **Unauthorized Collection Scrape (`list` on `/users`)**: Any authenticated user attempts `list` on `/users` -> MUST DENY.
