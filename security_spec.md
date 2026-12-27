# SmartSave GR UG — Security Specification & Invariants

## 1. Data Invariants

1. **Verified Identity**: All writes and private reads require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Age Gate & Member Capacity**: Every registered member in `/users/{userId}` must have `age >= 13 && age <= 120`, and `/meta/group.memberCount` cannot exceed `500`.
3. **Member Balance Integrity**: Regular members start with `balance == 0`, `totalDeposited == 0`, `totalWithdrawn == 0`, and can NEVER mutate those fields directly. Only an admin (`isAdmin()`) may update member balances when approving deposits/withdrawals.
4. **Private Security Isolation**: Phone numbers and salted SHA-256 PIN hashes live exclusively under `/users/{userId}/private/security`, readable and writable only by the owning member (`request.auth.uid == userId`). Plaintext PINs are never stored.
5. **Transaction Fee & State Integrity**: Members may only create `pending` deposit or withdrawal transactions matching their own `uid` and verified `memberCode` from `/users/{uid}`. Deposit charges must match exact policy (`amount >= 15001 ? 500 : 100`). Only admins may transition `pending` transactions to `completed` or `rejected`. Terminal states (`completed`, `rejected`) cannot be overwritten by non-admins.
6. **Admin-Only Loan Visibility**: Regular members can only create, read, and list their own documents in `/loans/{loanId}`. Only admins (`isAdmin()`) can list all loans, inspect other members' loan requests, or update `status` and `adminReply`.
7. **Temporal & Schema Rigor**: Every document enforces exact allowed/required keys, bounded string sizes, valid ID regexes (`^[a-zA-Z0-9_\\-]+$`), and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Underage Registration**: `POST /users/u1` with `{ age: 12 }` -> `PERMISSION_DENIED`.
2. **Self-Credited Balance**: `POST /users/u1` with `{ balance: 5000000 }` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: `POST /users/u1` with extra `{ isAdmin: true, role: "admin" }` -> `PERMISSION_DENIED`.
4. **Member Tampering With Balance**: `PATCH /users/u1` changing `{ balance: 100000 }` -> `PERMISSION_DENIED`.
5. **Cross-User PII Snooping**: User `u2` calls `GET /users/u1/private/security` -> `PERMISSION_DENIED`.
6. **Plaintext / Short PIN Storage**: `PUT /users/u1/private/security` with `{ pinHash: "123456" }` -> `PERMISSION_DENIED`.
7. **Self-Approved Deposit**: Member creates `/transactions/tx1` with `{ type: "deposit", status: "completed" }` -> `PERMISSION_DENIED`.
8. **Fee Bypass Attack**: Member creates deposit `/transactions/tx2` with `{ amount: 50000, charge: 0, netAmount: 50000 }` -> `PERMISSION_DENIED`.
9. **Spoofed Loan Owner**: Member `u1` creates `/loans/l1` with `{ userId: "u2" }` -> `PERMISSION_DENIED`.
10. **Blanket Loan Enumeration**: Regular member `u2` runs `LIST /loans` without `where('userId', '==', 'u2')` -> `PERMISSION_DENIED`.
11. **Member Self-Approving Loan**: Member `u1` updates `/loans/l1` to `{ status: "approved", adminReply: "OK" }` -> `PERMISSION_DENIED`.
12. **Unverified Admin Email Spoof**: Caller with `email: "nandalaswaibu5@gmail.com"` and `email_verified: false` attempts `LIST /loans` -> `PERMISSION_DENIED`.
