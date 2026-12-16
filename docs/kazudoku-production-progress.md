# Kazudoku furniture and blockers

## Scope and status

| Milestone | Status | Evidence |
| --- | --- | --- |
| 0 · Baseline audit | Verified | Published baseline `4823749`. Local release checkout had identical files. 49 Python tests, 30 JavaScript tests, and a clean Pages build passed. The local Kazudoku preview loaded. |
| 1 · Rules and reference board | Owner approved | The owner confirmed that Kazudoku gets the new features and Family Sudoku stays separate. Both proposed boards were independently enumerated and each has one solution. |
| 2 · Level data and structural validation | Owner approved | Added both version 2 fixtures, registered the nine character identities and obstacle kinds, and enforced seat-only placement in the shared JavaScript rules. 47 JavaScript tests and 49 Python tests passed. The Pages build includes both existing games. |
| 3 · Furniture-aware rules and Flask validation | Owner approved | Both boards have exactly one solution. JavaScript and Python agree on 14 shared board cases. 50 JavaScript tests and 56 Python tests passed. |
| 4 · Playable reference boards | Owner approved | Appended both boards after the original five. Passed 52 JavaScript tests and 58 Python tests. Chromium verified the 2–4–4–2 mask, nine seats, three obstacles, square tile sizes and shared coordinates at all five requested widths. |
| 5 · Onboarding and navigation | Owner approved | Added the home screen, tutorial skip, level selection, progress, resume, replay, and completion actions. Chromium passed the guest and account navigation flows. 52 JavaScript tests and 59 Python tests passed. |
| 6 · Thirty-level campaign | Owner approved | Added 23 puzzles with deduction notes and four chapter groups. 76 JavaScript tests and 83 Python tests passed. Guest Chromium completed all 30 levels, and the signed-in Flask integration test recorded all 30 completions. Removed the sleeping-cat artwork. |
| 7 · Explanatory hints and guest skip | Verified | Added a three-stage hint ladder and guest demo Skip Level. All 80 JavaScript tests and 83 Python tests passed. Chromium verified hint behavior, blocked tiles, guest skips through level 30, and touch input. |

## Rules for the new levels

- The reference board uses a 4×4 grid with the four corners missing. Its rows have 2, 4, 4, and 2 visible tiles. Nine tiles are seats and three are occupied by fixed furniture or a structural blocker.
- Fixed furniture occupies a tile and can be used in clues. Players cannot place a character on it. A pillar also occupies a tile permanently, but has no clue relationship. A missing corner has no tile. A locked character occupies an actual seat and stays there.
- Neighbors share a horizontal or vertical edge. Keep the existing immediate directional rules and reveal clue statuses when the player selects **Check Solution**.
- Use the nine existing portraits with distinct identities. Keep the older levels and save identifiers compatible, including the existing Son and Daughter IDs. The new boards get their own identifiers.
- Keep the small tutorial and guest play available. Introduce furniture and then the pillar before puzzles that combine more constraints. The proposed 30-level campaign is a separate content decision.

## Reference board

```text
                  Lamp            Empty seat
Bookshelf         Empty seat      Grandma        Older Sister
Family Dog        Little Brother  Empty seat     Baby
                  Grandpa         Potted plant
```

The six visible characters are locked. Dad goes next to the bookshelf, Mom next to the lamp, and Older Brother next to the potted plant. The shelf leaves Dad one available seat. Once Dad is seated, Mom has one available neighbor of the lamp. The plant leaves Older Brother one available seat.

The second board replaces the lamp with a neutral pillar. Only Grandma, Little Brother, and Grandpa start locked. Its clues add the other characters back through exact directions, adjacency, and the remaining furniture. Both boards use the same grid mask and finish with all nine seats occupied.

## Verification and next milestone

The fixtures live in `tests/fixtures/kazudoku-furniture-levels.json`. Tests tried every board coordinate with every movable character on both fixtures, including occupied seats, all furniture, the pillar, and missing corners. The original five levels retain their order and versions. The new boards are appended as levels 6 and 7. Both runtimes resolve furniture from the level, exclude obstacle coordinates from seats, and match the same golden cases. The Flask save tests reject furniture, pillar, missing corners, forged objects, and unearned unlocks.

