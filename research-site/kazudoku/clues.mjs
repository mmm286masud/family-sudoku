// Deltas are measured from character b to character a.
export const clueRules = Object.freeze({
    adjacent: (dr, dc) => Math.abs(dr) + Math.abs(dc) === 1,
    not_adjacent: (dr, dc) => Math.abs(dr) + Math.abs(dc) !== 1,
    left_of: (dr, dc) => dr === 0 && dc === -1,
    right_of: (dr, dc) => dr === 0 && dc === 1,
    above: (dr, dc) => dr === -1 && dc === 0,
    below: (dr, dc) => dr === 1 && dc === 0,
});

export function evaluateClue({ type, a, b }, placements) {
    if (!Object.hasOwn(placements, a) || !Object.hasOwn(placements, b)) {
        return "unresolved";
    }
    const [ar, ac] = placements[a];
    const [br, bc] = placements[b];
    return clueRules[type](ar - br, ac - bc) ? "satisfied" : "conflict";
}
