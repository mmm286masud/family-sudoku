export const progressVersion = 1;
export const guestKey = "kazudoku:guest";
export const accountKey = account => "kazudoku:pending:" + account;

export function readProgress(key) {
    let raw;
    try {
        raw = localStorage.getItem(key);
    } catch {
        return { status: "unavailable" };
    }
    if (raw === null) return { status: "empty", raw };
    try {
        const data = JSON.parse(raw);
        if (data?.version === progressVersion && Array.isArray(data.boards)) {
            return { status: "ready", raw, data };
        }
    } catch {
        // Keep the original value until the player chooses to clear it.
    }
    return { status: "unreadable", raw };
}

export function writeProgress(key, data, expected) {
    try {
        const raw = localStorage.getItem(key);
        if (expected !== undefined && raw !== expected) return { status: "conflict" };
        if (data === null) {
            localStorage.removeItem(key);
            return { status: "empty", raw: null };
        }
        const next = JSON.stringify({ ...data, version: progressVersion });
        localStorage.setItem(key, next);
        return { status: "ready", raw: next };
    } catch {
        return { status: "unavailable" };
    }
}
