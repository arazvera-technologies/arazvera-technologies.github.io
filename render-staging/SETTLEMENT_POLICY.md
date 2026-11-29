# ARAZVERA threshold settlement policy — preview only

This module is a pure calculation and review planner. It does not connect to a wallet, exchange, blockchain, database, or API. It does not sign, send, schedule, or request a transfer.

## Eligibility

A receipt is counted only when all of the following are true:

- Its asset and network exactly match the requested settlement batch.
- `onchain_verified` is exactly `true`.
- `funds_received_confirmed` is exactly `true`.
- It has not already been marked settled.
- Its receipt ID is unique in the input batch.

A manually entered receipt, operator review, invoice amount match, or explorer link is not enough. The existing Treasury ledger currently records manual observations and does not provide these machine-verified fields, so it must not be connected directly to this planner.

## Decision logic

1. Aggregate eligible receipts by one asset and one network.
2. Value the gross amount using the supplied fresh USD reference rate.
3. Value network fees in the network's native asset (BTC for Bitcoin, ETH for Ethereum, TRX for TRON).
4. For TRC20 USDT, check that a separate TRX gas balance is sufficient. For ERC20 assets, check ETH. Native-asset fees are deducted from the candidate amount when the fee asset is the same as the received asset.
5. Hold if the destination minimum is not met, the fee ratio exceeds the configured limit, or the net USD estimate is below the USD threshold.
6. Allow at most one candidate per 24-hour interval.
7. Return `READY_FOR_OWNER_REVIEW` only. A human must verify legal eligibility, exchange deposit instructions, network, address, amount and fee before any separate transfer process.

## Default policy parameters

The caller must supply the USD threshold, asset/USD rate, network fee estimate, fee-asset/USD rate, and destination minimum. The default maximum fee ratio is 2%; the minimum interval is 24 hours. These are policy defaults for testing, not approved live operating settings.

## Hard boundaries

- `transfer_requested`, `auto_transfer_enabled`, and `execution_performed` are always false.
- The module does not read the user's current balance.
- It does not mark a receipt as paid or a sweep as complete.
- It is not integrated into Render routes or the production Treasury.
- Do not feed manually reviewed receipts into the confirmed fields.
