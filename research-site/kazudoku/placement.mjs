import { createBoardTopology, tileKey } from "./board-topology.mjs";

// Placements contain characters only. Furniture and barriers belong to the level.
export function createPlacementRules(level) {
    const { characters, fixed } = level;
    const topology = createBoardTopology(level);
    const roster = new Set(characters);
    const locked = new Map(Object.entries(fixed).map(([id, tile]) => [id, tileKey(tile)]));
    const initialState = () => structuredClone(fixed);

    function isValidState(state) {
        if (!state || typeof state !== "object" || Array.isArray(state)) return false;

        const occupied = new Set();
        for (const [id, tile] of Object.entries(state)) {
            if (!roster.has(id) || topology.kindAt(tile) !== "seat") return false;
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
        const kind = topology.kindAt(tile);
        if (kind !== "seat") {
            return { ok: false, reason: kind === "void" ? "invalid-tile" : "blocked-tile" };
        }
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

    return { initialState, place, remove, isValidState };
}
