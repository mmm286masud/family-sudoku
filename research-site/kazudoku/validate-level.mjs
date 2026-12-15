import { clueRules } from "./clues.mjs";
import { characters } from "./levels.mjs";

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const tileKey = ([row, col]) => `${row},${col}`;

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

// Accepts version 1 level data and throws a TypeError for the first structural error.
// Clue satisfiability and uniqueness are checked separately by the puzzle engine.
export function validateLevel(level) {
    requireValid(isRecord(level), "Level must be an object.");
    const { schemaVersion, levelVersion, id, title, difficulty, rows, cols, tiles, characters: roster, fixed, clues } = level;
    requireValid(schemaVersion === 1, "Unsupported level schema version.");
    requireValid(Number.isSafeInteger(levelVersion) && levelVersion > 0, "Invalid level version.");
    requireValid(typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id), "Invalid level ID.");
    requireValid(typeof title === "string" && title.trim(), "Level title is required.");
    requireValid(typeof difficulty === "string" && difficulty.trim(), "Level difficulty is required.");
    requireValid(Number.isSafeInteger(rows) && rows > 0 && Number.isSafeInteger(cols) && cols > 0,
        "Board dimensions must be positive safe integers.");

    requireValid(Array.isArray(tiles) && tiles.length > 0, "The board needs at least one playable tile.");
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
    const rosterIds = new Set();
    for (const id of roster) {
        requireValid(typeof id === "string" && Object.hasOwn(characters, id), "Unknown character in roster.");
        requireValid(!rosterIds.has(id), "Duplicate character in roster.");
        rosterIds.add(id);
    }
    requireValid(rosterIds.size <= keys.size, "The board has too few seats for its characters.");

    requireValid(isRecord(fixed), "Fixed placements must be an object.");
    const occupied = new Set();
    for (const [id, tile] of Object.entries(fixed)) {
        requireValid(rosterIds.has(id), "Fixed character is missing from the roster.");
        requireValid(Array.isArray(tile) && tile.length === 2 &&
            Number.isSafeInteger(tile[0]) && Number.isSafeInteger(tile[1]) &&
            keys.has(tileKey(tile)), "Fixed placement must be on a playable tile.");
        const key = tileKey(tile);
        requireValid(!occupied.has(key), "Fixed placements share a seat.");
        occupied.add(key);
    }

    requireValid(Array.isArray(clues), "Clues must be an array.");
    for (const clue of clues) {
        requireValid(isRecord(clue) && typeof clue.type === "string" && Object.hasOwn(clueRules, clue.type),
            "Unsupported clue type.");
        requireValid(rosterIds.has(clue.a) && rosterIds.has(clue.b), "Clue references a character outside the roster.");
        requireValid(clue.a !== clue.b, "Clue must reference two distinct characters.");
    }
    return level;
}
