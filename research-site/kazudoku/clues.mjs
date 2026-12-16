// Deltas are measured from character b to character a.
export const clueRules = Object.freeze({
    adjacent: (dr, dc) => Math.abs(dr) + Math.abs(dc) === 1,
    not_adjacent: (dr, dc) => Math.abs(dr) + Math.abs(dc) !== 1,
    left_of: (dr, dc) => dr === 0 && dc === -1,
    right_of: (dr, dc) => dr === 0 && dc === 1,
    above: (dr, dc) => dr === -1 && dc === 0,
    below: (dr, dc) => dr === 1 && dc === 0,
});

function endpointPosition(endpoint, placements, objects) {
    if (typeof endpoint === "string") {
        return Object.hasOwn(placements, endpoint) ? placements[endpoint] : undefined;
    }
    if (endpoint.kind === "object") return objects?.get(endpoint.id);
    return Object.hasOwn(placements, endpoint.id) ? placements[endpoint.id] : undefined;
}

export function involvesCharacter({ a, b }, id) {
    return [a, b].some(endpoint =>
        endpoint === id || (endpoint.kind === "character" && endpoint.id === id));
}

export function evaluateClue({ type, a, b }, placements, objects) {
    const left = endpointPosition(a, placements, objects);
    const right = endpointPosition(b, placements, objects);
    if (!left || !right) return "unresolved";
    return clueRules[type](left[0] - right[0], left[1] - right[1]) ? "satisfied" : "conflict";
}
