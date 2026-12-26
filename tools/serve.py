"""Local dev server: the browser may keep files, but must ask "is mine still the newest?" every time.

Why: python's plain `http.server` sends no caching rules, so browsers
guess and reuse old copies of style.css / picker.js for a while. While
we're editing files every few minutes that means "I changed it but I
don't see it". This adds `Cache-Control: no-cache` to every response:
an unchanged file gets a tiny "304, keep yours" answer, a changed one is
sent again. So pages are always the newest AND still switch quickly.

(Neocities sets its own caching when the site is live; this is only for
working locally.)

usage: python3 tools/serve.py   -> http://localhost:8765
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

PORT = int(os.environ.get('PORT', 8765))   # tests use their own port: PORT=8791 python3 tools/serve.py


class NoCacheHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # GitHub Pages answers /skills with skills.html. do the same here
        file = super().translate_path(path)
        page = Path(file + '.html')
        return str(page) if not file.endswith('/') and page.is_file() else file

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parent.parent)   # serve the site folder
    print(f'serving http://localhost:{PORT} (always the newest files)')
    # python lets only 5 requests wait in line and refuses the rest. a page here asks for 100+ files at once,
    # so now and then pictures or a stylesheet went missing
    ThreadingHTTPServer.request_queue_size = 256
    ThreadingHTTPServer(('', PORT), NoCacheHandler).serve_forever()
