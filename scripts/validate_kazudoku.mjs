import { performance } from "node:perf_hooks";
import { createBoardTopology } from "../research-site/kazudoku/board-topology.mjs";
import { createPuzzle } from "../research-site/kazudoku/engine.mjs";
import { levels } from "../research-site/kazudoku/levels.mjs";

const maxNodes = 50_000;
const ids = new Set();
const results = [];
for (const level of levels) {
    if (ids.has(level.id)) throw new Error(`Duplicate level ID: ${level.id}`);
    ids.add(level.id);
    const puzzle = createPuzzle(level);
    const { seats } = createBoardTopology(level);
    const start = performance.now();
    const { status, visited } = puzzle.solve(undefined, { maxNodes });
    results.push({
        id: level.id,
        difficulty: level.difficulty,
        tiles: level.tiles.length,
        seats: seats.length,
        furniture: level.objects?.length ?? 0,
        blockers: level.blockers?.length ?? 0,
        clues: level.clues.length,
        result: status,
        nodes: visited,
        ms: Number((performance.now() - start).toFixed(2)),
    });
}

console.table(results);
const unique = results.filter(level => level.result === "unique").length;
console.log(`${unique}/${results.length} unique within a ${maxNodes.toLocaleString("en-US")}-node budget per puzzle.`);
if (unique !== results.length) process.exitCode = 1;
