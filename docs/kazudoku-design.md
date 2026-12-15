# Kazudoku design

Kazudoku is a family logic puzzle. Read the clues and seat each family member once on a board with an irregular shape. Locked portraits are part of the puzzle. The objective is to find an arrangement that satisfies every clue.

## First playable milestone

Build a guest tutorial beside Family Sudoku on GitHub Pages. Use a separate route under the same site, proposed as `/kazudoku/` (relative to the repository’s Pages root). Place the standalone files under `research-site/kazudoku/` when the browser interface is authorized. The existing Pages build copies the research-site directory into its output.

Keep Family Sudoku’s published routes, Flask game, accounts, browser storage, and SQLite history in place. Develop and review Kazudoku locally on a separate branch once implementation begins. The tutorial runs in memory. Reloading starts a new attempt. It needs no sign-in, database migration, or deployment change.

## Rules and controls

- Each required character must occupy exactly one playable seat. Seats hold at most one character. Some levels can have more seats than characters.
- Holes are absent from the board. Locked starting characters occupy playable seats and stay there throughout the attempt.
- Adjacent seats share a horizontal or vertical edge. Diagonals do not count. “Not adjacent” means the two seats share no edge.
- “Immediately left,” “right,” “above,” and “below” mean one coordinate step in the named direction. For example, “Son immediately right of Mom” means the same row and Son’s column equals Mom’s column plus one.
- Select a portrait from the tray or a movable portrait already on the board, then select an empty seat. A selected movable portrait can return to the tray. Use focusable controls that work with touch, mouse, and keyboard.
- A clue is unresolved if either character is unplaced, satisfied if both are placed and the relationship holds, and in conflict otherwise. Show all clues from the start and reveal their statuses on **Check Solution**. Let players try any structurally legal placement.
- **Check Solution** succeeds when all required characters are placed once, locked placements are intact, and all clues hold. **Reset** returns to the starting arrangement.
- Reserve undo, hints, drag-and-drop, and progression for later milestones. The tutorial has no timer, score, accounts, or persistence.

## Sample puzzles

Coordinates start at zero. A dot represents a hole. Letters identify playable seats.

### First Family Gathering

```text
A B C
· D ·
```

Dad is locked at A and Grandma at C. Place Mom and Son.

1. Mom sits next to Dad.
2. Son sits next to Mom.

Dad’s only neighboring seat is B, so Mom goes there. D is the remaining seat and shares an edge with B. The solution is A Dad, B Mom, C Grandma, D Son.

### Family Reunion

```text
· A B C ·
D E F G H
· I J K ·
```

Grandpa is locked at A, Grandma at C, and Dad at E. Place Mom, Son, and Daughter.

1. Mom sits next to Dad.
2. Son sits immediately right of Mom.
3. Son sits next to Grandma.
4. Daughter sits immediately below Dad.
5. Son and Daughter cannot sit next to each other.

Daughter goes at I. Mom’s open neighbors of Dad are then D and F. If Mom sits at D, Son would need Dad’s occupied seat E. Thus Mom sits at F and Son at G. G shares an edge with Grandma’s seat and no edge with I. B, D, H, J, and K stay empty. This is a design fixture for later progression. The first playable release opens First Family Gathering.

## Implementation plan

- Represent each authored level as versioned data with a stable ID, rectangular bounds, active tile coordinates, character IDs, fixed placements, and structured clues. Keep display labels and portrait paths separate from identity. A provisional art mapping uses Older Brother for Son and Older Sister for Daughter, subject to review.
- Separate level data, pure puzzle logic, and DOM rendering. Generate clue text from structured rules where practical. Use one engine for player actions, clue evaluation, and win checks.
- Validate level structure first, including connected seats, non-overlapping fixed placements, and known character references. Then use a bounded deterministic solver to detect zero, one, or multiple solutions. Stop at two and report the result as unknown if the search bound is reached.
- Use the supplied reference image for the later visual milestone. Prioritize a readable irregular board, locked portraits, a tray, and a clue panel. Build accessible HTML controls and reuse suitable portrait assets. Fixed objects and the timer in the mockup are outside the tutorial scope.

## Review before implementation

The owner approved the rules, check-only clue feedback, and the separate browser-only tutorial. The two sample boards are implemented as level data. The portrait mapping remains provisional.
