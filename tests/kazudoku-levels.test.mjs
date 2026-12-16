import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import fixtures from "./fixtures/kazudoku-furniture-levels.json" with { type: "json" };
import { createBoardTopology } from "../research-site/kazudoku/board-topology.mjs";
import { createPlacementRules } from "../research-site/kazudoku/placement.mjs";
import { characters, levels } from "../research-site/kazudoku/levels.mjs";
import { validateLevel } from "../research-site/kazudoku/validate-level.mjs";

const [tutorial, , reunion] = levels;

test("published levels have stable, distinct IDs and valid structure", () => {
    assert.equal(levels.length, 30);
    assert.equal(new Set(levels.map(level => level.id)).size, 30);
    assert.deepEqual(levels.slice(0, 7).map(level => level.id), [
        "first-family-gathering", "around-the-corner", "family-reunion", "window-seats", "sunday-supper",
        "a-room-for-everyone", "around-the-pillar",
    ]);
    for (const level of levels) {
        assert.equal(validateLevel(level), level);
    }
    assert.equal(tutorial.tiles.length, 4);
    assert.equal(reunion.tiles.length - reunion.characters.length, 5);
});

test("the expanded campaign follows the approved difficulty order and uses all nine identities", () => {
    assert.deepEqual(levels.slice(7).map(level => level.difficulty), [
        ...Array(8).fill("easy"), ...Array(10).fill("medium"), ...Array(5).fill("hard"),
    ]);
    assert.equal(new Set(levels.slice(7).flatMap(level => level.characters)).size, 9);
    for (const level of levels.slice(7)) {
        const topology = createBoardTopology(level);
        if (level.characters.length === 9) assert.equal(topology.seats.length, 9, level.id);
    }
});

test("all portrait filenames map to existing assets", () => {
    for (const { portrait } of Object.values(characters)) {
        assert.ok(existsSync(new URL("../static/sprites/portraits/" + portrait, import.meta.url)), portrait);
    }
});

const cases = [
    ["unsupported version", level => { level.schemaVersion = 99; }, /version/],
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

test("the published furniture boards match the tested fixtures and use existing artwork", () => {
    assert.deepEqual(levels.slice(5, 7), fixtures);
    for (const level of levels.slice(5)) {
        for (const item of [...level.objects, ...level.blockers]) {
            assert.ok(existsSync(new URL(`../research-site/kazudoku/art/${item.kind}.png`, import.meta.url)));
        }
    }
});

for (const level of fixtures) {
    test(level.title + " has a 2–4–4–2 mask with nine seats and three non-seats", () => {
        assert.equal(validateLevel(level), level);
        const topology = createBoardTopology(level);
        assert.deepEqual(Array.from({ length: level.rows }, (_, row) =>
            level.tiles.filter(tile => tile[0] === row).length), [2, 4, 4, 2]);
        assert.equal(topology.seats.length, 9);
        assert.equal(level.objects.length + level.blockers.length, 3);
        assert.equal(level.characters.length, 9);
    });

    test(level.title + " rejects non-seat moves and invalid saved placements for every movable character", () => {
        validateLevel(level);
        const topology = createBoardTopology(level);
        const rules = createPlacementRules(level);
        const base = rules.initialState();
        const occupied = new Set(Object.values(base).map(tile => tile.join(",")));
        for (const id of level.characters.filter(id => !Object.hasOwn(base, id))) {
            for (let row = 0; row < level.rows; row++) {
                for (let col = 0; col < level.cols; col++) {
                    const tile = [row, col];
                    const kind = topology.kindAt(tile);
                    const result = rules.place(base, id, tile);
                    if (kind === "seat" && !occupied.has(tile.join(","))) {
                        assert.equal(result.ok, true);
                        assert.deepEqual(result.state[id], tile);
                    } else {
                        const reason = kind === "void" ? "invalid-tile" :
                            kind === "seat" ? "occupied-tile" : "blocked-tile";
                        assert.deepEqual(result, { ok: false, reason });
                        assert.equal(rules.isValidState({ ...base, [id]: tile }), false);
                    }
                }
            }
        }
    });
}

const malformedVersion2 = [
    ["missing obstacle lists", level => { delete level.objects; }, /objects and blockers arrays/],
    ["unknown furniture kind", level => { level.objects[0].kind = "sofa"; }, /Unknown object/],
    ["object on an absent corner", level => { level.objects[0].at = [0, 0]; }, /visible tile/],
    ["overlapping object and pillar", level => {
        level.blockers.push({ id: "pillar", kind: "pillar", at: level.objects[0].at });
    }, /cannot overlap/],
    ["duplicate obstacle ID", level => { level.objects[1].id = level.objects[0].id; }, /duplicate object/],
    ["ambiguous furniture label", level => { level.objects[1].label = " Floor LAMP "; }, /labels must be distinct/],
    ["too few seats after obstacles", level => {
        level.blockers.push({ id: "pillar", kind: "pillar", at: [0, 2] });
    }, /too few seats/],
    ["locked character on furniture", level => {
        level.fixed.grandma = level.objects[0].at;
    }, /playable tile/],
    ["furniture clue points to a pillar", level => {
        level.blockers.push({ ...level.objects.shift(), kind: "pillar" });
    }, /unknown furniture/],
    ["object-to-object clue", level => {
        level.clues[0].a = { kind: "object", id: "lamp" };
    }, /must include a character/],
    ["unreferenced furniture", level => { level.clues.pop(); }, /must appear in a clue/],
    ["canonical and legacy identities collide", level => {
        level.characters.splice(level.characters.indexOf("dad"), 1, "son");
    }, /legacy alias/],
];

for (const [label, mutate, message] of malformedVersion2) {
    test("rejects version 2 " + label, () => {
        const level = structuredClone(fixtures[0]);
        mutate(level);
        assert.throws(() => validateLevel(level), { name: "TypeError", message });
    });
}
