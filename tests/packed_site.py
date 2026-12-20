"""Use the same loopback origin for persistence and production handovers."""
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread


class Site(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/factory/', '/previous'):
            self.send_error(404)
            return
        data = self.server.game if self.path == '/factory/' else b'<!doctype html><title>Factory 1</title>'
        self.send_response(200)
        self.send_header('Content-type', 'text/html; charset=utf-8')
        self.send_header('Content-length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


@contextmanager
def packed_site():
    # Serve both tabs the same bytes without passing the entire game through Playwright's control channel.
    with ThreadingHTTPServer(('127.0.0.1', 0), Site) as server:
        server.game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').read_bytes()
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
