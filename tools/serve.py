"""Local dev server that tells the browser NEVER to cache.

Why: python's plain `http.server` sends no caching rules, so browsers
guess and reuse old copies of style.css / picker.js for a while. While
we're editing files every few minutes that means "I changed it but I
don't see it". This adds `Cache-Control: no-store` to every response,
so a normal refresh always gets the newest files.

(Neocities sets its own caching when the site is live; this is only for
working locally.)

usage: python3 tools/serve.py   -> http://localhost:8765
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

PORT = 8765


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent.parent)   # serve the site folder
    print(f'serving http://localhost:{PORT} (no caching)')
    ThreadingHTTPServer(('', PORT), NoCacheHandler).serve_forever()
