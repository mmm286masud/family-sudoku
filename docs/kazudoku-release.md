# Kazudoku release review

Status: Approved for a local commit on `release/kazudoku`. Publishing requires separate approval.

![Family Reunion with the character tray, clues, and controls](kazudoku-preview.png)

## What was verified

| Check | Result |
| --- | --- |
| Python regressions and Kazudoku account tests | 49 passed using disposable databases. Includes the original Family Sudoku tests, the additive schema upgrade, server-side completion validation, CSRF, account isolation, and stale-save rejection. |
| JavaScript level and engine tests | 30 passed. Each of the five puzzles has exactly one solution. |
| Guest browser playthrough | Completed all five levels in Chromium. Checked the final win, replay, invalid and locked seats, drag-and-drop, keyboard placement, tap-to-place, Undo, Hint, Reset, and the original Family Sudoku demo route. |
| Layout | Checked Family Reunion at 320, 375, 768, 1024, and 1440 CSS pixels. Played through to Family Reunion by touch on an emulated iPhone SE. |
| Account browser playthrough | Created synthetic accounts, saved and resumed boards after reload and sign-out, verified private completion history, and confirmed that an older tab could not overwrite a newer save. Sign-out waits for a save in flight. |
| Build and repository hygiene | The Pages build succeeded. The release changes contain source, tests, documentation, and artwork. Account and test databases are outside the release files. |

## Puzzle and playtest notes

- **First Family Gathering** teaches edge adjacency with only two movable characters. Finding Mom’s one legal seat determines Son’s.
- **Around the Corner** introduces directional clues. Players can start from Dad and Grandpa, then chain the last clue from Son to Daughter.
- **Family Reunion** introduces optional empty seats. Seating Daughter first eliminates one of Mom’s three possible open neighbors. One of the remaining choices would put Son in Dad’s locked seat.
- **Window Seats** asks players to combine two neighboring constraints. Of the two seats that satisfy both for Mom, one puts Son in Grandma’s locked seat.
- **Sunday Supper** starts with two direct placements. The negative adjacency clue distinguishes the two seats next to Daughter that remain available to Son.

The owner previously confirmed that the introductory tutorial worked in their browser. The full release pass combined a clue-by-clue deduction review with scripted browser playthroughs. Difficulty labels remain provisional. Additional uncoached player testing, physical-device testing, and Firefox and Safari checks remain open.

## Assets and deployment review

- Kazudoku reuses the six family portraits under `static/sprites/portraits/`. The plant, leaves, and sleeping cat under `research-site/kazudoku/art/` were drawn for Kazudoku. The concept image served as a layout and palette reference and is absent from the build.
- The checkout has no repository-wide license file. Confirm the intended distribution terms for the code and portrait artwork before publishing a standalone release.
- The Pages build is guest-only. Account saves and completion history require the Flask edition and a persistent SQLite file. On the production Flask host, use a stable secret key and HTTPS with the existing production cookie setting.
- Before upgrading a live Flask instance, back up its SQLite database and rehearse the additive table initialization against the backup. Verify that both games and the existing Family Sudoku history open after the upgrade.
- Before authorizing a remote action, review the local release branch, the Pages build, and both test suites. Confirm the guest and account URLs separately.
