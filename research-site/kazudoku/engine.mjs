import { evaluateClue } from "./clues.mjs";
import { validateLevel } from "./validate-level.mjs";

const tileKey = ([row, col]) => `${row},${col}`;
const isCoordinate = tile => Array.isArray(tile) && tile.length === 2 &&
    Number.isSafeInteger(tile[0]) && Number.isSafeInteger(tile[1]);

// Placements map character IDs to [row, column] pairs, including fixed pieces.
export function createPuzzle(level) {
    validateLevel(level);
    const { characters, clues, fixed, tiles } = structuredClone(level);
    const roster = new Set(characters);
    const playable = new Set(tiles.map(tileKey));
    const locked = new Map(Object.entries(fixed).map(([id, tile]) => [id, tileKey(tile)]));
    const initialState = () => structuredClone(fixed);
    const isPlayable = tile => isCoordinate(tile) && playable.has(tileKey(tile));

    function isValidState(state) {
        if (!state || typeof state !== "object" || Array.isArray(state)) return false;

        const occupied = new Set();
        for (const [id, tile] of Object.entries(state)) {
            if (!roster.has(id) || !isPlayable(tile)) return false;
            const key = tileKey(tile);
            if (occupied.has(key) || (locked.has(id) && locked.get(id) !== key)) return false;
            occupied.add(key);
        }
        return [...locked.keys()].every(id => Object.hasOwn(state, id));
    }

    function moveError(state, id) {
        if (!isValidState(state)) return "invalid-state";
        if (!roster.has(id)) return "unknown-character";
        if (locked.has(id)) return "fixed-character";
        return null;
    }

    function place(state, id, tile) {
        const error = moveError(state, id);
        if (error) return { ok: false, reason: error };
        if (!isPlayable(tile)) return { ok: false, reason: "invalid-tile" };
        const key = tileKey(tile);
        if (Object.entries(state).some(([other, seat]) => other !== id && tileKey(seat) === key)) {
            return { ok: false, reason: "occupied-tile" };
        }
        return { ok: true, state: { ...state, [id]: [...tile] } };
    }

    function remove(state, id) {
        const error = moveError(state, id);
        if (error) return { ok: false, reason: error };
        if (!Object.hasOwn(state, id)) return { ok: false, reason: "not-placed" };
        const next = { ...state };
        delete next[id];
        return { ok: true, state: next };
    }

    function check(state) {
        if (!isValidState(state)) return { status: "invalid", clueStatuses: [] };
        const clueStatuses = clues.map(clue => evaluateClue(clue, state));
        if (Object.keys(state).length < roster.size) return { status: "incomplete", clueStatuses };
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
        const relevantClues = new Map(pending.map(id => [id, clues.filter(clue => clue.a === id || clue.b === id)]));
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
            for (const tile of tiles) {
                const key = tileKey(tile);
                if (occupied.has(key)) continue;
                state[id] = tile;
                occupied.add(key);
                if (relevantClues.get(id).every(clue => evaluateClue(clue, state) !== "conflict")) {
                    search(depth + 1);
                }
                occupied.delete(key);
                delete state[id];
                if (limitReached || solutions.length === 2) return;
            }
        }

        if (clues.every(clue => evaluateClue(clue, state) !== "conflict")) search(0);

        const status = limitReached ? "unknown" : ["impossible", "unique", "multiple"][solutions.length];
        return { status, solutions, visited };
    }

    return { initialState, place, remove, check, solve };
}
