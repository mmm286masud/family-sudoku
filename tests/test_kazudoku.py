from copy import deepcopy
from functools import lru_cache
from itertools import permutations
import json
import re
import sqlite3
from pathlib import Path

import pytest

import database
import kazudoku
from kazudoku import LEVELS, solved
from kazudoku_rules import check_board, seat_coordinates, validate_catalog

PROGRESS = "/kazudoku/api/progress"
TUTORIAL = LEVELS[0]
ANSWER = {**TUTORIAL["fixed"], "mom": [0, 1], "son": [1, 1]}
PARTIAL = {**TUTORIAL["fixed"], "mom": [0, 1]}
WRONG = {**TUTORIAL["fixed"], "mom": [1, 1], "son": [0, 1]}


def save(client, placements, *, level=TUTORIAL, revision=0, check=False, **extra):
    return client.put(f'{PROGRESS}/{level["id"]}', json={
        "revision": revision,
        "levelVersion": level["levelVersion"],
        "placements": placements,
        "check": check,
        **extra,
    })


def test_guest_can_play_but_cannot_access_account_progress(client):
    page = client.get("/kazudoku/")
    assert b"Sign in to save progress" in page.data
    assert b"Completion history" not in page.data
    assert client.get(PROGRESS).status_code == 401
    assert save(client, PARTIAL).status_code == 401


def test_account_can_resume_board_and_see_verified_completion(client, register, login):
    register(client)
    login(client)
    assert b"Completion history" in client.get("/kazudoku/").data
    result = save(client, PARTIAL)
    assert result.get_json() == {"revision": 1, "completion": None}

    client.post("/logout")
    login(client)
    progress = client.get(PROGRESS)
    assert progress.headers["Cache-Control"] == "no-store"
    assert progress.get_json()["boards"][TUTORIAL["id"]] == {"placements": PARTIAL, "revision": 1}
    assert progress.get_json()["history"] == []

    wrong = save(client, WRONG, revision=1, check=True)
    assert wrong.get_json()["completion"] is None
    valid = save(client, ANSWER, revision=2, check=True)
    completion = valid.get_json()["completion"]
    assert completion["level_id"] == TUTORIAL["id"]
    assert completion["completed_at"].endswith("Z")
    duplicate = save(client, ANSWER, revision=3, check=True)
    assert duplicate.get_json()["completion"] == completion
    assert client.get(PROGRESS).get_json()["history"] == [completion]

    reset = save(client, TUTORIAL["fixed"], revision=4)
    assert reset.status_code == 200
    assert client.get(PROGRESS).get_json()["history"] == [completion]


def test_accounts_are_isolated_and_client_cannot_claim_a_completion(client, register, login):
    register(client, email="first@example.com")
    login(client, email="first@example.com")
    assert save(client, ANSWER, check=True).status_code == 200
    first_id = database_id("first@example.com")
    client.post("/logout")

    register(client, email="second@example.com")
    login(client, email="second@example.com")
    assert client.get(PROGRESS).get_json() == {"boards": {}, "recent": [], "history": []}
    assert save(client, PARTIAL, user_id=first_id).status_code == 400
    assert save(client, WRONG, completed=True).status_code == 400
    assert save(client, LEVELS[2]["fixed"], level=LEVELS[2]).status_code == 403
    assert save(client, ANSWER).get_json()["completion"] is None
    assert save(client, LEVELS[2]["fixed"], level=LEVELS[2]).status_code == 403
    assert save(client, ANSWER, revision=1, check=True).get_json()["completion"]
    assert save(client, LEVELS[1]["fixed"], level=LEVELS[1]).status_code == 200


def test_skipping_tutorial_does_not_record_completion(client, register, login):
    register(client)
    login(client)
    second = LEVELS[1]
    third = LEVELS[2]
    assert save(client, second["fixed"], level=second).status_code == 200
    assert save(client, third["fixed"], level=third).status_code == 403
    answer = {**second["fixed"], "mom": [0, 1], "son": [1, 2], "daughter": [2, 2]}
    response = save(client, answer, level=second, revision=1, check=True)
    assert response.get_json()["completion"]["level_id"] == second["id"]
    assert save(client, third["fixed"], level=third).status_code == 200
    assert [row["level_id"] for row in client.get(PROGRESS).get_json()["history"]] == [second["id"]]


def database_id(email):
    with database.get_db() as connection:
        user = connection.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    connection.close()
    return user["id"]


@pytest.mark.parametrize("placements", [
    {"mom": [0, 1]},
    {**TUTORIAL["fixed"], "mom": [1, 0]},
    {**TUTORIAL["fixed"], "mom": [0, 0]},
    {**TUTORIAL["fixed"], "mom": [False, 1]},
    {**TUTORIAL["fixed"], "daughter": [1, 1]},
    {**TUTORIAL["fixed"], "dad": [1, 1]},
])
def test_invalid_boards_are_rejected(client, register, login, placements):
    register(client)
    login(client)
    assert save(client, placements, check=True).status_code == 400
    assert client.get(PROGRESS).get_json()["boards"] == {}


