# Kazudoku progress

| Step | Status | Evidence |
| --- | --- | --- |
| 0 · Audit Family Sudoku | Owner approved | Audited `main` at `87dbb4c`. Python validator smoke checks and JavaScript syntax checks passed. Pytest was unavailable in the baseline environment. |
| 1 · Agree on rules and scope | Owner approved | Documented the browser-only tutorial, coexistence strategy, rules, controls, and two fixtures. An independent exhaustive check found exactly one solution per fixture, matching the documented boards. |
| 2 · Define levels and structural validation | Owner approved | Added two version 1 fixtures, a roster with existing portrait filenames, and a pure structural validator. All 20 checks passed with Node.js. |
| 3 · Build the engine and uniqueness checker | Owner approved | All 27 Node.js tests passed. The solver found exactly one solution per fixture and matched both expected arrangements. It distinguishes ambiguity, impossibility, and search exhaustion. |
| 4 · Playable browser tutorial | Owner approved | Local Pages build passed. Chromium verified placement, moving, returning pieces, checking, reset, keyboard input, and emulated iPhone SE touch. The original demo loaded from its existing route. |
| 5 · Varied levels and progression | Owner approved | Added three authored puzzles for five total. All 30 Node.js tests passed. The solver matched all five expected solutions. Chromium verified full progression, replay, reset, reload, and final completion, plus touch progression on an emulated iPhone SE. |
| 6 · Cozy pixel-art interface | Owner approved | Added wooden framing, parchment panels, original pixel decorations, and responsive board, tray, clues, and control layouts. All 30 Node.js tests passed. Chromium verified the desktop playthrough and narrow touch layout. |
| 7 · Interaction and accessibility | Owner approved | Added native desktop drag-and-drop, keyboard navigation, Undo, and solver-assisted Hint. Verified a drag from tray to board, a move on the board, a drag back to the tray, reversible actions, a hint with and without a compatible solution, keyboard selection, and mobile tap-to-place in Chromium. All 30 engine and level tests passed. |
| 8 · Accounts, saved progress, and completion history | Owner approved | Added separate versioned Kazudoku saves and completion history with existing Flask sign-in. All 49 Python tests and 30 JavaScript tests passed. Chromium verified account creation, autosave, resume, verified history, account isolation, and stale-tab protection using a disposable database. |
| 9 · Playtest and release preparation | Owner approved for local commit | Final pass completed all five levels, checked guest and account flows, added visual hints, and verified 49 Python tests and 30 JavaScript tests. See [release review](kazudoku-release.md). |

## Owner decisions

- Keep Family Sudoku as it is.
- Start Kazudoku alongside it as a separate browser-only tutorial.
- Show clue statuses after Check Solution.

## Open for review

- Use the existing Older Brother and Older Sister portraits provisionally for Son and Daughter.
- Confirm the sample boards and clue wording.

The owner approved recording the release candidate on the local `release/kazudoku` branch. Undo history clears when changing levels or confirming Reset. Hint gives one compatible seat at a time and leaves the board untouched. Guest unlocks and boards last until the page is reloaded. Reset clears the current board and preserves earned unlocks. To repeat the engine checks, run `node --test tests/kazudoku-levels.test.mjs tests/kazudoku-engine.test.mjs` from the repository root.

To try the tutorial locally, run the existing Pages build with `python scripts/build_pages.py pages` and serve its output with `python -m http.server 8000 --bind 127.0.0.1 --directory pages`. Open `http://127.0.0.1:8000/kazudoku/`. The tutorial uses in-memory state and the existing Pages portrait assets.

## Account edition

Open `/kazudoku/` on the Flask server to play as a guest or sign in with a Family Sudoku account on that same server. Signed-in moves and resets save automatically. Check Solution records the first verified completion of each level version. Sign back in to resume a saved board and open Completion history to see your records. Guest boards are temporary and stay separate when you sign in. The GitHub Pages build remains guest-only.

The schema creates `kazudoku_saves` and `kazudoku_completions` alongside the existing tables. Level definitions are shared through `levels.json`. SQLite transactions serialize updates, and revision checks prevent older tabs from overwriting newer progress. The local preview and browser tests use separate databases. No production migration has been run.
