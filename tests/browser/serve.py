"""Serve built Pages or Flask against disposable test data over loopback."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import logging
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))


def serve_pages(root, port):
    class Handler(SimpleHTTPRequestHandler):
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

        def log_request(self, code="-", size="-"):
            if str(code).startswith("5"):
                super().log_request(code, size)

    with ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=root)) as server:
        server.serve_forever()


def main(mode, port):
    with TemporaryDirectory(prefix="kazudoku-browser-") as temporary:
        if mode == "pages":
            from scripts.build_pages import build

            root = os.environ.get("KAZUDOKU_PAGES_ROOT")
            if root is None:
                root = temporary
                build(Path(root) / "family-sudoku")
            serve_pages(root, port)
        elif mode == "flask":
            import database

            os.environ["PRODUCTION"] = "0"
            database.DATABASE = Path(temporary) / "browser-test.db"
            from app import app

            logging.getLogger("werkzeug").setLevel(logging.WARNING)
            app.run(host="127.0.0.1", port=port, debug=False, use_reloader=False)
        else:
            raise ValueError("Expected pages or flask")


if __name__ == "__main__":
    main(sys.argv[1], int(sys.argv[2]))
