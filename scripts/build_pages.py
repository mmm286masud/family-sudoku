"""Build the research site and its static Family Sudoku edition for GitHub Pages."""

import argparse
import json
from hashlib import sha256
from pathlib import Path
from shutil import copy2, copytree
import sys

from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from game import CHARACTER_NAMES, LEVELS
from scripts.check_pages import MANIFEST, release_manifest


def demo_url(endpoint, *, filename=None, level=None):
    if endpoint == "static":
        return f"assets/{filename}"
    if endpoint == "play":
        return f"level-{level}.html"
    if endpoint == "dashboard":
        return "index.html#dashboard"
    if endpoint == "history":
        return "index.html#history"
    raise ValueError(f"Unsupported browser edition endpoint: {endpoint}")


def build(destination, revision=None):
    if destination.exists() and (not destination.is_dir() or any(destination.iterdir())):
        raise ValueError("Choose a new or empty Pages output directory.")
    copytree(ROOT / "research-site", destination, dirs_exist_ok=True)
    play = destination / "play"
    assets = play / "assets"
    assets.mkdir(exist_ok=True)
    for name in ("game.css", "auth.css", "history.css", "family-sudoku-title-screen.png"):
        copy2(ROOT / "static" / name, assets / name)
    copytree(ROOT / "static/sprites/portraits", assets / "sprites/portraits",
             dirs_exist_ok=True)

    env = Environment(
        loader=FileSystemLoader([ROOT / "templates", play]),
        autoescape=select_autoescape(),
    )
    kazudoku = destination / "kazudoku"
    kazudoku_page = kazudoku / "index.html"
    if kazudoku_page.is_file():
        source = ROOT / "research-site" / "kazudoku"
        files = sorted(
            file for file in source.rglob("*")
            if file.is_file() and file.suffix in {".mjs", ".css", ".json", ".png"}
        )
        identity = {file.relative_to(source).as_posix(): sha256(file.read_bytes()).hexdigest() for file in files}
        version = "v-" + sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()[:16]
        for file in files:
            target = kazudoku / version / file.relative_to(source)
            target.parent.mkdir(parents=True, exist_ok=True)
            copy2(file, target)
        html = env.from_string(kazudoku_page.read_text(encoding="utf-8")).render(kazudoku_asset_base=f"./{version}/")
        kazudoku_page.write_text(html, encoding="utf-8")
    env.globals["url_for"] = demo_url
    game = env.get_template("game.html")
    menu = env.get_template("menu.html")
    labels = ["Tutorial", *(level.difficulty for level in LEVELS[1:])]
    (play / "index.html").write_text(menu.render(labels=labels), encoding="utf-8")
    (play / "menu.html").unlink()
    for number, (level, label) in enumerate(zip(LEVELS, labels), 1):
        html = game.render(
            browser_demo=True,
            puzzle=level.puzzle,
            character_names=CHARACTER_NAMES,
            difficulty=label,
            level_number=number,
            level_count=len(LEVELS),
        )
        (play / f"level-{number}.html").write_text(html, encoding="utf-8")

    manifest = release_manifest(destination, revision)
    (destination / MANIFEST).write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--revision", help="Full Git commit SHA for CI builds")
    arguments = parser.parse_args()
    build(arguments.destination, arguments.revision)
