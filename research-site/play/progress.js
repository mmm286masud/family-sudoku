const sudokuProgress = (() => {
    const legacyKey = "family-sudoku-browser-v1";
    const sessionKey = "family-sudoku-demo-profile";
    const profiles = new Set(["a", "b"]);

    function activeProfile() {
        try {
            const profile = sessionStorage.getItem(sessionKey);
            return profiles.has(profile) ? profile : null;
        } catch {
            return null;
        }
    }

    function keyFor(profile) {
        return `family-sudoku-demo-v2-${profile}`;
    }

    function read() {
        try {
            const profile = activeProfile();
            if (!profile) return { drafts: {}, results: {}, records: [], name: "" };
            const saved = localStorage.getItem(keyFor(profile));
            // Preserve progress from the earlier guest edition under Player A.
            const fallback = profile === "a" ? localStorage.getItem(legacyKey) : null;
            const state = JSON.parse(saved ?? fallback);
            return {
                drafts: state?.drafts || {},
                results: state?.results || {},
                records: Array.isArray(state?.records) ? state.records :
                    Object.entries(state?.results || {}).map(([level, { seconds }]) =>
                        ({ level: Number(level), seconds, date: null })),
                name: typeof state?.name === "string" ? state.name : "",
            };
        } catch {
            return { drafts: {}, results: {}, records: [], name: "" };
        }
    }

    function write(state) {
        try {
            const profile = activeProfile();
            if (!profile) return false;
            localStorage.setItem(keyFor(profile), JSON.stringify(state));
            return true;
        } catch {
            return false;
        }
    }

    function canPlay(level) {
        if (!activeProfile()) return false;
        const { results } = read();
        for (let prior = 1; prior < level; prior++) {
            if (!results[prior]) return false;
        }
        return true;
    }

    function matchesClues(board, puzzle) {
        return Array.isArray(board) && board.length === 9 &&
            board.every((row, r) => Array.isArray(row) && row.length === 9 &&
                row.every((value, c) => Number.isInteger(value) && value >= 0 &&
                    value <= 9 && (!puzzle[r][c] || value === puzzle[r][c])));
    }

    function solved(board, puzzle) {
        if (!matchesClues(board, puzzle) || board.some(row => row.includes(0))) return false;
        for (let i = 0; i < 9; i++) {
            const column = board.map(row => row[i]);
            const top = Math.floor(i / 3) * 3;
            const left = (i % 3) * 3;
            const box = board.slice(top, top + 3).flatMap(row => row.slice(left, left + 3));
            if ([board[i], column, box].some(group => new Set(group).size !== 9)) return false;
        }
        return true;
    }

    return {
        activeProfile,
        signIn(profile) {
            if (!profiles.has(profile)) return false;
            try {
                sessionStorage.setItem(sessionKey, profile);
                return true;
            } catch {
                return false;
            }
        },
        signOut() {
            sessionStorage.removeItem(sessionKey);
        },
        canPlay,
        results: () => read().results,
        records: () => read().records,
        displayName() {
            const profile = activeProfile();
            return profile ? (read().name || `Player ${profile.toUpperCase()}`) : "";
        },
        updateName(name) {
            const clean = name.trim();
            if (!clean || clean.length > 40) return false;
            return write({ ...read(), name: clean });
        },
        loadDraft(level, puzzle) {
            const draft = read().drafts[level];
            if (!draft || !matchesClues(draft.board, puzzle) ||
                !Number.isFinite(draft.elapsed) || draft.elapsed < 0) return null;
            return draft;
        },
        saveDraft(level, board, elapsed) {
            const state = read();
            state.drafts[level] = { board, elapsed };
            return write(state);
        },
        finish(level, board, puzzle, seconds) {
            if (!canPlay(level)) {
                return { success: false, message: "Complete the earlier levels first." };
            }
            if (!solved(board, puzzle)) {
                return { success: false, message: "The puzzle is not solved correctly." };
            }

            const state = read();
            const best = state.results[level];
            if (!best || seconds < best.seconds) {
                state.results[level] = { seconds };
            }
            state.records.unshift({ level, seconds, date: new Date().toISOString() });
            delete state.drafts[level];
            if (!write(state)) {
                return { success: false, message: "The solution is correct, but this browser blocked saving progress." };
            }
            return { success: true, message: "Level complete! Your result is saved in this browser." };
        },
        storageAvailable() {
            try {
                localStorage.setItem(sessionKey + "-check", "1");
                localStorage.removeItem(sessionKey + "-check");
                return true;
            } catch {
                return false;
            }
        }
    };
})();
