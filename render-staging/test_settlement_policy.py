import unittest
from datetime import datetime, timedelta, timezone

from settlement_policy import plan_threshold_sweep


NOW = datetime(2026, 11, 29, 8, 0, tzinfo=timezone.utc)


def receipt(receipt_id="r-1", amount="80", **overrides):
    row = {
        "receipt_id": receipt_id,
        "asset": "USDT",
        "network": "TRON",
        "amount": amount,
        "onchain_verified": True,
        "funds_received_confirmed": True,
        "settled": False,
    }
    row.update(overrides)
    return row


def plan(rows, **overrides):
    args = {
        "asset": "USDT",
        "network": "TRON",
        "threshold_usd": "100",
        "asset_usd_rate": "1",
        "network_fee_amount": "2",
        "network_fee_asset": "TRX",
        "network_fee_asset_usd_rate": "0.12",
        "network_fee_balance": "10",
        "minimum_destination_amount": "10",
        "max_fee_ratio": "0.02",
        "now": NOW,
    }
    args.update(overrides)
    return plan_threshold_sweep(rows, **args)


class ThresholdSettlementPolicyTests(unittest.TestCase):
    def test_only_independently_confirmed_receipts_are_counted(self):
        result = plan([
            receipt("verified-a", "80"),
            receipt("verified-b", "70"),
            receipt("manual-only", "900", onchain_verified=False),
            receipt("not-confirmed", "500", funds_received_confirmed=False),
            receipt("already-settled", "400", settled=True),
        ])
        self.assertEqual(result["status"], "READY_FOR_OWNER_REVIEW")
        self.assertEqual(result["eligible_receipt_ids"], ["verified-a", "verified-b"])
        self.assertEqual(result["gross_amount"], "150")
        self.assertEqual(result["net_usd_estimate"], "149.76")

    def test_manual_observations_never_trigger_sweep(self):
        result = plan([receipt("manual", "1000", onchain_verified=False)])
        self.assertEqual(result["status"], "NO_VERIFIED_RECEIPTS")
        self.assertEqual(result["eligible_receipt_count"], 0)

    def test_below_usd_threshold_is_held(self):
        result = plan([receipt(amount="50")])
        self.assertEqual(result["status"], "HOLD_BELOW_USD_THRESHOLD")

    def test_excessive_fee_ratio_is_held(self):
        result = plan(
            [receipt(amount="100")],
            threshold_usd="10",
            network_fee_amount="10",
            network_fee_asset_usd_rate="1",
            network_fee_balance="20",
        )
        self.assertEqual(result["status"], "HOLD_FEE_TOO_HIGH")

    def test_insufficient_native_gas_balance_is_held(self):
        result = plan(
            [receipt(amount="200")],
            network_fee_balance="1",
        )
        self.assertEqual(result["status"], "HOLD_INSUFFICIENT_NETWORK_FEE_BALANCE")

    def test_destination_minimum_is_enforced(self):
        result = plan(
            [receipt(amount="0.05")],
            threshold_usd="0.01",
            minimum_destination_amount="0.1",
        )
        self.assertEqual(result["status"], "HOLD_BELOW_DESTINATION_MINIMUM")

    def test_at_most_one_sweep_candidate_per_24_hours(self):
        result = plan(
            [receipt(amount="200")],
            last_sweep_at=NOW - timedelta(hours=12),
        )
        self.assertEqual(result["status"], "HOLD_DAILY_INTERVAL")

    def test_same_asset_network_fee_is_deducted_from_candidate_amount(self):
        result = plan_threshold_sweep(
            [dict(receipt("btc", "0.01"), asset="BTC", network="Bitcoin")],
            asset="BTC",
            network="Bitcoin",
            threshold_usd="500",
            asset_usd_rate="60000",
            network_fee_amount="0.0001",
            network_fee_asset="BTC",
            network_fee_asset_usd_rate="60000",
            minimum_destination_amount="0.001",
            max_fee_ratio="0.02",
            now=NOW,
        )
        self.assertEqual(result["status"], "READY_FOR_OWNER_REVIEW")
        self.assertEqual(result["candidate_amount_estimate"], "0.0099")

    def test_duplicate_receipt_ids_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            plan([receipt("same"), receipt("same")])

    def test_invalid_asset_network_and_fee_asset_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Unsupported"):
            plan([receipt()], network="Bitcoin")
        with self.assertRaisesRegex(ValueError, "native asset"):
            plan([receipt()], network_fee_asset="ETH")

    def test_invalid_amount_and_time_are_rejected(self):
        with self.assertRaises(ValueError):
            plan([receipt(amount="NaN")])
        with self.assertRaises(ValueError):
            plan([receipt()], last_sweep_at="2026-11-29T01:00:00")

    def test_planner_never_executes_a_transfer(self):
        result = plan([receipt(amount="200")])
        self.assertFalse(result["transfer_requested"])
        self.assertFalse(result["auto_transfer_enabled"])
        self.assertFalse(result["execution_performed"])
        self.assertTrue(result["owner_review_required"])
        self.assertFalse(result["balance_checked_onchain"])


if __name__ == "__main__":
    unittest.main()
