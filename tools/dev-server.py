# Lokaler Entwicklungs-Server ohne Browser-Cache, damit Änderungen nach F5 sofort sichtbar sind.
# Schickt dieselben Sicherheits-Header wie das Hosting (_headers) mit, damit man Fehler schon lokal sieht –
# nur ohne HSTS und „upgrade-insecure-requests“, weil localhost kein HTTPS hat.
# Aufruf (im Projektordner):  python tools/dev-server.py   →  http://localhost:5173
import http.server
import os

PORT = 5173

SECURITY_HEADERS = {
    'Content-Security-Policy': (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        "font-src 'self'; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; "
        "form-action 'none'; frame-ancestors 'self'"
    ),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
}


class DevHandler(http.server.SimpleHTTPRequestHandler):
    # .woff2 und .js mit korrektem Typ ausliefern (wichtig wegen X-Content-Type-Options: nosniff)
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.woff2': 'font/woff2',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        for name, value in SECURITY_HEADERS.items():
            self.send_header(name, value)
        super().end_headers()


os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
print(f'GymClicker läuft auf http://localhost:{PORT}')
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), DevHandler).serve_forever()