Re-run the structural tests from the repository root with `node --test tests/kazudoku-levels.test.mjs tests/kazudoku-engine.test.mjs`.

The JavaScript solver visited 4 nodes for A Room for Everyone and 12 for Around the Pillar under its 50,000-node default budget. Python independently enumerated all 6 and 720 candidate arrangements. Level 6 begins at 6 of 9 seats filled and level 7 at 3 of 9. At 320, 375, 768, 1024, and 1440 CSS pixels every tile matched the shared square size and row and column positions within 1 CSS pixel. Chromium verified mouse, drag-and-drop, and keyboard exclusion, plus tap-to-place and blocked taps on an emulated iPhone SE. Both new boards can be completed in sequence. The artwork is a local draft for review before the later art milestone.

Local guest preview: [Kazudoku](http://127.0.0.1:8005/kazudoku/). Complete or replay the first five levels to reach the two new boards. Select a tray character and click or tap the shelf, lamp, plant, or pillar. The character stays in the tray and the game explains that the tile is blocked.

Step 5 is onboarding and navigation. Nine steps remain after Step 4.


## Onboarding and navigation

The home screen starts the tutorial or resumes the active puzzle. Skip tutorial starts Around the Corner as an alternate entry and creates no tutorial completion. The Flask API applies that same unlock policy. The later puzzles still require their predecessor. Guests resume within the open page. Signed-in players can resume a saved board from the home screen after a reload.

The level picker works from home and during play. There are separate onboarding explanations for seating, fixed furniture, and the neutral pillar. Completing a puzzle offers Next Level, Replay Level, or Return Home. The last level offers replay and return. Both public landing pages link to Kazudoku while retaining Family Sudoku's own entry.

Local guest preview: [Kazudoku](http://127.0.0.1:8006/kazudoku/). Try How to play, Skip tutorial, and Choose a level. Make a move, return home, and use Continue to resume the board.

Step 6 is content and difficulty progression. Eight steps remain after Step 5.


## Thirty-level campaign

Levels 1–7 keep their order and puzzle semantics. The new levels add eight easy, ten medium, and five hard puzzles. Later boards increase the number of movable characters and the number of interacting clues. The authored catalog contains fixed boards. Candidate boards were screened for a deduction-only solution and their accepted traces are documented in [campaign deduction notes](kazudoku-campaign.md).

Run `node scripts/validate_kazudoku.mjs` to confirm all 30 puzzles are unique. The largest search visited 1,830 nodes of the 50,000-node limit. Python independently enumerated each puzzle and checked the full sequence using the save and completion API. Difficulty remains provisional pending uncoached playtesting.

[Local guest campaign](http://127.0.0.1:8007/kazudoku/). Open **Choose a level** to view the four chapters. The first two levels are available initially and later puzzles unlock in order.

Step 7 covers explanatory hints and feedback. Seven steps remain after Step 6.


## Explanatory hints and guest skip

Hint first points to a clue, then explains a candidate elimination when the engine can prove one. Its third step highlights a compatible empty seat. It leaves the board unchanged. Contradictory placements receive feedback, and exhausted searches do not rule out a candidate. Moving pieces, checking the board, and changing levels clear the hint.

Skip Level is for the guest demo. It opens the next board for that browser session and leaves completion counts unchanged. A skipped board stays open for later play. Signed-in verified progression continues using the existing unlock rules.

[Local preview](http://127.0.0.1:8008/kazudoku/). Play the tutorial and press Hint three times to see the sequence. Use Skip Level to jump to the next board.

Step 8 covers the visual and audio production pass. Six steps remain after Step 7.

## Visual and audio polish

The bookshelf, floor lamp, potted plant, and pillar use original 56 × 56 pixel sprites. Furniture sits on parchment tiles and the pillar has a separate slate treatment. The character tray precedes the level list on desktop, tablet, and mobile.

Sound effects are off by default and can be toggled during play. Web Audio synthesizes short cues for seating, returning, and solving. The completion animation respects reduced-motion preferences.

The static Pages build, 80 JavaScript tests, and 83 Python tests passed. Chromium checked both furniture boards at five widths, verified muted and enabled audio, checked blocked placement, and loaded Family Sudoku separately.

[Local Step 8 preview](http://127.0.0.1:8009/kazudoku/). Five steps remain after Step 8.

## Persistence and account progress

Guest play stores draft boards, solved boards, the resume level, and demo skips in the current browser. Clearing guest progress requires confirmation and affects Kazudoku guest data only. Unknown guest save formats are preserved until the player clears them. Boards are validated against their level revision before restoration. A guest board can be copied to an eligible unsaved account level after confirmation. Account completion still requires a server-verified Check Solution.

Signed-in play uses the existing Kazudoku tables and preserves the first verified completion. A browser recovery copy is scoped to the account and kept until the server acknowledges the write. Retry reconciles a lost acknowledgment with the server and requires confirmation before replacing a different newer board. The dashboard displays current-version chapter progress separately. Older verified completions remain in Kazudoku history. No new clock, scoring metric, or attempt history is collected.

The SQLite schema and Family Sudoku save model are unchanged. This step introduces no database migration. Reverting the application restores the former account UI and leaves server saves intact. Guest saves and queued recovery copies remain in their browser until the new UI is available again or site data is cleared.

The Pages build, 80 JavaScript tests, and 85 Python tests passed. Chromium checked guest persistence and clearing, malformed and older guest saves, five layout widths, two real Flask accounts with a disposable SQLite database, save recovery after reload, a server error, a timed-out request, a lost response, an expired session, stale writes, and verified history. Browser recovery and guest data policy remain subject to owner review before public release.

[Local Step 9 preview](http://127.0.0.1:8010/kazudoku/). Clues and the Character tray sit above Levels. Four numbered steps remain after Step 9.

## Security, accessibility, reliability, and performance

- The Kazudoku static and Flask pages restrict browser resources to the game origin. Flask also blocks framing of the game document, sends MIME-sniffing protection, and keeps account responses out of caches. Save request limits now take effect before CSRF parsing. Cross-origin writes are rejected. A SQLite storage failure returns a retryable response and the browser retains its recovery copy.
- The production configuration serves Kazudoku in guest mode. Local Flask account mode remains available for development and recovery tests. This change does not alter Family Sudoku routes or saves. Public Kazudoku accounts remain outside the release scope until audience and privacy decisions, account recovery and deletion, rate limiting, production secrets and storage, and lifecycle testing are completed. Hosting-specific headers and HTTPS verification belong to deployment checks.
- Keyboard focus enters at the tray, then moves through the playable controls. Locked portraits and obstacles have accessible names and coordinates. The game keeps visible text for lock and blocker status, supports touch placement without dragging, and respects reduced motion. The game provides a reload control if the catalog cannot load or fails validation.
- In Chromium with iPhone SE emulation, axe reported zero violations on the guest home, the pillar board, and the final board under the tested WCAG rules. Keyboard and touch play, 200% text resizing, minimum target sizes, and loading recovery passed. This run did not certify WCAG 2.2 conformance or use physical devices or a screen reader.
- The first tutorial transferred roughly 133 KiB by gzip estimate, counting PNGs as shipped. The final puzzle's hint handler took 11.9 ms at p95 across 24 samples with Chromium CPU throttled 4×. No observed long tasks overlapped those measured hint handlers. These are local emulation results and measure synchronous handler time, not paint latency.
- 80 JavaScript tests, 88 Python tests, and the 30-puzzle uniqueness check passed. pip-audit found no known advisories for the pinned Python requirements at the time of the check.

References for request limits and browser headers and for the accessibility checks are [Flask web security](https://flask.palletsprojects.com/en/stable/web-security/) and [WCAG 2.2](https://www.w3.org/TR/wcag/).

[Local Step 10 preview](http://127.0.0.1:8011/kazudoku/). Three numbered steps remain after Step 10.

## Browser quality gates and playtest

Run the browser suite with `npm ci`, `npx playwright install chromium firefox webkit`, and `npm run test:browser`. The fixture serves a fresh Pages build below `/family-sudoku/` by default. It also runs the actual Flask app with CSRF enabled and a disposable local SQLite database. CI points the fixture at the build intended for publication. The Pages deployment job requires the quality workflow to pass and consumes its tested artifact. Browser failures retain a trace and screenshots.

The local Windows matrix passed in Playwright Chromium, Firefox and WebKit, including Android Chrome and iPhone Safari emulation. It covered keyboard play, hint stages, undo, guest reload, the furniture and pillar boards at widths from 320 to 1440 pixels, malformed catalog recovery, and separate Family Sudoku routing. The Chromium guest completed all 30 boards through the browser UI using solver-derived test moves, and all 30 completion records survived a reload. The Flask browser check used two accounts and verified save recovery, stale-tab rejection, isolation and verified history. The complete run recorded 13 passes and two deliberate skips of duplicate full-campaign traversals.

A separate hands-on browser playtest used the visible clues to solve A Room for Everyone and Around the Pillar. A deliberately incorrect seating choice on the furniture board showed a clue conflict after Check Solution, and Undo restored the seat. Both boards verified as solved and offered Next Level. This is one developer playtest. External uncoached players, physical devices, manual screen-reader testing, and a hosted GitHub Actions run remain unverified. No release was deployed.

The Pages manifest check verified 53 files. The 88 Python tests, 80 JavaScript tests, 30 uniqueness checks, dependency audits, and local actionlint validation also passed.

[Local Step 11 preview](http://127.0.0.1:8012/kazudoku/). Two numbered steps remain after Step 11.

## Deployment readiness and rollback

The guest-only Pages candidate now has a build manifest with SHA-256 file hashes and a commit revision for CI builds. The public workflow requires a manual dispatch. Publishing requires the full approved main commit SHA and a passing build, and the deployed site is checked against the tested manifest. Kazudoku's Pages assets are content-versioned to reduce cache mixing across releases. Family Sudoku stays at its existing route and retains its own saves.

The existing public Kazudoku and Family Sudoku routes returned HTTP 200. Local staging passed the built artifact check (75 files), 13 browser cases, 88 Python tests, 80 JavaScript tests, and the 30-puzzle uniqueness check. actionlint passed. A backup rebuilt from the previous public commit was restored at the same staging origin. Both routes worked after rollback and the guest draft was still present when the candidate was restored. The release probe also rejected the previous manifest while the candidate was active.

The [runbook](kazudoku-deployment.md) records the release mode, backup, rollback, support, and approval checks. Hosted CI on a release commit, publishing approval, and distribution-rights review remain open. No changes were pushed or deployed.

[Local Step 12 staging](http://127.0.0.1:8013/family-sudoku/kazudoku/). One numbered step remains.

## Final audit and release decision

**Decision:** The guest-only release candidate passed local verification. Public release remains pending approval, redistribution-rights confirmation, and hosted CI on the exact commit. The working tree contains the candidate, while the GitHub Pages deployment still serves the prior commit. Local Flask accounts are outside this release decision.

| Finding | Audit result |
| --- | --- |
| A different puzzle revision could be replaced by an empty current draft when the player opened the board. | Fixed. Guest saves now match the ID and revision, and retain other revisions for rollback. Tested in Chromium, Firefox, and WebKit. |
| A browser with storage disabled received the same recovery instruction as a browser with a malformed save. | Fixed. Guest play works in memory and clearly identifies temporary progress. Older or malformed envelopes remain untouched until the player clears them. |
| An incomplete board could show a conflicting clue while the main feedback only asked the player to seat everyone. | Fixed. Check Solution now calls out an existing conflict before the board is full. The browser regression deliberately seats Dad in the wrong spot and then undoes the move. |
| Reusing a Pages destination could keep assets from an earlier build. | Fixed. The builder rejects a nonempty destination. A fresh build passed the public manifest check, and the previous manifest was rejected while the final candidate was active. |

The fresh candidate passed 88 Python tests, 80 JavaScript tests, the 30-puzzle uniqueness check, and direct JavaScript/Python agreement on solutions and per-clue statuses for every level. The browser matrix passed 19 cases and completed all 30 boards in Chromium from an empty start and covered guest and local Flask recovery, keyboard and touch, furniture and blocker geometry, and separate Family Sudoku routes. The same-origin rollback rehearsal returned both games to the prior baseline, then restored the candidate with its guest draft still intact. Dependency and workflow checks passed locally.

Independent player sessions, physical devices, and manual screen-reader testing remain unverified. The [deployment runbook](kazudoku-deployment.md) records the exact-release CI and publication gates. No release was pushed, tagged, or deployed.

[Final local Kazudoku preview](http://127.0.0.1:8014/family-sudoku/kazudoku/). Step 13 is the last numbered step.
