#!/usr/bin/env python3
"""Shows the site on this Mac only, at http://localhost:4173. Stop it with Control-C."""
import http.server, os, re, sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Like GitHub Pages: /drive-controls shows drive-controls.html
        local = super().translate_path(path)
        return local + ".html" if not os.path.exists(local) and os.path.exists(local + ".html") else local

    def do_GET(self):
        # Safari only plays videos from servers that can send part of a file
        part = re.match(r"bytes=(\d+)-(\d*)$", self.headers.get("Range", ""))
        path = self.translate_path(self.path)
        if not part or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        start, end = int(part[1]), min(int(part[2] or size - 1), size - 1)
        if start > end:
            return self.send_error(416)
        with open(path, "rb") as f:
            f.seek(start)
            data = f.read(end - start + 1)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_error(self, code, message=None, explain=None):
        if code == 404 and os.path.exists("404.html"):
            body = open("404.html", "rb").read()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().send_error(code, message, explain)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
print(f"Preview: http://localhost:{port}  (Control-C to stop)")
class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        pass  # the browser stopped a download early, which is normal for video

Server(("127.0.0.1", port), Handler).serve_forever()