def test_stale_and_wrong_version_writes_are_rejected(client, register, login):
    register(client)
    login(client)
    assert save(client, PARTIAL).status_code == 200
    assert save(client, ANSWER, check=True).status_code == 409
    assert save(client, ANSWER, revision=1, levelVersion=2).status_code == 400
    assert client.get(PROGRESS).get_json()["boards"][TUTORIAL["id"]]["placements"] == PARTIAL


def test_kazudoku_migration_keeps_legacy_result(client, register, login):
    register(client)
    login(client)
    connection = database.get_db()
    try:
        user_id = connection.execute("SELECT id FROM users").fetchone()["id"]
        connection.execute("DROP TABLE kazudoku_saves")
        connection.execute("DROP TABLE kazudoku_completions")
        connection.execute("""
            INSERT INTO game_results (user_id, puzzle_id, difficulty, completion_time, result, request_id)
            VALUES (?, 'demo-001', 'Tutorial', 45, 'Completed', 'legacy-attempt')
        """, (user_id,))
        connection.commit()
        database.init_db()
        database.init_db()
        assert save(client, ANSWER, check=True).status_code == 200
        legacy = connection.execute("SELECT puzzle_id, completion_time FROM game_results").fetchall()
        assert [tuple(row) for row in legacy] == [("demo-001", 45)]
    finally:
        connection.close()


def test_csrf_required_for_account_save(client, register, login, monkeypatch):
    register(client)
    login(client)
    monkeypatch.setitem(client.application.config, "WTF_CSRF_ENABLED", True)
    assert save(client, PARTIAL).status_code == 400


def test_login_returns_to_kazudoku(client, register):
    register(client)
    response = client.post("/login?next=kazudoku", data={
        "email": "player@example.com", "password": "Password123",
    })
    assert response.location == "/kazudoku/"


@lru_cache
def published_solutions(level_id):
    level = next(item for item in LEVELS if item["id"] == level_id)
    fixed = level["fixed"]
    movable = [name for name in level["characters"] if name not in fixed]
    available = sorted(seat_coordinates(level) - set(map(tuple, fixed.values())))
    return [
        board
        for seats in permutations(available, len(movable))
        if solved(level, board := {**fixed, **dict(zip(movable, map(list, seats)))})
    ]


@pytest.mark.parametrize("level", LEVELS, ids=lambda level: level["id"])
def test_server_accepts_exactly_one_solution_per_level(level):
    assert len(published_solutions(level["id"])) == 1


def test_account_can_complete_entire_published_campaign(client, register, login):
    register(client)
    login(client)
    for level in LEVELS:
        answer, = published_solutions(level["id"])
        response = save(client, answer, level=level, check=True)
        assert response.status_code == 200
        assert response.get_json()["completion"]["level_id"] == level["id"]
    progress = client.get(PROGRESS).get_json()
    assert len(progress["history"]) == len(LEVELS) == 30
    assert len(progress["boards"]) == 30


