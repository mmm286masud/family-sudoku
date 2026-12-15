import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { characters, levels } from "../research-site/kazudoku/levels.mjs";
import { validateLevel } from "../research-site/kazudoku/validate-level.mjs";

const [tutorial, , reunion] = levels;

test("all five levels have stable, distinct IDs and valid structure", () => {
    assert.deepEqual(levels.map(level => level.id), [
        "first-family-gathering", "around-the-corner", "family-reunion", "window-seats", "sunday-supper",
    ]);
    for (const level of levels) {
        assert.equal(validateLevel(level), level);
    }
    assert.equal(tutorial.tiles.length, 4);
    assert.equal(reunion.tiles.length - reunion.characters.length, 5);
});

test("all portrait filenames map to existing assets", () => {
    for (const { portrait } of Object.values(characters)) {
        assert.ok(existsSync(new URL("../static/sprites/portraits/" + portrait, import.meta.url)), portrait);
    }
});

const cases = [
    ["unsupported version", level => { level.schemaVersion = 2; }, /version/],
    ["invalid ID", level => { level.id = "First Level"; }, /ID/],
    ["empty title", level => { level.title = " "; }, /title/],
    ["non-integer dimensions", level => { level.rows = 1.5; }, /dimensions/],
    ["out-of-bounds tile", level => { level.tiles.push([2, 0]); }, /outside/],
    ["malformed tile", level => { level.tiles.push([1]); }, /row and column/],
    ["duplicate tile", level => { level.tiles.push([0, 1]); }, /Duplicate playable tile/],
    ["diagonal-only connection", level => { level.tiles = [[0, 0], [1, 1]]; }, /shared edges/],
    ["unknown character", level => { level.characters[0] = "constructor"; }, /Unknown character/],
    ["duplicate character", level => { level.characters.push("dad"); }, /Duplicate character/],
    ["too few seats", level => { level.characters.push("grandpa"); }, /too few seats/],
    ["fixed character outside roster", level => { level.fixed.grandpa = [0, 1]; }, /missing from the roster/],
    ["locked seat on a hole", level => { level.fixed.dad = [1, 0]; }, /playable tile/],
    ["string coordinates in fixed placement", level => { level.fixed.dad = ["0", 0]; }, /playable tile/],
    ["duplicate locked seat", level => { level.fixed.grandma = [0, 0]; }, /share a seat/],
    ["unsupported clue type", level => { level.clues[0].type = "same_room"; }, /Unsupported clue/],
    ["clue character outside roster", level => { level.clues[0].b = "grandpa"; }, /outside the roster/],
    ["self-referential clue", level => { level.clues[0].b = "mom"; }, /distinct characters/],
];

for (const [label, mutate, message] of cases) {
    test("rejects " + label, () => {
        const level = structuredClone(tutorial);
        mutate(level);
        assert.throws(() => validateLevel(level), { name: "TypeError", message });
    });
}
