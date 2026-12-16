# Family Sudoku

[Play Kazudoku](https://mmm286masud.github.io/family-sudoku/kazudoku/)

[Play Family Sudoku in your browser](https://mmm286masud.github.io/family-sudoku/play/). The browser edition uses two temporary demo profiles. Each profile has a dashboard, editable display name, saved board, and game records with difficulty, completion time, result, and UTC date. These demo profiles run on the current browser without passwords. The Flask edition supports accounts and server-side history.

## Kazudoku

Kazudoku is a separate, 30-level family logic puzzle in this repository. Place each family member once on an irregular board and satisfy the seating clues. Seats that share a horizontal or vertical edge are neighbors. Locked characters stay in place. Furniture and pillars block tiles, and furniture can also appear in clues.

- Drag a portrait or select it and choose a seat. On touch, tap the portrait and then the seat. Keyboard play uses Tab between controls, arrow keys inside the board and tray, Enter or Space to act, and Escape to clear a selection.
- Select **Check Solution** to reveal clue feedback and unlock the next level after a correct arrangement. **Undo** reverses a move, and **Hint** first points to a clue, then explains an elimination when available, then highlights a compatible seat.
- The public Pages edition saves guest progress in the current browser. Local Flask development also supports account saves and separately recorded, server-verified Kazudoku completions.

### Run and test Kazudoku

Follow [Run the game locally](#run-the-game-locally) for the Flask setup, then open [the local Kazudoku page](http://127.0.0.1:5000/kazudoku/). For a static guest preview, use a new or empty output directory and run the following from the repository root and open [the guest tutorial](http://127.0.0.1:8000/kazudoku/).

```powershell
python scripts/build_pages.py pages
python -m http.server 8000 --bind 127.0.0.1 --directory pages
```

Run the test suites from the repository root with Python 3.12 and Node.js 22 after installing the Python requirements.

```powershell
python -m pytest -q
node --test tests/kazudoku-levels.test.mjs tests/kazudoku-engine.test.mjs
node scripts/validate_kazudoku.mjs
npm ci
npx playwright install chromium firefox webkit
npm run test:browser
```

The browser suite starts a built Pages site under `/family-sudoku/` and a Flask server with a disposable SQLite database. Linux CI installs Playwright system dependencies with `npx playwright install --with-deps chromium firefox webkit`. GitHub Pages publishes the same artifact that passed the browser checks.

The browser engine, level definitions, and interface live in `research-site/kazudoku/`. Flask reads the same versioned level data and checks account completions on the server. SQLite stores Kazudoku boards and completions in their own tables alongside the existing Family Sudoku records.

[Deployment and rollback](docs/kazudoku-deployment.md) · [Production progress](docs/kazudoku-production-progress.md)

## Project Overview
Family Sudoku is a web-based Sudoku puzzle game that replaces traditional numbers with nine different family characters. The goal is to make Sudoku more visually engaging and enjoyable for players of all ages.

## Alternative Project Idea
Memory Time Capsule is a non-game application where users can save personal memories, photos, messages, and goals in digital time capsules.

I chose Family Sudoku because it combines classic puzzle-solving with a unique visual design and has a manageable scope.

## Target Audience
People of all ages who enjoy Sudoku and casual puzzle games.

## Implemented Features
- User registration and login
- 9x9 Sudoku puzzles with family characters
- Four levels with saved completions and automatic selection of the next unfinished level
- Private dashboard with completed puzzles and best times
- Account settings to update user information

## Technology Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Python Flask
- Database: SQLite
- Testing: pytest
- Version Control: GitHub
- Research Website: GitHub Pages

## Creative Experiment
Compare drag-and-drop character placement with click-to-select placement to determine which method is easier for players.

## Project Documentation

- [Project Plan](docs/plan.md)
- [Technical Architecture](docs/architecture.md)
- [Testing and Code Quality Plan](docs/testing.md)
- [Creative Experiment](docs/experiment.md)

## Research Website

[Family Sudoku AI and Programming Research](https://mmm286masud.github.io/family-sudoku/)

The research website documents technology comparisons,
original sources, AI assistance, design decisions,
and the planned creative experiment.

## Peer Review

[GitHub Issue #1 — Game Preview Feedback](https://github.com/mmm286masud/family-sudoku/issues/1)

A classmate suggested adding a visual preview of
Family Sudoku. The suggestion was implemented and
the reviewer confirmed that it improved the website.

**Issue status:** Resolved and closed.

### Playtest feedback on character readability

A classmate playtested Family Sudoku and reported that several portraits were hard to tell apart on a filled board. In response, the game now shows optional number badges, highlights every instance of a selected character, and uses sharper portraits with subtle visual accents for the most similar characters.

## Improve and Hand Off

**Review task.** Sign in, finish the tutorial, use **Check Solution** to save the result, then sign out. Sign back in and find the same completion under **My Game History**. In **Account Settings**, change the display name and verify it persists. Use a second test account to check that the first account’s result stays private.

**Feedback and improvement.** A classmate reported that several portraits were difficult to distinguish on a filled board. The game now shows optional 1–9 badges, fills matching cells with light blue, and uses sharper portraits. Clicking a side portrait highlights matches. Players place characters by dragging them onto the board or using number keys. The separate [preview feedback issue](https://github.com/mmm286masud/family-sudoku/issues/1) documents an earlier review of the research site.

**What I checked.** I checked portrait highlighting, number badges, keyboard entry, and drag-and-drop in Edge. The [save-and-return regression test](tests/test_security.py) signs in, saves a result, signs out, checks that another account cannot see it, and confirms the original account can find it after signing back in. [Account tests](tests/test_auth.py) check display-name and password updates. [Level tests](tests/test_levels.py) check unique solutions, level unlocking, and saved progress. All 31 tests passed locally with `python -m pytest -q`. The [GitHub Actions test workflow](https://github.com/mmm286masud/family-sudoku/actions/workflows/tests.yml) runs the suite on Python 3.12.

**Still to check.** A repeat of the complete task with the classmate after the fix has not been confirmed. On the repeat, ask them to find matching portraits without coaching and locate the saved result after signing back in. The [creative experiment plan](docs/experiment.md) describes a comparison of placement methods. No timed comparison results are claimed.

**Design pattern and AI assistance.** I used an MVC-style separation. Flask routes coordinate requests, Python and SQLite handle validation and saved data, and Jinja templates and JavaScript handle the interface. This keeps Sudoku rules out of the presentation code and lets pytest check them independently. Codex helped implement and debug the interface, progression, and tests. ImageGen helped create the title art. I checked the output by reviewing the artwork, exercising the browser controls, and running the tests.

### Run the game locally

Requires Python 3.12 and Git. The Flask game runs locally. GitHub Pages hosts the research site and the [browser demo](https://mmm286masud.github.io/family-sudoku/play/).

```powershell
git clone https://github.com/mmm286masud/family-sudoku.git
cd family-sudoku
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m flask --app app run
```

Open `http://127.0.0.1:5000`, click **Start**, and create a test account or sign in. From the project folder, run `.\.venv\Scripts\python.exe -m pytest -q` to repeat the automated checks.

**Project links**

- [Source repository](https://github.com/mmm286masud/family-sudoku)
- [Family Sudoku research site and app documentation](https://mmm286masud.github.io/family-sudoku/)
- [Separate AI engineering career research](https://mmm286masud.github.io/career-portfolio/)
