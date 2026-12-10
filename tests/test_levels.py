from database import get_db
from game import LEVELS, validate_solution


def find_solutions(puzzle, limit=2):
    board = [row[:] for row in puzzle]
    solutions = []
    digits = set(range(1, 10))

    def search():
        best = None
        for row in range(9):
            for col in range(9):
                if board[row][col]:
                    continue
                top, left = row // 3 * 3, col // 3 * 3
                used = set(board[row]) | {line[col] for line in board}
                used |= {board[r][c] for r in range(top, top + 3)
                         for c in range(left, left + 3)}
                options = digits - used
                if not options:
                    return
                if best is None or len(options) < len(best[2]):
                    best = row, col, options
        if best is None:
            solutions.append([row[:] for row in board])
            return
        row, col, options = best
        for value in options:
            board[row][col] = value
            search()
            if len(solutions) == limit:
                break
        board[row][col] = 0

    search()
    return solutions


def test_level_progression(client, register, login):
    register(client)
    login(client)
    assert client.get("/play?level=2").location == "/play?level=1"
    assert client.get("/play?level=banana").status_code == 404

    last_attempt = None
    for number, level in enumerate(LEVELS, 1):
        page = client.get("/play")
        assert f"Level {number} of {len(LEVELS)}".encode() in page.data
        assert (b'id="next-level"' in page.data) == (number < len(LEVELS))
        if number < len(LEVELS):
            assert f'href="/play?level={number + 1}" hidden'.encode() in page.data
        with client.session_transaction() as session:
            attempt = session["game_request_id"]
        solutions = find_solutions(level.puzzle)
        assert len(solutions) == 1
        board, = solutions
        assert validate_solution(board, level.puzzle)

        if last_attempt:
            assert client.post("/check-solution", json={
                "board": board, "attempt_id": last_attempt
            }).status_code == 409
        result = client.post("/check-solution", json={
            "board": board, "attempt_id": attempt
        })
        assert result.status_code == 200
        assert result.json["success"]
        last_attempt = attempt

    connection = get_db()
    try:
        rows = connection.execute(
            "SELECT puzzle_id, difficulty FROM game_results ORDER BY id"
        ).fetchall()
    finally:
        connection.close()
    assert [tuple(row) for row in rows] == [
        (level.puzzle_id, level.difficulty) for level in LEVELS
    ]
    dashboard = client.get("/dashboard").data
    assert b"(Locked)" not in dashboard
    assert dashboard.count(b"(Completed)") == len(LEVELS)
    assert client.get("/play?level=1").status_code == 200