FIXTURES = Path(__file__).parent / "fixtures"
FURNITURE_LEVELS = json.loads((FIXTURES / "kazudoku-furniture-levels.json").read_text(encoding="utf-8"))
FURNITURE_GOLDEN = json.loads((FIXTURES / "kazudoku-furniture-golden.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("level", FURNITURE_LEVELS, ids=lambda level: level["id"])
def test_furniture_golden_states_and_exact_solution(level):
    validate_catalog([level])
    name = level["id"]
    for board in FURNITURE_GOLDEN[name]["boards"]:
        expected = {"status": board["status"], "clueStatuses": board["clueStatuses"]}
        assert check_board(level, board["placements"]) == expected

    fixed = level["fixed"]
    movable = [name for name in level["characters"] if name not in fixed]
    seats = seat_coordinates(level) - set(map(tuple, fixed.values()))
    matches = []
    for arrangement in permutations(sorted(seats), len(movable)):
        board = fixed | dict(zip(movable, map(list, arrangement)))
        if solved(level, board):
            matches.append(board)
    assert matches == [FURNITURE_GOLDEN[name]["solution"]]


@pytest.mark.parametrize("problem", ["duplicate", "overlap", "no_anchor", "invalid_fixed"])
def test_catalog_rejects_invalid_furniture(problem):
    room, pillar = deepcopy(FURNITURE_LEVELS)
    if problem == "duplicate":
        pillar["id"] = room["id"]
    elif problem == "overlap":
        pillar["objects"][0]["at"] = pillar["blockers"][0]["at"]
    elif problem == "no_anchor":
        room["clues"][0]["b"]["id"] = "missing"
    else:
        room["fixed"]["grandma"] = room["objects"][0]["at"]
    with pytest.raises(ValueError, match="Kazudoku level"):
        validate_catalog([room, pillar])


def test_account_api_enforces_furniture_and_blockers(client, register, login, monkeypatch):
    # Exercise the real API with the fixtures available only to this test.
    room, pillar = validate_catalog(FURNITURE_LEVELS)
    monkeypatch.setattr(kazudoku, "LEVELS", FURNITURE_LEVELS)
    monkeypatch.setattr(kazudoku, "LEVEL_INDEX", {level["id"]: i for i, level in enumerate(FURNITURE_LEVELS)})
    register(client)
    login(client)
    pillar_answer = FURNITURE_GOLDEN[pillar["id"]]["solution"]
    assert save(client, pillar_answer, level=pillar, check=True).status_code == 403
    for level in (room, pillar):
        answer = FURNITURE_GOLDEN[level["id"]]["solution"]
        for cell in [*level["objects"], *level["blockers"], {"at": [0, 0]}]:
            assert save(client, {**answer, "mom": cell["at"]}, level=level, check=True).status_code == 400
        assert save(client, answer, level=level, check=True, objects=[]).status_code == 400
        wrong = {**answer, "dad": [0, 2], "mom": [1, 1]}
        assert save(client, wrong, level=level, check=True).get_json()["completion"] is None
        result = save(client, answer, level=level, check=True, revision=1)
        assert result.get_json()["completion"]["level_id"] == level["id"]
    assert {row["level_id"] for row in client.get(PROGRESS).get_json()["history"]} == {room["id"], pillar["id"]}


def test_dashboard_shows_current_kazudoku_completions_separately(client, register, login):
    register(client)
    login(client)
    assert save(client, ANSWER, check=True).status_code == 200

    dashboard = client.get("/dashboard").data
    assert b"Family Sudoku" in dashboard
    assert b"Resume Kazudoku" in dashboard
    assert b"First Family Gathering" in dashboard
    assert b"1 of 7 complete" in dashboard


def test_stale_account_page_cannot_save_under_another_session(client, register, login):
    register(client)
    login(client)
    stale_page = {"X-Kazudoku-Account": "other-account"}
    assert client.get(PROGRESS, headers=stale_page).status_code == 401
    response = client.put(f'{PROGRESS}/{TUTORIAL["id"]}', headers=stale_page, json={
        "revision": 0, "levelVersion": 1, "placements": ANSWER, "check": True,
    })
    assert response.status_code == 401
    assert client.get(PROGRESS).get_json()["history"] == []


def test_kazudoku_public_guest_mode_has_no_account_entrypoints(client, register, login):
    register(client)
    login(client)
    client.application.config["KAZUDOKU_ACCOUNTS_ENABLED"] = False
    try:
        game = client.get("/kazudoku/")
        assert b"Sign in to save progress" not in game.data
        assert b"kazudoku-account" not in game.data
        assert b"script-src 'self'" in game.data
        assert game.headers["Content-Security-Policy"] == "frame-ancestors 'none'"
        assert game.headers["X-Content-Type-Options"] == "nosniff"
        assert client.get(PROGRESS).status_code == 404
        assert save(client, ANSWER, check=True).status_code == 404
        assert client.get("/dashboard").status_code == 200
    finally:
        client.application.config["KAZUDOKU_ACCOUNTS_ENABLED"] = True


def test_kazudoku_account_save_requires_csrf_and_bounds_body(client, register, login, monkeypatch):
    register(client)
    login(client)
    monkeypatch.setitem(client.application.config, "WTF_CSRF_ENABLED", True)
    response = client.get("/kazudoku/")
    token = re.search(rb'name="csrf_token" value="([^"]+)"', response.data)[1].decode()
    assert save(client, ANSWER, check=True).status_code == 400
    response = client.put(f'{PROGRESS}/{TUTORIAL["id"]}', json={"large": "x" * 4096},
                          headers={"X-CSRFToken": token})
    assert response.status_code == 413
    response = client.put(f'{PROGRESS}/{TUTORIAL["id"]}', json={
        "revision": 0, "levelVersion": 1, "placements": ANSWER, "check": True,
    }, headers={"X-CSRFToken": token, "Origin": "https://other.example"})
    assert response.status_code == 403
    assert client.get(PROGRESS).get_json()["history"] == []


def test_kazudoku_database_unavailable_returns_retryable_response(client, register, login, monkeypatch):
    register(client)
    login(client)

    def unavailable():
        raise sqlite3.OperationalError("private diagnostic")

    monkeypatch.setattr(kazudoku, "get_db", unavailable)
    response = save(client, ANSWER, check=True)
    assert response.status_code == 503
    assert response.headers["Retry-After"] == "5"
    assert response.headers["Cache-Control"] == "no-store"
    assert response.get_json() == {"error": "temporarily-unavailable"}
