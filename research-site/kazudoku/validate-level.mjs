import { clueRules } from "./clues.mjs";
import { characters, legacyCharacterIds } from "./levels.mjs";
import { furniture, structuralBlockers } from "./board-objects.mjs";
import { createBoardTopology, isCoordinate, tileKey } from "./board-topology.mjs";

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const stableId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function requireValid(condition, message) {
    if (!condition) throw new TypeError(message);
}

function reachableCount(tiles, keys) {
    const queue = [tiles[0]];
    const visited = new Set([tileKey(tiles[0])]);
    for (const [row, col] of queue) {
        for (const [dr, dc] of directions) {
            const neighbor = [row + dr, col + dc];
            const key = tileKey(neighbor);
            if (keys.has(key) && !visited.has(key)) {
                visited.add(key);
                queue.push(neighbor);
            }
        }
    }
    return visited.size;
}

function validateObstacles(level, boardKeys) {
    const ids = new Set();
    const occupied = new Set();
    const objects = new Map();
    const labels = new Set();
    for (const [entries, kinds] of [[level.objects, furniture], [level.blockers, structuralBlockers]]) {
        requireValid(Array.isArray(entries), "Version 2 needs objects and blockers arrays.");
        for (const item of entries) {
            requireValid(isRecord(item) && Object.keys(item).every(key => ["id", "kind", "at", "label"].includes(key)),
                "Invalid object or blocker fields.");
            const { id, kind, at, label } = item;
            requireValid(typeof id === "string" && stableId.test(id) && !ids.has(id), "Invalid or duplicate object or blocker ID.");
            requireValid(typeof kind === "string" && Object.hasOwn(kinds, kind), "Unknown object or blocker kind.");
            requireValid(isCoordinate(at) && boardKeys.has(tileKey(at)), "Object or blocker must be on a visible tile.");
            requireValid(!occupied.has(tileKey(at)), "Objects and blockers cannot overlap.");
            requireValid(label === undefined || (typeof label === "string" && label.trim()), "Invalid object or blocker label.");
            const name = (label ?? kinds[kind]).trim().toLowerCase();
            requireValid(!labels.has(name), "Object and blocker labels must be distinct.");
            labels.add(name);
            ids.add(id);
            occupied.add(tileKey(at));
            if (kinds === furniture) objects.set(id, name);
        }
    }
    return objects;
}

function validateTypedClues(clues, roster, objects) {
    const referenced = new Set();
    for (const clue of clues) {
        for (const endpoint of [clue.a, clue.b]) {
            requireValid(isRecord(endpoint) && Object.keys(endpoint).length === 2 &&
                Object.hasOwn(endpoint, "kind") && Object.hasOwn(endpoint, "id"), "Invalid typed clue endpoint.");
            if (endpoint.kind === "object") {
                requireValid(objects.has(endpoint.id), "Clue references an unknown furniture object.");
                referenced.add(endpoint.id);
            } else {
                requireValid(endpoint.kind === "character" && roster.has(endpoint.id),
                    "Clue references an unknown character or endpoint type.");
            }
        }
        requireValid(clue.a.kind === "character" || clue.b.kind === "character", "Clues must include a character.");
        requireValid(clue.a.kind !== clue.b.kind || clue.a.id !== clue.b.id, "Clue must reference two distinct endpoints.");
    }
    requireValid(referenced.size === objects.size, "Each furniture object must appear in a clue.");
}

