# Lokaler Entwicklungs-Server ohne Browser-Cache, damit Änderungen nach F5 sofort sichtbar sind.
# Aufruf (im Projektordner):  python tools/dev-server.py   →  http://localhost:5173
import http.server
import os

PORT = 5173


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
print(f'GymClicker läuft auf http://localhost:{PORT}')
http.server.ThreadingHTTPServer(('', PORT), NoCacheHandler).serve_forever()
