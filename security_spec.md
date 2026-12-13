# DebugMind Firestore Security Specification (Phase 0)

## 1. Data Invariants & Relationship Mapping

Master Source of Truth: `/users/{userId}` where `userId == request.auth.uid`.

1. **PII Isolation (`users/{userId}`)**:
   - Contains user `email` (PII). Only `request.auth.uid == userId` may `get` the document.
   - Collection listing (`/users`) is completely forbidden (`allow list: if false`).
   - Only verified email identities (`request.auth.token.email_verified == true`) may create or update their profile.
   - `uid` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
   - Updating profile settings allows only `['name', 'institution', 'programmeRole', 'updatedAt']`; sign-in sync allows only `['name', 'email', 'updatedAt']` with `incoming().email == request.auth.token.email`.
2. **Master Gate & Ownership (`analyses`, `attempts`, `pilots`)**:
   - No subcollection record (`analyses`, `attempts`, `pilots`) may be created without its parent `/users/{userId}` document existing and matching `get(...).data.uid == request.auth.uid`.
   - `ownerUid` must equal `userId` and `request.auth.uid`, and is immutable.
   - All `allow list` rules explicitly verify `isOwner(userId) && resource.data.ownerUid == request.auth.uid` without delegating trust to client query filters.
   - `analyses` and `attempts` are immutable append-only records (`allow update, delete: if false`).
   - `pilots` updates are locked to `['totalQuestions', 'errors', 'updatedAt']` while locking `ownerUid`, `createdAt`, `studyName`, `category`, and `phase`, and enforcing `0 <= errors <= totalQuestions`.
3. **Path Variable & Volumetric Guards**:
   - Every single-document rule checks `isValidId(...)` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`).
   - Every string field enforces strict `minLength`/`maxLength` and `pattern` constraints matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)

1. **Identity Spoofing on Profile Create**: Creating `/users/victim_uid` while signed in as `attacker_uid` (`uid: "victim_uid"`).
2. **Unverified Email Write**: Creating `/users/attacker_uid` when `request.auth.token.email_verified == false`.
3. **Shadow Field Injection on Profile**: Creating `/users/attacker_uid` with all valid fields plus ghost field `isAdmin: true`.
4. **Immutable Field Tampering on Profile Update**: Updating `/users/user_uid` while changing `createdAt` or `uid`.
5. **PII Blanket Read**: Calling `get(/users/victim_uid)` or `list(/users)` while signed in as `other_uid`.
6. **Orphaned Subcollection Write**: Creating `/users/user_uid/analyses/a1` when `/users/user_uid` parent document does not exist.
7. **Cross-Owner Subcollection Write**: Creating `/users/user_uid/attempts/t1` with `ownerUid: "victim_uid"`.
8. **ID Poisoning Attack**: Writing `/users/user_uid/analyses/invalid$id!with/../../chars` or >128 chars ID.
9. **Resource Exhaustion (1MB String)**: Updating `name` or `institution` to a 100,000-character string exceeding `maxLength`.
10. **Invalid Category / Value Poisoning**: Creating `attempts` with `targetCategory: "M99"` or `difficulty: "Impossible"` or `correct: "yes"`.
11. **Temporal Forgery**: Creating `analyses` with a backdated `createdAt` timestamp not equal to `request.time`.
12. **Pilot Immutable Phase / Out-of-Bounds Update**: Updating `/users/user_uid/pilots/p1` to change `phase` from `"before"` to `"after"` or setting `errors > totalQuestions`.
