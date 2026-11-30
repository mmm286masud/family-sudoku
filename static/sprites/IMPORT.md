# Family Sudoku idle sprites

Each character has a 512 × 384 RGBA main PNG with twelve 128 × 128 tiles and a 512 × 256 alternate PNG with eight tiles. The GIFs in `previews` show the authored timing. Use the PNGs as game textures.

## Slice and place the frames

- Use a 4-column × 3-row grid with zero margin and spacing.
- Tile IDs are zero-based and run left to right, top to bottom. Tile `i` starts at `((i % 4) × 128, floor(i / 4) × 128)`.
- Use a pivot of `(64, 120)` measured from the top left of the tile. Draw each tile with its pivot at the character’s world position. Keep the original tile bounds when importing, or preserve the pivot offset if your atlas packer trims transparency.
- Use nearest-neighbor filtering and integer scale for a crisp pixel-art presentation.

## Play the animation

In `animation-timing.json`, each pair is `[tileId, holdMilliseconds]`. Advance by elapsed time and carry any leftover time into the next tile.

- For a quick drop-in idle, loop `preview_timeline` as written.
- For an interactive idle, loop `breathing`. When a blink or gesture is due, play its clip at the next neutral pose, then return to breathing. Stagger these events when several characters are visible together.
- For more variety, alternate between `gesture` and `alternate.sequence`, leaving several breathing cycles between gestures. The alternate uses its own PNG in `alternates`, with a 4-column × 2-row grid and the same 128 × 128 tile size and pivot. Use the `alternate.sheet` texture for the whole `alternate.sequence` and switch back to the main texture when the sequence ends. Alternate tile 0 is pixel-identical to main tile 0.

All eighteen sheets were rendered in a Canvas 2D runtime at 1× and 2× scale. Validation covered tile bounds, transparency, the contact row, clip timing, and neutral-frame transitions between atlases.
