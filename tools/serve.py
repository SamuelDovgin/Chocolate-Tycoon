"""Serves the game from dist/ with caching off.   python3 tools/serve.py [port]"""
import functools
import http.server
import pathlib
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


root = pathlib.Path(__file__).resolve().parent.parent / "dist"
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
print(f"Praline Lane: http://localhost:{port}/", flush=True)
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, directory=root)).serve_forever()
