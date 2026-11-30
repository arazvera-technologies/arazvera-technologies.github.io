import unittest
from app import application

LEGACY_ROUTES = (
    "/demo/cart-invoice",
    "/demo/cart-confirm",
    "/demo/cart-download",
    "/api/demo/cart-quote",
)

class LegacyPaymentRouteTests(unittest.TestCase):
    def request(self, path, method):
        result = []
        body = b"".join(application({"PATH_INFO": path, "REQUEST_METHOD": method},
            lambda status, headers: result.append(status)))
        return result[0], body

    def test_legacy_payment_and_sample_download_routes_are_retired(self):
        for path in LEGACY_ROUTES:
            for method in ("GET", "POST"):
                with self.subTest(path=path, method=method):
                    status, body = self.request(path, method)
                    self.assertEqual(status, "410 Gone")
                    self.assertIn(b"Legacy payment preview retired", body)
                    self.assertNotIn(b"Simulate payment", body)
                    self.assertNotIn(b"Download demo text sample", body)

if __name__ == "__main__":
    unittest.main()
