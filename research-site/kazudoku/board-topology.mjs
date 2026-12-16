export const tileKey = ([row, col]) => `${row},${col}`;
export const isCoordinate = tile => Array.isArray(tile) && tile.length === 2 &&
    Number.isSafeInteger(tile[0]) && Number.isSafeInteger(tile[1]);

// Call with structurally validated level data. Version 1 levels have seats only.
export function createBoardTopology({ tiles, objects = [], blockers = [] }) {
    const kinds = new Map(tiles.map(tile => [tileKey(tile), "seat"]));
    for (const { at } of objects) kinds.set(tileKey(at), "object");
    for (const { at } of blockers) kinds.set(tileKey(at), "blocker");

    const kindAt = tile => isCoordinate(tile) ? kinds.get(tileKey(tile)) ?? "void" : "void";
    return { kindAt, seats: tiles.filter(tile => kindAt(tile) === "seat") };
}
