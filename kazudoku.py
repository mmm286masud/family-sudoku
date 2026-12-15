"""Kazudoku's account mode, backed by versioned tables separate from Sudoku."""
from contextlib import closing
import json
from pathlib import Path

from flask import (
    Blueprint, abort, jsonify, make_response, render_template_string,
    request, send_from_directory, session, url_for,
)
from flask_wtf.csrf import generate_csrf

from database import get_db

SITE = Path(__file__).resolve().parent / "research-site" / "kazudoku"
LEVELS = json.loads((SITE / "levels.json").read_text(encoding="utf-8"))
LEVEL_INDEX = {level["id"]: index for index, level in enumerate(LEVELS)}
SAVE_VERSION = 1
DIRECTIONS = {"above": (-1, 0), "below": (1, 0), "left_of": (0, -1), "right_of": (0, 1)}

kazudoku = Blueprint("kazudoku", __name__, url_prefix="/kazudoku")


def valid_placements(level, placements):
    """Accept a partial board, including all fixed pieces, on distinct active tiles."""
    if not isinstance(placements, dict) or not placements.keys() <= set(level["characters"]):
        return False

    playable = {tuple(tile) for tile in level["tiles"]}
    occupied = set()
    for tile in placements.values():
        if not isinstance(tile, list) or len(tile) != 2 or any(type(value) is not int for value in tile):
            return False
        key = tuple(tile)
        if key not in playable or key in occupied:
            return False
        occupied.add(key)
    return all(placements.get(character) == tile for character, tile in level["fixed"].items())


def satisfies_clue(clue, placements):
    left = placements[clue["a"]]
    right = placements[clue["b"]]
    delta = (left[0] - right[0], left[1] - right[1])
    adjacent = abs(delta[0]) + abs(delta[1]) == 1
    if clue["type"] == "adjacent":
        return adjacent
    if clue["type"] == "not_adjacent":
        return not adjacent
    return delta == DIRECTIONS.get(clue["type"])


def solved(level, placements):
    return (
        valid_placements(level, placements)
        and placements.keys() == set(level["characters"])
        and all(satisfies_clue(clue, placements) for clue in level["clues"])
    )


@kazudoku.route("/index.html")
@kazudoku.route("/")
def play():
    authenticated = "user_id" in session
    account = {
        "signedIn": authenticated,
        "login": url_for("login", next="kazudoku"),
        "register": url_for("register", next="kazudoku"),
    }
    if authenticated:
        account.update(
            csrfToken=generate_csrf(),
            progress=url_for(".progress"),
            dashboard=url_for("dashboard"),
            logout=url_for("logout", next="kazudoku"),
        )
    page = render_template_string(
        (SITE / "index.html").read_text(encoding="utf-8"),
        kazudoku_account=account,
        portrait_base=url_for("static", filename="sprites/portraits/"),
    )
    response = make_response(page)
    response.headers["Cache-Control"] = "no-store"
    return response


@kazudoku.get("/<path:filename>")
def asset(filename):
    if Path(filename).suffix not in {".mjs", ".json", ".css", ".png"}:
        abort(404)
    return send_from_directory(SITE, filename)


@kazudoku.after_request
def keep_progress_private(response):
    if request.endpoint in {"kazudoku.progress", "kazudoku.save"}:
        response.headers["Cache-Control"] = "no-store"
    return response


@kazudoku.get("/api/progress")
def progress():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify(error="sign-in-required"), 401

    with closing(get_db()) as connection:
        drafts = connection.execute("""
            SELECT level_id, level_version, save_version, placements, revision
            FROM kazudoku_saves WHERE user_id = ?
            ORDER BY updated_at DESC, level_id
        """, (user_id,)).fetchall()
        history = connection.execute("""
            SELECT level_id, level_version, completed_at
            FROM kazudoku_completions WHERE user_id = ?
            ORDER BY completed_at DESC, level_id
        """, (user_id,)).fetchall()

    current = {level["id"]: level for level in LEVELS}
    boards = {}
    for draft in drafts:
        level = current.get(draft["level_id"])
        if not level or draft["level_version"] != level["levelVersion"]:
            continue
        try:
            placements = json.loads(draft["placements"]) if draft["save_version"] == SAVE_VERSION else None
        except ValueError:
            placements = None
        boards[level["id"]] = {
            "revision": draft["revision"],
            "placements": placements if valid_placements(level, placements) else None,
        }
    return jsonify(boards=boards, recent=list(boards), history=[dict(entry) for entry in history])


@kazudoku.put("/api/progress/<level_id>")
def save(level_id):
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify(error="sign-in-required"), 401
    index = LEVEL_INDEX.get(level_id)
    if index is None:
        return jsonify(error="unknown-level"), 404
    level = LEVELS[index]

    request.max_content_length = 4096
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or payload.keys() != {"revision", "levelVersion", "placements", "check"}:
        return jsonify(error="invalid-save"), 400
    expected_revision = payload["revision"]
    if (
        type(expected_revision) is not int or expected_revision < 0
        or type(payload["levelVersion"]) is not int or payload["levelVersion"] != level["levelVersion"]
        or type(payload["check"]) is not bool
        or not valid_placements(level, payload["placements"])
    ):
        return jsonify(error="invalid-save"), 400

    version = level["levelVersion"]
    placements = payload["placements"]
    with closing(get_db()) as connection, connection:
        connection.execute("BEGIN IMMEDIATE")
        if index > 0:
            prior = LEVELS[index - 1]
            unlocked = connection.execute("""
                SELECT 1 FROM kazudoku_completions
                WHERE user_id = ? AND level_id = ? AND level_version = ?
            """, (user_id, prior["id"], prior["levelVersion"])).fetchone()
            if not unlocked:
                return jsonify(error="locked-level"), 403

        key = (user_id, level_id, version)
        previous = connection.execute("""
            SELECT revision FROM kazudoku_saves WHERE user_id = ? AND level_id = ? AND level_version = ?
        """, key).fetchone()
        current_revision = previous["revision"] if previous else 0
        if expected_revision != current_revision:
            return jsonify(error="stale-save"), 409

        revision = current_revision + 1
        connection.execute("""
            INSERT INTO kazudoku_saves (user_id, level_id, level_version, save_version, placements, revision)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, level_id, level_version) DO UPDATE SET
                placements = excluded.placements, save_version = excluded.save_version,
                revision = excluded.revision, updated_at = STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now')
        """, (*key, SAVE_VERSION, json.dumps(placements), revision))

        verified = payload["check"] and solved(level, placements)
        completion = None
        if verified:
            connection.execute("""
                INSERT INTO kazudoku_completions (user_id, level_id, level_version)
                VALUES (?, ?, ?)
                ON CONFLICT (user_id, level_id, level_version) DO NOTHING
            """, key)
            completion = dict(connection.execute("""
                SELECT level_id, level_version, completed_at FROM kazudoku_completions
                WHERE user_id = ? AND level_id = ? AND level_version = ?
            """, key).fetchone())
    return jsonify(revision=revision, completion=completion)
