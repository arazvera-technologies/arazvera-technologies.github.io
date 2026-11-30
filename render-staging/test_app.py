import os
import unittest
from unittest.mock import patch
from app import application


class StagingTests(unittest.TestCase):
    def request(self, path, method='GET'):
        response=[]
        body=b''.join(application({'PATH_INFO':path,'REQUEST_METHOD':method},lambda status,headers: response.append(status)))
        return response[0],body

    def test_health(self):
        status,body=self.request('/healthz')
        self.assertEqual(status,'200 OK')
        self.assertIn(b'"payment":false',body)

    def test_home(self):
        status,body=self.request('/')
        self.assertEqual(status,'200 OK')
        self.assertIn(b'Staging',body)
        self.assertIn(b'No account or payment is required to browse',body)
        self.assertIn(b'https://arazvera-technologies.github.io/buyer-lab/store-demo/',body)
        self.assertIn(b'https://arazvera-technologies.github.io/buyer-lab/freelance.html',body)
        self.assertIn(b'https://arazvera-customer.onrender.com/account/',body)

    def test_public_price_api_cors_allows_only_configured_origin(self):
        with patch.dict(os.environ, {'PUBLIC_PRICE_PREVIEW_ORIGINS': 'https://arazvera-technologies.github.io'}):
            with patch('app.rates_snapshot', return_value={'rates': {'BTC': {'usd': '30000', 'last_updated_at': 1000}}, 'payment_enabled': False}):
                response=[]
                application({'PATH_INFO':'/api/demo/crypto-rates','REQUEST_METHOD':'GET',
                    'HTTP_ORIGIN':'https://arazvera-technologies.github.io'},
                    lambda status, headers: response.append((status, headers)))
                self.assertEqual(response[0][0], '200 OK')
                headers=dict(response[0][1])
                self.assertEqual(headers.get('Access-Control-Allow-Origin'), 'https://arazvera-technologies.github.io')
                self.assertEqual(headers.get('Vary'), 'Origin')
                self.assertNotIn('Access-Control-Allow-Credentials', headers)
        with patch.dict(os.environ, {'PUBLIC_PRICE_PREVIEW_ORIGINS': 'https://arazvera-technologies.github.io'}):
            with patch('app.rates_snapshot', return_value={'rates': {'BTC': {'usd': '30000', 'last_updated_at': 1000}}, 'payment_enabled': False}):
                response=[]
                application({'PATH_INFO':'/api/demo/crypto-rates','REQUEST_METHOD':'GET',
                    'HTTP_ORIGIN':'https://example.invalid'},
                    lambda status, headers: response.append((status, headers)))
                self.assertNotIn('Access-Control-Allow-Origin', dict(response[0][1]))

    def test_legacy_payment_and_customer_preview_routes_are_retired(self):
        paths = (
            '/demo/cart-invoice', '/demo/cart-confirm', '/demo/cart-download',
            '/api/demo/cart-quote', '/api/demo/customer/requests',
            '/api/auth/google', '/api/auth/google/callback',
            '/google-demo-success', '/customer-preview', '/customer-preview/',
            '/customer-preview/assets/index.js',
        )
        for path in paths:
            for method in ('GET', 'POST'):
                with self.subTest(path=path, method=method):
                    status, body = self.request(path, method)
                    self.assertEqual(status, '410 Gone')
                    self.assertIn(b'preview retired', body)
                    self.assertNotIn(b'Simulate payment', body)

    def test_post_blocked(self):
        self.assertEqual(self.request('/api/tickets','POST')[0],'405 Method Not Allowed')

    def test_unknown(self):
        self.assertEqual(self.request('/private.zip')[0],'404 Not Found')


if __name__ == '__main__':
    unittest.main()
