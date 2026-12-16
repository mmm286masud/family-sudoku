"""Check that the Pages candidate contains the expected public game files."""

from hashlib import sha256
import json
from pathlib import Path
import re
import sys


MANIFEST = "release.json"
ASSET_VERSION = re.compile(r'\./(v-[0-9a-f]{16})/start\.mjs')


def release_manifest(root, revision):
    if revision is not None and not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Expected a full Git commit SHA")
    files = {
        file.relative_to(root).as_posix(): sha256(file.read_bytes()).hexdigest()
        for file in sorted(root.rglob("*"))
        if file.is_file() and file != root / MANIFEST
    }
    return {"revision": revision, "files": files}


def check(root):
    required = {
        "index.html",
        MANIFEST,
        "kazudoku/index.html",
        "kazudoku/levels.json",
        "kazudoku/start.mjs",
        "kazudoku/art/pillar.png",
        "play/index.html",
        "play/level-1.html",
        "play/assets/sprites/portraits/dad.png",
    }
    paths = [item.relative_to(root) for item in root.rglob("*") if item.is_file()]
    published = {item.as_posix() for item in paths}
    forbidden = [
        item for item in paths
        if item.suffix.lower() not in {".css", ".html", ".js", ".json", ".mjs", ".png"}
        or any(part.startswith(".") or part in {"fixtures", "tests", "test-results"} for part in item.parts)
    ]
    if missing := required - published:
        raise SystemExit("Missing public game files: " + ", ".join(sorted(missing)))
    if forbidden:
        raise SystemExit("Unexpected public files: " + ", ".join(map(str, sorted(forbidden))))

    html = (root / "kazudoku/index.html").read_text(encoding="utf-8")
    if any(marker in html for marker in ("{%", "{{", "kazudoku-account", "csrf_token")):
        raise SystemExit("Pages must contain the rendered guest edition")
    manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
    if manifest != release_manifest(root, manifest.get("revision")):
        raise SystemExit("Published files do not match the release manifest")
    version = ASSET_VERSION.search(html)
    if version is None or any(
        f"kazudoku/{version[1]}/{name}" not in published
        for name in ("start.mjs", "tutorial.mjs", "levels.json", "tutorial.css", "art/pillar.png")
    ):
        raise SystemExit("Pages must contain Kazudoku's versioned entry assets")
    print(f"Verified {len(paths)} published files and both standalone games.")


if __name__ == "__main__":
    check(Path(sys.argv[1]))
