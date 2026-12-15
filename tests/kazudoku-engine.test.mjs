import assert from "node:assert/strict";
import test from "node:test";

import { createPuzzle } from "../research-site/kazudoku/engine.mjs";
import { levels } from "../research-site/kazudoku/levels.mjs";
import { evaluateClue } from "../research-site/kazudoku/clues.mjs";

const [tutorial] = levels;
const expectedTutorial = { dad: [0, 0], grandma: [0, 2], mom: [0, 1], son: [1, 1] };
const expectedReunion = {
    grandpa: [0, 1], grandma: [0, 3], dad: [1, 1], mom: [1, 2], son: [1, 3], daughter: [2, 1],
};

const solutions = [
    expectedTutorial,
    { dad: [0, 0], grandpa: [0, 2], mom: [0, 1], son: [1, 2], daughter: [2, 2] },
    expectedReunion,
    { dad: [1, 1], grandma: [0, 2], grandpa: [2, 0], mom: [1, 2], son: [1, 3], daughter: [1, 0] },
    { grandpa: [0, 0], mom: [1, 1], grandma: [1, 3], dad: [0, 1], daughter: [1, 2], son: [2, 2] },
];

for (const [index, level] of levels.entries()) {
    const expected = solutions[index];
    test(level.title + " has exactly one solution", () => {
        const puzzle = createPuzzle(level);
        const result = puzzle.solve();
        assert.equal(result.status, "unique");
        assert.deepEqual(result.solutions, [expected]);
        assert.equal(puzzle.check(result.solutions[0]).status, "solved");
        console.log(level.title + ": " + result.visited + " search nodes");
    });
}

test("place, move, and return a character without mutating the prior board", () => {
    const puzzle = createPuzzle(tutorial);
    const start = puzzle.initialState();
    const coordinate = [0, 1];
    const first = puzzle.place(start, "mom", coordinate);
    assert.ok(first.ok);
    coordinate[0] = 1;
    assert.deepEqual(first.state.mom, [0, 1]);
    assert.deepEqual(start, tutorial.fixed);
    const move = puzzle.place(first.state, "mom", [1, 1]);
    assert.ok(move.ok);
    assert.deepEqual(move.state.mom, [1, 1]);
    assert.deepEqual(first.state.mom, [0, 1]);
    assert.deepEqual(puzzle.remove(move.state, "mom"), { ok: true, state: start });
    assert.deepEqual(puzzle.remove(start, "mom"), { ok: false, reason: "not-placed" });
});

test("reject locked changes, holes, out-of-bounds, unknown characters, and occupied seats", () => {
    const puzzle = createPuzzle(tutorial);
    const state = puzzle.initialState();
    assert.equal(puzzle.place(state, "dad", [0, 1]).reason, "fixed-character");
    assert.equal(puzzle.remove(state, "grandma").reason, "fixed-character");
    assert.equal(puzzle.place(state, "mom", [1, 0]).reason, "invalid-tile");
    assert.equal(puzzle.place(state, "mom", [2, 1]).reason, "invalid-tile");
    assert.equal(puzzle.place(state, "mom", ["0", 1]).reason, "invalid-tile");
    assert.equal(puzzle.place(state, "daughter", [1, 1]).reason, "unknown-character");
    assert.equal(puzzle.place(state, "mom", [0, 0]).reason, "occupied-tile");
    const placed = puzzle.place(state, "mom", [0, 1]).state;
    assert.equal(puzzle.place(placed, "son", [0, 1]).reason, "occupied-tile");
});

test("checks partial, invalid, conflicting, and solved boards", () => {
    const puzzle = createPuzzle(tutorial);
    const start = puzzle.initialState();
    assert.deepEqual(puzzle.check(start), { status: "incomplete", clueStatuses: ["unresolved", "unresolved"] });
    const partial = puzzle.place(start, "mom", [0, 1]).state;
    assert.deepEqual(puzzle.check(partial), { status: "incomplete", clueStatuses: ["satisfied", "unresolved"] });
    const wrong = { ...start, mom: [1, 1], son: [0, 1] };
    assert.deepEqual(puzzle.check(wrong), { status: "conflict", clueStatuses: ["conflict", "satisfied"] });
    assert.equal(puzzle.check({ ...expectedTutorial, dad: [1, 1], son: [0, 0] }).status, "invalid");
    assert.equal(puzzle.check({ ...start, mom: [1, 0] }).status, "invalid");
    assert.equal(puzzle.check({ ...start, mom: [0, 1], son: [0, 1] }).status, "invalid");
    assert.equal(puzzle.check({ grandma: [0, 2] }).status, "invalid");
    assert.equal(puzzle.check(expectedTutorial).status, "solved");
});

test("adjacency is orthogonal and directions require exactly one step", () => {
    const state = { mom: [1, 1], son: [1, 2], dad: [0, 0], grandma: [0, 1], daughter: [1, 3] };
    const status = (type, a, b) => evaluateClue({ type, a, b }, state);
    assert.equal(status("adjacent", "mom", "dad"), "conflict");
    assert.equal(status("not_adjacent", "mom", "dad"), "satisfied");
    assert.equal(status("not_adjacent", "mom", "grandpa"), "unresolved");
    assert.equal(status("right_of", "son", "mom"), "satisfied");
    assert.equal(status("left_of", "mom", "son"), "satisfied");
    assert.equal(status("right_of", "daughter", "mom"), "conflict");
    assert.equal(status("right_of", "mom", "son"), "conflict");
    assert.equal(status("above", "grandma", "mom"), "satisfied");
    assert.equal(status("below", "mom", "grandma"), "satisfied");
});

test("solver distinguishes ambiguity, impossibility, and search exhaustion", () => {
    const ambiguous = createPuzzle({ ...tutorial, clues: [] });
    const ambiguousResult = ambiguous.solve();
    assert.equal(ambiguousResult.status, "multiple");
    assert.equal(ambiguousResult.solutions.length, 2);
    const stopped = ambiguous.solve(undefined, { maxNodes: 3 });
    assert.equal(stopped.status, "unknown");
    assert.equal(stopped.solutions.length, 1);

    const impossible = createPuzzle({
        ...tutorial,
        clues: [...tutorial.clues, { type: "adjacent", a: "dad", b: "son" }],
    });
    assert.equal(impossible.solve().status, "impossible");
    const puzzle = createPuzzle(tutorial);
    assert.equal(puzzle.solve(undefined, { maxNodes: 0 }).status, "unknown");
    assert.equal(puzzle.solve({ ...tutorial.fixed, mom: [1, 1] }).status, "impossible");
    assert.deepEqual(puzzle.solve({ ...tutorial.fixed, mom: [0, 1] }).solutions, [expectedTutorial]);
    assert.throws(() => puzzle.solve({ mom: [0, 1] }), /Invalid starting placements/);
    assert.throws(() => puzzle.solve(undefined, { maxNodes: -1 }), RangeError);
});
