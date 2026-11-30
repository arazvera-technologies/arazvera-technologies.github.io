import os
import json
from urllib.parse import parse_qs
from price_preview import rates_snapshot, demo_quote
from db_probe import startup_database_status
from wsgiref.simple_server import make_server, WSGIRequestHandler

HOME = b'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ARAZVERA Store Staging</title><body style="background:#101820;color:#eee;font:18px system-ui;max-width:700px;margin:40px auto;padding:20px"><h1>ARAZVERA TECHNOLOGIES</h1><h2>Explore our products and services</h2><p>No account or payment is required to browse.</p><p><a style="color:#8ce3ef;font-weight:bold" href="https://arazvera-technologies.github.io/buyer-lab/store-demo/">Browse products and public demos</a></p><p><a style="color:#8ce3ef" href="https://arazvera-technologies.github.io/">About ARAZVERA</a></p><p>Public catalog and services are open to visitors. Customer accounts are hosted on the dedicated <a style="color:#8ce3ef" href="https://arazvera-customer.onrender.com/account/">customer portal</a>. Live purchases and private downloads are not enabled.</p><p><a style="color:#8ce3ef" href="https://arazvera-technologies.github.io/buyer-lab/">Browse public demos</a></p><p><a style="color:#8ce3ef" href="https://arazvera-technologies.github.io/buyer-lab/freelance.html">Freelance enquiry via email</a></p></body></html>'''
HEALTH = b'{"status":"ok","mode":"staging","accounts":false,"tickets":false,"payment":false,"private_download":false}'
LEGACY_DISABLED_ROUTES = frozenset({'/demo/cart-invoice', '/demo/cart-confirm', '/demo/cart-download', '/api/demo/cart-quote', '/api/demo/customer/requests', '/api/auth/google', '/api/auth/google/callback', '/google-demo-success', '/customer-preview', '/customer-preview/'})

def application(environ, start_response):
    path = environ.get('PATH_INFO', '/')
    method = environ.get('REQUEST_METHOD', 'GET')
    headers = [('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'), ('Referrer-Policy', 'no-referrer')]
    if path in ('/api/demo/crypto-rates', '/api/demo/crypto-quote') and method in ('GET', 'HEAD'):
        allowed_origins = {item.strip() for item in os.getenv(
            'PUBLIC_PRICE_PREVIEW_ORIGINS', 'https://arazvera-technologies.github.io'
        ).split(',') if item.strip()}
        origin = environ.get('HTTP_ORIGIN', '')
        if origin and origin in allowed_origins:
            headers.extend([('Access-Control-Allow-Origin', origin), ('Vary', 'Origin')])
    if path in LEGACY_DISABLED_ROUTES or path.startswith('/customer-preview/assets/'):
        status, content, kind = '410 Gone', b'Legacy test and payment preview retired. Use the current customer portal and public catalogue; no online payment is active.', 'text/plain; charset=utf-8'
    elif method not in ('GET', 'HEAD'):
        status, content, kind = '405 Method Not Allowed', b'Method not allowed', 'text/plain'
        headers.append(('Allow', 'GET, HEAD'))
    elif path == '/db-healthz':
        code, content = startup_database_status()
        status, kind = ('200 OK' if code == 200 else '503 Service Unavailable'), 'application/json'
    elif path in ('/api/demo/crypto-rates', '/api/demo/crypto-quote'):
        kind = 'application/json'
        try:
            if path.endswith('crypto-rates'):
                result = rates_snapshot()
                status = '200 OK' if result['rates'] else '503 Service Unavailable'
            else:
                raw = environ.get('QUERY_STRING', '')
                if len(raw) > 256:
                    raise ValueError('Invalid query')
                params = parse_qs(raw, strict_parsing=True, max_num_fields=2)
                if set(params) != {'usd', 'asset'} or any(len(v) != 1 for v in params.values()):
                    raise ValueError('Invalid query')
                result = demo_quote(params['usd'][0], params['asset'][0], rates_snapshot())
                status = '200 OK'
        except ValueError:
            result, status = {'error': 'Invalid demo quote', 'payment_enabled': False}, '400 Bad Request'
        except LookupError:
            result, status = {'error': 'Fresh rate unavailable', 'payment_enabled': False}, '503 Service Unavailable'
        content = json.dumps(result).encode('utf-8')
    elif path == '/healthz':
        status, content, kind = '200 OK', HEALTH, 'application/json'
    elif path == '/':
        status, content, kind = '200 OK', HOME, 'text/html; charset=utf-8'
    else:
        status, content, kind = '404 Not Found', b'Not found', 'text/plain'
    start_response(status, headers + [('Content-Type', kind), ('Content-Length', str(len(content)))])
    return [b'' if method == 'HEAD' else content]

class PrivateQueryHandler(WSGIRequestHandler):
    def log_request(self, code='-', size='-'):
        if self.path.startswith('/api/auth/google'):
            self.log_message('Redacted demo request %s', code)
        else:
            super().log_request(code, size)

if __name__ == '__main__':
    startup_database_status()
    with make_server('0.0.0.0', int(os.getenv('PORT', '10000')), application, handler_class=PrivateQueryHandler) as server:
        server.serve_forever()
