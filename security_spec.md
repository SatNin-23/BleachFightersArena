# Bleach Fighters Arena — Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private user data (`email`) is strictly stored in `/accounts/{userId}` and can ONLY be read or written by the authenticated owner (`request.auth.uid == userId`). Public profiles in `/profiles/{userId}` contain zero PII.
2. **Verified Identity**: All create/update operations require an authenticated user with a verified email (`request.auth.token.email_verified == true`), and the `uid` field MUST strictly match `request.auth.uid` and remain immutable after creation.
3. **Stat Integrity & Action-Based Updates**: New profiles must initialize with `wins == 0`, `losses == 0`, `matchesPlayed == 0`, and `rating == 1000`. Updates are partitioned strictly into:
   - *Action: Edit Profile* (`handle`, `favoriteFighterId`, `updatedAt` only)
   - *Action: Record Match Result* (`wins`, `losses`, `matchesPlayed`, `rating`, `updatedAt` only, with `matchesPlayed == existing.matchesPlayed + 1`, `wins + losses == matchesPlayed`, single win/loss increment, and bounded rating delta `[-40, +40]`).
4. **Atomic Match Logging & Terminal State Locking**: Creating `/matches/{matchId}` requires the player's `/profiles/{uid}` to exist and atomically increment `matchesPlayed` by `1` in the same batch (`getAfter`). Match records are terminal and strictly immutable (`allow update, delete: if false`).
5. **Temporal Integrity & Path Hardening**: Every single-document operation validates `isValidId(...)` and timestamps must equal `request.time`.
6. **Secure List Queries**: No blanket reads. `/profiles` list enforces `resource.data.isPublic == true`, `/matches` list enforces `resource.data.uid == request.auth.uid`, and `/accounts` disables `list` entirely.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Profile Create**: Adding `"isAdmin": true` to `/profiles/{uid}` create payload -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Profile Create**: Setting `uid: "victim_uid"` while signed in as `attacker_uid` -> `PERMISSION_DENIED`.
3. **Stat Forgery on Profile Create**: Creating a profile with `wins: 999, rating: 4999` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Creating `/profiles/{uid}` when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
5. **PII Leak Attempt**: Signed-in non-owner reading `/accounts/{victimUid}` -> `PERMISSION_DENIED`.
6. **Accounts Collection Scraping**: Calling `list` on `/accounts` -> `PERMISSION_DENIED`.
7. **Rating Manipulation (Value Poisoning)**: Updating `/profiles/{uid}` with `rating: 4999` (+3999 jump) -> `PERMISSION_DENIED`.
8. **Shadow Update Gap**: Updating `/profiles/{uid}` with `handle: "Ichigo"` AND `isPublic: false` in the same write -> `PERMISSION_DENIED`.
9. **Immutable Timestamp Tampering**: Creating or updating a profile with a forged client timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: Creating `/matches/{150-char-junk-id}` -> `PERMISSION_DENIED`.
11. **Orphaned / Non-Atomic Match Creation**: Creating `/matches/{matchId}` without atomically incrementing `/profiles/{uid}.matchesPlayed` in a batch -> `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Attempting to update `outcome` from `'loss'` to `'win'` on an existing `/matches/{matchId}` -> `PERMISSION_DENIED`.
