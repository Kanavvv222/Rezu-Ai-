# Security Specification — ResuAi Firestore Rules

## 1. Data Invariants
1. **Default-Deny Catch-All**: No path is readable or writable unless explicitly matched and verified.
2. **Verified Google Identity Required**: Every authenticated read/write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Strict Tenant Isolation**: Every document under `/users/{userId}` (including `private`, `resumes`, `workspace`, and `aiSync`) is readable and writable exclusively by `request.auth.uid == userId`.
4. **PII Isolation**: User email addresses are isolated in `/users/{userId}/private/info` and never placed on `/users/{userId}` or shared collections.
5. **Privilege Escalation Prevention**: Clients can only create `/users/{userId}` with `plan == 'free'`, and cannot mutate `plan` via client updates.
6. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Master Gate**: Subcollection writes verify parent `/users/{userId}` exists (`exists(/databases/$(database)/documents/users/$(userId))`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: `GET /users/uid_a` with `auth = null`.
2. **Cross-User Profile Read**: `GET /users/uid_a` with `auth.uid = uid_b`.
3. **Unverified Email Spoof**: `SET /users/uid_a` with `auth.uid = uid_a`, `email_verified = false`.
4. **Self-Assigned Pro Plan on Create**: `CREATE /users/uid_a` with `plan: "pro"`.
5. **Plan Upgrade Tampering on Update**: `UPDATE /users/uid_a` changing `plan` from `"free"` to `"lifetime"`.
6. **Ghost Field Shadow Update**: `UPDATE /users/uid_a` with `{ isAdmin: true, updatedAt: serverTimestamp() }`.
7. **Cross-User PII Leak**: `GET /users/uid_a/private/info` with `auth.uid = uid_b`.
8. **Cross-User Saved Resume Listing**: `LIST /users/uid_a/resumes` with `auth.uid = uid_b`.
9. **Owner ID Spoofing on Saved Resume**: `CREATE /users/uid_a/resumes/res_1` with `ownerId: "uid_b"`.
10. **ID Poisoning**: `CREATE /users/uid_a/resumes/<130-char-invalid-id>` or `res$bad`.
11. **Backdated Timestamp Forgery**: `CREATE /users/uid_a/resumes/res_2` with `createdAt: "2020-01-01T00:00:00Z"`.
12. **Value Poisoning / Oversized Payload**: `UPDATE /users/uid_a/resumes/res_1` with `score: 999` or a 200KB `label`.
