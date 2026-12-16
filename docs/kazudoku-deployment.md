# Kazudoku deployment readiness

## Release target

Use the existing public GitHub Pages site for the browser-only edition. It serves [Kazudoku](https://mmm286masud.github.io/family-sudoku/kazudoku/) and [Family Sudoku](https://mmm286masud.github.io/family-sudoku/play/) at separate URLs. Kazudoku guest progress stays in browser storage. Local Flask accounts remain available for development. This Pages release has no server process, database, session secret, or account sign-in. It uses the existing GitHub Pages allocation and provisions no new service. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

Public staging uses the same repository subpath as production. The current local staging URL is [Kazudoku](http://127.0.0.1:8013/family-sudoku/kazudoku/). Local staging simulates the current public cache setting. The GitHub Pages URLs returned HTTP 200 and advertised `max-age=600` when checked on December 16, 2026. They still serve the previous release.

## Verify and publish

1. Use a clean build directory. For a local staging build, run `python scripts/build_pages.py build/stage/family-sudoku` and `python scripts/check_pages.py build/stage/family-sudoku`. Serve `build/stage` as the document root so the repository prefix is exercised.
2. Set `KAZUDOKU_PAGES_ROOT` to that document root for `npm run test:browser`. Run `python scripts/smoke_pages.py http://127.0.0.1:8121/family-sudoku/ build/stage/family-sudoku/release.json` while a local server is serving that root on port 8121.
3. On GitHub, use **Publish Research Website** on `main` with **Publish** unchecked to verify a candidate and produce the tested artifact. Record the commit, run ID, and release manifest. The Pages workflow requires an explicit dispatch, and the normal test workflow still runs on pushes to `main`.
4. After approval, run that workflow with **Publish** checked at the approved `main` commit. Enter its full SHA in **Approved revision**. The workflow stops if that SHA differs from the dispatched revision. The workflow gates the upload on the test suite and uses exactly the artifact that passed the tests. The `github-pages` environment remains the deployment destination. [GitHub workflow dispatch documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
5. Check the post-deploy verification job and open both public game URLs. The verifier loads `release.json`, compares it to the tested copy, and checks that the game routes and representative assets return the expected bytes. CI stamps the exact Git revision. A local build without a committed revision has a null revision. Kazudoku's static HTML references a content-versioned copy of its scripts, styles, catalog and game art. Legacy asset paths remain available for the previous game page during rollout.

## Recovery and support

Keep the last known-good Pages run ID, commit, and a copy of the tested artifact and manifest before publishing. The new workflow retains the tested artifact for 30 days, subject to repository retention policy. Retain an offline copy if the release needs a longer recovery window. The previous release baseline checked for this rehearsal is [commit 4823749](https://github.com/mmm286masud/family-sudoku/commit/4823749886fcb4146863d6264b488763380cfcaf), published by [the existing Pages run](https://github.com/mmm286masud/family-sudoku/actions/runs/49677395018). The local rollback rehearsal rebuilt that exact source into a backup and served the restored copy at the same staging origin.

If a release breaks either game, record the failing URL and run ID. With release-owner approval, rerun the last successful Pages deployment while GitHub permits the rerun and its tested artifact is available. For the initial legacy release, use its original successful Pages workflow run. Confirm both game URLs and the expected release again. If the previous run or artifact has expired, prepare and verify a recovery change on `main` and explicitly deploy it. The browser retains its same-origin guest save across a Pages rollback. Hosting-side rollback cannot restore browser data that a player clears.

After a deployment, use the smoke command above with the public site URL and the retained manifest. A failed probe is reported in GitHub Actions. Use [repository Issues](https://github.com/mmm286masud/family-sudoku/issues) for reports and include the browser, game URL, and level. Reports should omit passwords, account data, and browser storage exports.

## Release approval

- Confirm the hosted quality run on the exact release commit and obtain approval for the guest Pages release.
- Confirm redistribution rights for the reused Family Sudoku portraits and repository code. The checkout has no repository-wide license file. The new furniture and blocker sprites are original project artwork, and the supplied mockup is outside the published files. The owner's distribution and licensing decision remains open.
- Record the known-good recovery run and approved commit before dispatch. Run the public smoke check and manual route checks after deployment.

Operational setup for a future public account service is a separate release decision. The database, secrets, backups, and account lifecycle review for that service are outside this Pages release.
