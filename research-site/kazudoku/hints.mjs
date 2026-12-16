import { tileKey } from "./board-topology.mjs";
import { evaluateClue, involvesCharacter } from "./clues.mjs";

export function planHint(level, puzzle, placements, selected, { maxNodes = 5_000 } = {}) {
    const { status, clueStatuses } = puzzle.check(placements);
    if (status === "invalid") return { kind: "invalid" };
    const conflict = clueStatuses.indexOf("conflict");
    if (conflict !== -1) return { kind: "conflict", clueIndex: conflict };
    if (status === "solved") return { kind: "solved" };

    const result = puzzle.solve(placements, { maxNodes });
    if (result.status === "unknown" || result.status === "impossible") return { kind: result.status };

    const missing = level.characters.filter(id => !Object.hasOwn(placements, id));
    const objects = new Map((level.objects ?? []).map(({ id, at }) => [id, at]));
    const candidates = missing.map(id => {
        const clueIndexes = level.clues.flatMap((clue, index) =>
            involvesCharacter(clue, id) ? [index] : []);
        const trials = level.tiles.flatMap(tile => {
            const move = puzzle.place(placements, id, tile);
            return move.ok ? [{ tile, state: move.state }] : [];
        });
        const direct = trials.flatMap(trial => {
            const clueIndex = clueIndexes.find(index =>
                evaluateClue(level.clues[index], trial.state, objects) === "conflict");
            return clueIndex === undefined ? [] : [{ tile: trial.tile, clueIndex }];
        });
        return { id, clueIndexes, trials, direct };
    });
    const target = candidates.find(choice => choice.id === selected)
        ?? candidates.find(choice => choice.direct.length > 0) ?? candidates[0];
    const tile = result.solutions[0][target.id];
    const rejected = target.direct[0];
    const clueIndex = rejected?.clueIndex ?? target.clueIndexes[0];

    // If a single clue cannot rule out a seat, try a few legal alternatives.
    // An exhausted search is never evidence that a seat is impossible.
    const indirect = rejected ? undefined : target.trials
        .filter(trial => tileKey(trial.tile) !== tileKey(tile))
        .slice(0, 4)
        .find(trial => puzzle.solve(trial.state, { maxNodes }).status === "impossible");

    return {
        kind: "steps",
        character: target.id,
        clueIndex,
        excluded: rejected?.tile ?? indirect?.tile,
        exclusionClueIndex: rejected?.clueIndex,
        tile,
    };
}
