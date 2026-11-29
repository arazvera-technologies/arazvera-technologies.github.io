# Customer wallet and merchant treasury — implementation boundary

**Status: design and profile UI only. No real customer funds are held, credited, or spent.**

## What exists today

- Customer sign-in is a Neon Auth test preview.
- The current Neon production branch has no application finance tables. The staging branches contain authentication tables and a test-only customer request table; there is no wallet ledger or deposit table.
- The public catalogue is quote-led. Its 44 historical records are not automatically sale-cleared.
- The crypto rate feed is informational. The demo cart quote uses illustrative tier values and returns `payment_enabled=false` and `transfer_requested=false`.
- The ARAZVERA Treasury dashboard and its SQLite records are not proof of an independent blockchain wallet or a verified deposit/payout address. AERON wallet status remains **unknown**.

## Keep the two wallet domains separate

1. **Customer wallet:** a per-customer, USD-denominated stored-value liability. It belongs to the verified customer account and is used only for that customer's purchases.
2. **Merchant treasury:** ARAZVERA's proceeds after confirmed customer payments. This is separate from customer balances and separate from AERON Trading. The intended settlement policy remains threshold-based, with a daily review when the provider is available; no payout occurs while the destination wallet is unverified.

Never show the merchant treasury balance as a customer's available balance. Never expose private keys or seed phrases to the website.

## Required finance data model

- `finance.wallet_accounts`: one account per verified Neon Auth subject, currency, status and freeze state.
- `finance.journal_entries` and `finance.ledger_postings`: immutable double-entry records, idempotency keys and currency-level balancing.
- `finance.deposit_intents`: provider, asset, network, requested amount, locked USD conversion, expiry and lifecycle state.
- `finance.provider_events`: unique provider/event IDs, verified signatures, payload hashes and processing state.
- `finance.orders`: server-priced SKU lines, licence/readiness approval, amount, wallet hold and capture state.
- `finance.download_entitlements`: customer/order/SKU binding, release identifier, expiry and revocation state.
- `finance.payout_batches` and `finance.payout_attempts`: threshold evaluation, destination verification, approvals, idempotency and settlement receipts.
- `finance.audit_events`: actor, action, reference and timestamp for all financial state transitions.

## Non-negotiable accounting and security rules

- The browser never supplies a balance, final price, credit amount, order status or download entitlement.
- Every journal entry balances by currency. Ledger rows are append-only; corrections use reversing entries, not edits.
- A provider webhook must pass signature verification and replay/idempotency checks. A blockchain deposit is credited only after the configured confirmation depth and reconciliation.
- A quote is not a deposit instruction. The deposit intent fixes asset, network, amount, expiry, exchange rate and fee treatment.
- Checkout reserves funds atomically under a database transaction/row lock. Capture debits the customer's wallet only once. Insufficient balance offers a verified top-up flow; it never creates a negative balance.
- A download entitlement is issued only after a captured/settled order **and** explicit product release/licence clearance. Payment alone must not unlock an unapproved historical catalogue record.
- Refunds and chargebacks use compensating ledger entries and revoke or suspend entitlements where the contract permits.
- Available balance is derived from posted credits minus captured debits, active holds/reservations and applicable fees; pending deposits are displayed separately and are not spendable.

## Customer journey once a compliant provider is selected

1. Customer opens a deposit intent from the authenticated profile.
2. The provider issues a unique address/reference for the selected asset and exact network. The site displays the amount, expiry, minimum confirmations and network fee.
3. A verified webhook plus chain reconciliation marks the deposit confirmed. The ledger credits the customer's wallet exactly once.
4. The profile shows available, pending and reserved balances with a transaction history.
5. The customer selects products. The server validates current sale eligibility and final USD prices, then reserves the required balance.
6. On successful capture, the ledger posts the debit, the order is marked paid, and only the cleared release's download entitlement is issued.
7. Merchant proceeds are accounted separately and swept to the verified AERON Treasury destination only under the agreed threshold policy.

## Activation gate

Do not enable top-ups, wallet spending, deposit addresses or downloads until a payment/custody provider is confirmed to support the seller and customer jurisdictions, its webhook and confirmation model is tested, the finance schema is migrated to the intended production database, the ledger reconciliation tests pass, and the product releases/licences are cleared. Do not route around provider or jurisdiction restrictions.
