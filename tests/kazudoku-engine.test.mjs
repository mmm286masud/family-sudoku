import furnitureLevels from "./fixtures/kazudoku-furniture-levels.json" with { type: "json" };
import golden from "./fixtures/kazudoku-furniture-golden.json" with { type: "json" };
import assert from "node:assert/strict";
import test from "node:test";

import { createPuzzle } from "../research-site/kazudoku/engine.mjs";
import { levels } from "../research-site/kazudoku/levels.mjs";
import { planHint } from "../research-site/kazudoku/hints.mjs";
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
    const expected = solutions[index] ?? golden[level.id]?.solution;
    test(level.title + " has exactly one solution", () => {
        const puzzle = createPuzzle(level);
        const result = puzzle.solve();
        assert.equal(result.status, "unique");
        assert.equal(result.solutions.length, 1);
        if (expected) assert.deepEqual(result.solutions, [expected]);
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

for (const level of furnitureLevels) {
    test(level.title + " matches golden clue states and has one solution", () => {
        const puzzle = createPuzzle(level);
        const expected = golden[level.id];
        for (const { placements, ...result } of expected.boards) {
            assert.deepEqual(puzzle.check(placements), result);
            if (result.status === "invalid") assert.throws(() => puzzle.solve(placements), /Invalid starting/);
        }
        const solved = puzzle.solve();
        assert.equal(solved.status, "unique");
        assert.deepEqual(solved.solutions, [expected.solution]);
        assert.equal(puzzle.solve(undefined, { maxNodes: 1 }).status, "unknown");
        const wrong = expected.boards.find(board => board.status === "conflict");
        assert.equal(puzzle.solve(wrong.placements).status, "impossible");
        console.log(level.title + ": " + solved.visited + " search nodes");
    });
}

test("the blocker solver detects ambiguity when a distinguishing clue is removed", () => {
    const pillar = structuredClone(furnitureLevels[1]);
    pillar.clues = pillar.clues.filter(clue => clue.type !== "right_of");
    const result = createPuzzle(pillar).solve();
    assert.equal(result.status, "multiple");
    assert.equal(result.solutions.length, 2);
});


test("hint plan points to a real clue, rules out a seat, and suggests a legal placement", () => {
    const puzzle = createPuzzle(tutorial);
    const placements = puzzle.initialState();
    const hint = planHint(tutorial, puzzle, placements);
    assert.deepEqual(hint, {
        kind: "steps", character: "mom", clueIndex: 0, excluded: [1, 1],
        exclusionClueIndex: 0, tile: [0, 1],
    });
    assert.deepEqual(placements, tutorial.fixed);
    assert.equal(planHint(tutorial, puzzle, placements, "son").character, "son");
});

test("hint plan uses a fixed furniture clue and only suggests seats", () => {
    const level = furnitureLevels[0];
    const puzzle = createPuzzle(level);
    const placements = puzzle.initialState();
    const hint = planHint(level, puzzle, placements, "dad");
    assert.equal(hint.character, "dad");
    assert.equal(level.clues[hint.clueIndex].b.id, "bookshelf");
    assert.equal(puzzle.place(placements, hint.character, hint.tile).ok, true);
    assert.notDeepEqual(hint.tile, level.objects[0].at);
});

test("hint plan handles conflicting, impossible, complete, invalid and exhausted boards", () => {
    const puzzle = createPuzzle(tutorial);
    const placements = puzzle.initialState();
    assert.deepEqual(planHint(tutorial, puzzle, { ...placements, mom: [1, 1] }), {
        kind: "conflict", clueIndex: 0,
    });
    assert.deepEqual(planHint(tutorial, puzzle, { ...placements, son: [0, 1] }), { kind: "impossible" });
    assert.deepEqual(planHint(tutorial, puzzle, expectedTutorial), { kind: "solved" });
    assert.deepEqual(planHint(tutorial, puzzle, { ...placements, mom: [1, 0] }), { kind: "invalid" });
    assert.deepEqual(planHint(tutorial, puzzle, placements, undefined, { maxNodes: 0 }), { kind: "unknown" });
});

test("hint on an ambiguous development level offers a compatible seat without claiming another is impossible", () => {
    const level = { ...tutorial, clues: [] };
    const puzzle = createPuzzle(level);
    const original = puzzle.initialState();
    const hint = planHint(level, puzzle, original, "son");
    assert.equal(hint.kind, "steps");
    assert.equal(hint.clueIndex, undefined);
    assert.equal(hint.excluded, undefined);
    const move = puzzle.place(original, "son", hint.tile);
    assert.ok(move.ok);
    assert.equal(puzzle.solve(move.state).status, "unique");
});
