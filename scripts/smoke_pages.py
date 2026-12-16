"""Verify that a deployed Pages site serves the expected release and both games."""

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
from time import sleep
from urllib.error import URLError
from urllib.parse import quote, urlencode, urljoin
from urllib.request import Request, urlopen

from check_pages import ASSET_VERSION, MANIFEST

GAME_ROUTES = {
    "index.html": "",
    "kazudoku/index.html": "kazudoku/",
    "play/index.html": "play/",
    "kazudoku/levels.json": "kazudoku/levels.json",
    "kazudoku/tutorial.mjs": "kazudoku/tutorial.mjs",
    "kazudoku/tutorial.css": "kazudoku/tutorial.css",
    "play/level-1.html": "play/level-1.html",
    "play/assets/sprites/portraits/dad.png": "play/assets/sprites/portraits/dad.png",
}


def read(base_url, route, revision):
    url = urljoin(base_url.rstrip("/") + "/", quote(route))
    query = urlencode({"revision": revision}) if revision else ""
    request = Request(url + ("?" + query if query else ""), headers={"Cache-Control": "no-cache"})
    with urlopen(request, timeout=10) as response:
        return response.read(), response.headers


def smoke(base_url, expected):
    revision = expected["revision"]
    manifest, _ = read(base_url, MANIFEST, revision)
    if json.loads(manifest) != expected:
        raise ValueError("Unexpected release manifest")

    def check_file(file, route):
        content, headers = read(base_url, route, revision)
        if sha256(content).hexdigest() != expected["files"][file]:
            raise ValueError(f"Unexpected file content at /{route}")
        mime = headers.get_content_type()
        if file.endswith(".mjs") and mime not in {"text/javascript", "application/javascript"}:
            raise ValueError(f"Unexpected JavaScript content type: {mime}")
        return content

    game = None
    for file, route in GAME_ROUTES.items():
        content = check_file(file, route)
        if file == "kazudoku/index.html":
            game = content.decode("utf-8")
    version = ASSET_VERSION.search(game)
    if version:
        for name in ("start.mjs", "levels.json", "tutorial.css", "art/pillar.png"):
            path = f"kazudoku/{version[1]}/{name}"
            check_file(path, path)

    print(f"Verified both games and release {revision or 'local preview'}.")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Site root, including the repository path")
    parser.add_argument("manifest", type=Path, help="Expected release.json from the tested build")
    parser.add_argument("--attempts", type=int, default=1)
    args = parser.parse_args()
    if args.attempts < 1:
        parser.error("--attempts must be positive")
    expected = json.loads(args.manifest.read_text(encoding="utf-8"))
    for attempt in range(args.attempts):
        try:
            smoke(args.url, expected)
            return
        except (URLError, TimeoutError, ValueError) as error:
            if attempt == args.attempts - 1:
                raise SystemExit(f"Pages smoke check failed: {error}") from error
            print(f"Pages smoke attempt {attempt + 1} failed: {error}", flush=True)
            sleep(10)


if __name__ == "__main__":
    main()