// Throws a TypeError for the first structural error.
export function validateLevel(level) {
    requireValid(isRecord(level), "Level must be an object.");
    const { schemaVersion, levelVersion, id, title, difficulty, rows, cols, tiles, characters: roster, fixed, clues } = level;
    requireValid(schemaVersion === 1 || schemaVersion === 2, "Unsupported level schema version.");
    const version2 = schemaVersion === 2;
    if (version2) {
        const fields = ["schemaVersion", "levelVersion", "id", "title", "difficulty", "rows", "cols",
            "tiles", "characters", "fixed", "clues", "objects", "blockers"];
        requireValid(Object.keys(level).every(key => fields.includes(key)), "Unknown version 2 level field.");
    } else {
        requireValid(!Object.hasOwn(level, "objects") && !Object.hasOwn(level, "blockers"),
            "Objects and blockers require level schema version 2.");
    }
    requireValid(Number.isSafeInteger(levelVersion) && levelVersion > 0, "Invalid level version.");
    requireValid(typeof id === "string" && stableId.test(id), "Invalid level ID.");
    requireValid(typeof title === "string" && title.trim(), "Level title is required.");
    requireValid(typeof difficulty === "string" && difficulty.trim(), "Level difficulty is required.");
    requireValid(Number.isSafeInteger(rows) && rows > 0 && Number.isSafeInteger(cols) && cols > 0,
        "Board dimensions must be positive safe integers.");

    requireValid(Array.isArray(tiles) && tiles.length > 0, "The board needs at least one playable tile.");
    if (version2) requireValid(rows <= 8 && cols <= 8 && tiles.length <= 25, "Board exceeds version 2 size limits.");
    const keys = new Set();
    for (const tile of tiles) {
        requireValid(Array.isArray(tile) && tile.length === 2, "Each tile needs a row and column.");
        const [row, col] = tile;
        requireValid(Number.isSafeInteger(row) && Number.isSafeInteger(col) &&
            row >= 0 && row < rows && col >= 0 && col < cols, "Tile is outside the board or has invalid coordinates.");
        const key = tileKey(tile);
        requireValid(!keys.has(key), "Duplicate playable tile.");
        keys.add(key);
    }
    requireValid(reachableCount(tiles, keys) === keys.size, "Playable tiles must connect through shared edges.");

    requireValid(Array.isArray(roster) && roster.length > 0, "The level needs at least one character.");
    const objects = version2 ? validateObstacles(level, keys) : new Map();
    const topology = createBoardTopology(level);
    const rosterIds = new Set();
    const identities = new Set();
    for (const id of roster) {
        requireValid(typeof id === "string" && Object.hasOwn(characters, id), "Unknown character in roster.");
        requireValid(!rosterIds.has(id), "Duplicate character in roster.");
        const identity = Object.hasOwn(legacyCharacterIds, id) ? legacyCharacterIds[id] : id;
        requireValid(!identities.has(identity), "Duplicate character identity through a legacy alias.");
        identities.add(identity);
        rosterIds.add(id);
    }
    if (version2) {
        requireValid(rosterIds.size <= 9, "Version 2 levels support at most nine characters.");
        requireValid([...rosterIds].every(id => !Object.hasOwn(legacyCharacterIds, id)),
            "Version 2 levels must use canonical character IDs.");
    }
    requireValid(rosterIds.size <= topology.seats.length, "The board has too few seats for its characters.");

    requireValid(isRecord(fixed), "Fixed placements must be an object.");
    const occupied = new Set();
    for (const [id, tile] of Object.entries(fixed)) {
        requireValid(rosterIds.has(id), "Fixed character is missing from the roster.");
        requireValid(topology.kindAt(tile) === "seat", "Fixed placement must be on a playable tile.");
        const key = tileKey(tile);
        requireValid(!occupied.has(key), "Fixed placements share a seat.");
        occupied.add(key);
    }

    requireValid(Array.isArray(clues), "Clues must be an array.");
    if (version2) requireValid(clues.length <= 32, "Board exceeds version 2 clue limit.");
    for (const clue of clues) {
        requireValid(isRecord(clue) && typeof clue.type === "string" && Object.hasOwn(clueRules, clue.type),
            "Unsupported clue type.");
        if (version2) {
            requireValid(Object.keys(clue).length === 3 && Object.hasOwn(clue, "a") && Object.hasOwn(clue, "b"),
                "Invalid version 2 clue fields.");
            continue;
        }
        requireValid(rosterIds.has(clue.a) && rosterIds.has(clue.b), "Clue references a character outside the roster.");
        requireValid(clue.a !== clue.b, "Clue must reference two distinct characters.");
    }
    if (version2) validateTypedClues(clues, rosterIds, objects);
    return level;
}
