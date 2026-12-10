# Rentora Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to `userId` (`ownerId == request.auth.uid`), and only verified authenticated owners (`request.auth.token.email_verified == true`) may read or write their own hierarchy.
2. Subcollections require the parent `/users/{userId}` document to exist (`exists()`).
3. Units must reference an existing Property owned by the user; Leases must reference an existing Property and Unit; MeterReadings (`elec`, `dg`, `water`, `gas`) must reference an existing Unit (`currReading >= prevReading`, `delta == currReading - prevReading`); Invoices must reference an existing Lease; Payments must reference an existing Invoice; Expenses must reference an existing Property.
4. `ownerId`, `createdAt`, and relational foreign keys (`propertyId`, `unitId`, `leaseId`, `invoiceId`) are immutable after creation.
5. `createdAt` and `updatedAt` timestamps must match `request.time` on write.
6. Financial fields on terminal states (`Lease.status == 'Ended'`, `Invoice.status == 'Paid'`, `Invoice.status == 'CarriedForward'`) are locked against client mutation (except non-financial WhatsApp dispatch audit fields on `Paid` invoices). Move-out deposit offsets and Section 194-IB TDS reconciliations create immutable `DepositOffset` / `TDS` payment receipts linked to covered open invoices atomically.
7. Landlord PAN (`landlordPan`) is strictly validated against Indian PAN format (`^([A-Z]{5}[0-9]{4}[A-Z])?$`) and Tenant KYC stores only masked last-4 metadata (`kycLast4` max 8 chars).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B attempts `get(/users/userA/leases/lease1)` or `get(/users/userA/expenses/exp1)`.
2. **Unverified Email Write**: User A with `email_verified: false` creates a property or expense.
3. **Owner Spoofing**: User B creates `/users/userB/expenses/e1` with `ownerId: "userA"`.
4. **Shadow Ghost Field**: User A creates an invoice or expense with extra `isAdmin: true`.
5. **Orphan Record**: User A creates an expense or unit referencing nonexistent `propertyId: "missing"`.
6. **Negative Meter / Negative Charge Tampering**: User A logs `currReading: 100` when `prevReading: 500`, or `lateFee: -500`, or `tdsRate: -5`.
7. **Timestamp Forgery**: User A creates a lease or expense with client-supplied `createdAt` in the past.
8. **Immutable Key Hijack**: User A updates an invoice changing `leaseId` or an expense changing `propertyId`.
9. **Terminal Invoice Financial Tampering**: User A updates `netPayable` or `paidAmount` on an invoice whose existing `status == 'Paid'` or `'CarriedForward'`.
10. **Terminal Lease Mutation**: User A updates an ended lease (`existing().status == 'Ended'`).
11. **Oversized ID or Invalid PAN Poisoning**: User A writes an invalid `landlordPan: "12345"` or writes a 2KB template string (`> 1200` chars).
12. **Blanket Collection Scrape**: User B runs `list` on `/users` or `/users/userA/expenses`.
