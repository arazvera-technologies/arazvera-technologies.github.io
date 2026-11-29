"""Pure threshold-sweep planning. This module never moves funds or queries a wallet.

Only independently confirmed on-chain receipts are eligible. Manual ledger reviews
and operator-entered receipt observations are intentionally excluded.
"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, localcontext

SUPPORTED_ASSET_NETWORKS = {
    "BTC": {"Bitcoin"},
    "ETH": {"Ethereum"},
    "USDT": {"Ethereum", "TRON"},
    "USDC": {"Ethereum"},
    "TRX": {"TRON"},
}
NETWORK_FEE_ASSET = {"Bitcoin": "BTC", "Ethereum": "ETH", "TRON": "TRX"}
MIN_SWEEP_INTERVAL = timedelta(hours=24)


def _decimal(value, name, allow_zero=False):
    if isinstance(value, bool):
        raise ValueError("Invalid " + name)
    try:
        number = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("Invalid " + name) from None
    if not number.is_finite() or (number < 0 if allow_zero else number <= 0):
        raise ValueError("Invalid " + name)
    return number


def _utc_datetime(value, name):
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            raise ValueError("Invalid " + name) from None
    if not isinstance(value, datetime) or value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("Invalid " + name + ": timezone-aware datetime required")
    return value.astimezone(timezone.utc)


def _fmt(value):
    return format(value, "f")


def plan_threshold_sweep(
    receipts,
    *,
    asset,
    network,
    threshold_usd,
    asset_usd_rate,
    network_fee_amount,
    network_fee_asset,
    network_fee_asset_usd_rate,
    minimum_destination_amount="0",
    network_fee_balance=None,
    max_fee_ratio="0.02",
    last_sweep_at=None,
    now=None,
):
    """Return a review-only sweep candidate; never create or submit a transfer.

    Receipt rows must carry both onchain_verified=True and
    funds_received_confirmed=True. A manually reviewed row is not sufficient.
    Network fees are valued in USD and are paid in the chain's native asset.
    """
    asset = str(asset).strip().upper()
    network = str(network).strip()
    if network not in SUPPORTED_ASSET_NETWORKS.get(asset, set()):
        raise ValueError("Unsupported asset/network pair")
    expected_fee_asset = NETWORK_FEE_ASSET[network]
    network_fee_asset = str(network_fee_asset).strip().upper()
    if network_fee_asset != expected_fee_asset:
        raise ValueError("Network fee must use the network's native asset")

    threshold = _decimal(threshold_usd, "USD threshold")
    asset_rate = _decimal(asset_usd_rate, "asset USD rate")
    fee_amount = _decimal(network_fee_amount, "network fee", allow_zero=True)
    fee_rate = _decimal(network_fee_asset_usd_rate, "network fee USD rate")
    minimum = _decimal(minimum_destination_amount, "destination minimum", allow_zero=True)
    fee_limit = _decimal(max_fee_ratio, "maximum fee ratio", allow_zero=True)
    if fee_limit > 1:
        raise ValueError("Maximum fee ratio cannot exceed 1")

    current_time = _utc_datetime(now, "current time") if now is not None else datetime.now(timezone.utc)
    previous_sweep = _utc_datetime(last_sweep_at, "last sweep time") if last_sweep_at is not None else None

    if not isinstance(receipts, (list, tuple)):
        raise ValueError("Receipts must be a list or tuple")
    seen_ids = set()
    eligible = []
    for row in receipts:
        if not isinstance(row, dict):
            raise ValueError("Invalid receipt row")
        receipt_id = str(row.get("receipt_id", "")).strip()
        if not receipt_id:
            raise ValueError("Receipt ID is required")
        if receipt_id in seen_ids:
            raise ValueError("Duplicate receipt ID")
        seen_ids.add(receipt_id)
        if str(row.get("asset", "")).strip().upper() != asset:
            continue
        if str(row.get("network", "")).strip() != network:
            continue
        if row.get("settled") is True:
            continue
        if row.get("onchain_verified") is not True or row.get("funds_received_confirmed") is not True:
            continue
        amount = _decimal(row.get("amount"), "receipt amount")
        eligible.append((receipt_id, amount))

    gross_amount = sum((amount for _, amount in eligible), Decimal("0"))
    gross_usd = gross_amount * asset_rate
    fee_usd = fee_amount * fee_rate
    net_usd = gross_usd - fee_usd
    with localcontext() as context:
        context.prec = 48
        fee_ratio = fee_usd / gross_usd if gross_usd > 0 else Decimal("0")

    if network_fee_asset == asset:
        candidate_amount = gross_amount - fee_amount
    else:
        candidate_amount = gross_amount

    status = "NO_VERIFIED_RECEIPTS"
    if eligible:
        if network_fee_asset != asset:
            available_fee_balance = _decimal(
                "0" if network_fee_balance is None else network_fee_balance,
                "network fee balance",
                allow_zero=True,
            )
            if available_fee_balance < fee_amount:
                status = "HOLD_INSUFFICIENT_NETWORK_FEE_BALANCE"
            elif candidate_amount < minimum:
                status = "HOLD_BELOW_DESTINATION_MINIMUM"
            elif fee_ratio > fee_limit:
                status = "HOLD_FEE_TOO_HIGH"
            elif net_usd < threshold:
                status = "HOLD_BELOW_USD_THRESHOLD"
            elif previous_sweep is not None and current_time - previous_sweep < MIN_SWEEP_INTERVAL:
                status = "HOLD_DAILY_INTERVAL"
            else:
                status = "READY_FOR_OWNER_REVIEW"
        elif candidate_amount < 0:
            status = "HOLD_FEE_EXCEEDS_ASSET_BALANCE"
        elif candidate_amount < minimum:
            status = "HOLD_BELOW_DESTINATION_MINIMUM"
        elif fee_ratio > fee_limit:
            status = "HOLD_FEE_TOO_HIGH"
        elif net_usd < threshold:
            status = "HOLD_BELOW_USD_THRESHOLD"
        elif previous_sweep is not None and current_time - previous_sweep < MIN_SWEEP_INTERVAL:
            status = "HOLD_DAILY_INTERVAL"
        else:
            status = "READY_FOR_OWNER_REVIEW"

    return {
        "status": status,
        "asset": asset,
        "network": network,
        "eligible_receipt_ids": [receipt_id for receipt_id, _ in eligible],
        "eligible_receipt_count": len(eligible),
        "gross_amount": _fmt(gross_amount),
        "asset_usd_rate": _fmt(asset_rate),
        "gross_usd_estimate": _fmt(gross_usd),
        "network_fee_amount": _fmt(fee_amount),
        "network_fee_asset": network_fee_asset,
        "network_fee_usd_estimate": _fmt(fee_usd),
        "candidate_amount_estimate": _fmt(candidate_amount),
        "net_usd_estimate": _fmt(net_usd),
        "threshold_usd": _fmt(threshold),
        "fee_ratio": _fmt(fee_ratio),
        "max_fee_ratio": _fmt(fee_limit),
        "minimum_destination_amount": _fmt(minimum),
        "owner_review_required": True,
        "transfer_requested": False,
        "auto_transfer_enabled": False,
        "execution_performed": False,
        "balance_checked_onchain": False,
        "note": "Planning only. No wallet, API, exchange, blockchain or transfer was accessed.",
    }
