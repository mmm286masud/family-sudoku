from itertools import permutations

import pytest

import database
from kazudoku import LEVELS, solved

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
    assert save(client, LEVELS[1]["fixed"], level=LEVELS[1]).status_code == 403
    assert save(client, ANSWER).get_json()["completion"] is None
    assert save(client, LEVELS[1]["fixed"], level=LEVELS[1]).status_code == 403
    assert save(client, ANSWER, revision=1, check=True).get_json()["completion"]
    assert save(client, LEVELS[1]["fixed"], level=LEVELS[1]).status_code == 200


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


@pytest.mark.parametrize("level", LEVELS, ids=lambda level: level["id"])
def test_server_accepts_exactly_one_solution_per_level(level):
    fixed = level["fixed"]
    movable = [name for name in level["characters"] if name not in fixed]
    available = [seat for seat in level["tiles"] if seat not in fixed.values()]
    answers = [{**fixed, **dict(zip(movable, seats))} for seats in permutations(available, len(movable))]
    assert sum(solved(level, board) for board in answers) == 1
