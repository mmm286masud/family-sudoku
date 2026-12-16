import { evaluateClue, involvesCharacter } from "./clues.mjs";
import { validateLevel } from "./validate-level.mjs";
import { createBoardTopology, tileKey } from "./board-topology.mjs";
import { createPlacementRules } from "./placement.mjs";

// Placements map character IDs to [row, column] pairs, including fixed pieces.
export function createPuzzle(level) {
    validateLevel(level);
    const data = structuredClone(level);
    const { characters, clues } = data;
    const { seats } = createBoardTopology(data);
    const objects = new Map((data.objects ?? []).map(({ id, at }) => [id, at]));
    const { initialState, place, remove, isValidState } = createPlacementRules(data);

    function check(state) {
        if (!isValidState(state)) return { status: "invalid", clueStatuses: [] };
        const clueStatuses = clues.map(clue => evaluateClue(clue, state, objects));
        if (Object.keys(state).length < characters.length) return { status: "incomplete", clueStatuses };
        const status = clueStatuses.every(value => value === "satisfied") ? "solved" : "conflict";
        return { status, clueStatuses };
    }

    // The node limit bounds a search. Two solutions suffice to establish ambiguity.
    function solve(start = initialState(), { maxNodes = 50_000 } = {}) {
        if (!isValidState(start)) throw new TypeError("Invalid starting placements.");
        if (!Number.isSafeInteger(maxNodes) || maxNodes < 0) {
            throw new RangeError("maxNodes must be a nonnegative safe integer.");
        }
        const state = { ...start };
        const occupied = new Set(Object.values(state).map(tileKey));
        const pending = characters.filter(id => !Object.hasOwn(state, id));
        const relevantClues = new Map(pending.map(id => [id, clues.filter(clue => involvesCharacter(clue, id))]));
        const solutions = [];
        let visited = 0;
        let limitReached = false;

        function search(depth) {
            if (visited >= maxNodes) {
                limitReached = true;
                return;
            }
            visited++;
            if (depth === pending.length) {
                solutions.push(structuredClone(state));
                return;
            }
            const id = pending[depth];
            for (const tile of seats) {
                const key = tileKey(tile);
                if (occupied.has(key)) continue;
                state[id] = tile;
                occupied.add(key);
                if (relevantClues.get(id).every(clue => evaluateClue(clue, state, objects) !== "conflict")) {
                    search(depth + 1);
                }
                occupied.delete(key);
                delete state[id];
                if (limitReached || solutions.length === 2) return;
            }
        }

        if (clues.every(clue => evaluateClue(clue, state, objects) !== "conflict")) search(0);

        const status = limitReached ? "unknown" : ["impossible", "unique", "multiple"][solutions.length];
        return { status, solutions, visited };
    }

    return { initialState, place, remove, check, solve };
}
