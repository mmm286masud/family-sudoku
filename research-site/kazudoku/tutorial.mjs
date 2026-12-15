import { characters, levels } from "./levels.mjs";
import { createPuzzle } from "./engine.mjs";

const game = document.querySelector(".game");
const board = game.querySelector(".board");
const tray = game.querySelector(".tray");
const trayPanel = game.querySelector(".tray-panel");
const trayEmpty = game.querySelector(".tray-empty");
const returnButton = game.querySelector(".return");
const feedback = game.querySelector(".feedback");
const clueList = game.querySelector(".clue-list");
const nextButton = game.querySelector(".next");
const undoButton = game.querySelector(".undo");
const checkButton = game.querySelector(".check");
const levelCount = game.querySelector(".level-count");
const levelList = game.querySelector(".level-list");
const levelTitle = document.querySelector("#level-title");
const accountConfig = document.querySelector("#kazudoku-account");
const account = accountConfig ? JSON.parse(accountConfig.textContent) : null;
const portraitBase = document.querySelector('meta[name="kazudoku-portraits"]')?.content;
const saveStatus = document.querySelector(".save-status");
const signOut = document.querySelector(".account-bar form button");
const historyList = document.querySelector(".history-list");
const historyEmpty = document.querySelector(".history-empty");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const completionHistory = new Map();

let accountReady = false;
let pendingSaves = 0;
let saveQueue = Promise.resolve();

const relationship = {
    adjacent: "next to",
    left_of: "immediately left of",
    right_of: "immediately right of",
    above: "immediately above",
    below: "immediately below",
};
const clueLabels = { unresolved: "Unresolved", satisfied: "Satisfied", conflict: "Conflict" };

const attempts = levels.map(level => {
    const puzzle = createPuzzle(level);
    return { puzzle, state: puzzle.initialState(), lastCheck: null, completed: false, history: [], revision: 0, stale: false };
});

let levelIndex;
let level;
let attempt;
let selected;
let hintedSeat;
let seats;
let trayButtons;
let clueStatuses;
let dragged = null;
let dropTarget = null;

const arrows = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
};

function characterLabel(id) {
    return characters[id].label;
}

function portrait(id) {
    const image = document.createElement("img");
    image.className = "family-image";
    const folder = portraitBase || "../play/assets/sprites/portraits/";
    image.src = new URL(folder + characters[id].portrait, import.meta.url);
    image.alt = "";
    image.draggable = false;
    return image;
}

function span(text, className) {
    const element = document.createElement("span");
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function button(className) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    return element;
}

function announce(message, result = "") {
    feedback.dataset.result = result;
    feedback.textContent = message;
}

function showClueStatuses(statuses = []) {
    clueStatuses.forEach((element, index) => {
        const status = statuses[index];
        element.hidden = !status;
        element.dataset.status = status ?? "";
        element.textContent = clueLabels[status] ?? "";
    });
}

function select(id) {
    selected = selected === id ? null : id;
    render();
    announce(selected ? `${characterLabel(selected)} selected. Choose an empty seat.` : "Selection cleared.");
}

function useSeat(tile, occupant) {
    if (occupant && (!selected || selected === occupant)) {
        select(occupant);
        return;
    }
    if (!selected) {
        announce("Select a character first.");
        return;
    }

    placeCharacter(selected, tile, occupant);
}

function updateBoard(state) {
    attempt.state = state;
    attempt.lastCheck = null;
    selected = null;
    hintedSeat = null;
    showClueStatuses();
    render();
    saveBoard();
}

function placeCharacter(id, tile, occupant) {
    if (occupant === id) return;
    const result = attempt.puzzle.place(attempt.state, id, tile);
    if (!result.ok) {
        announce(occupant ? `${characterLabel(occupant)} is already in that seat.` : "Choose another seat.");
        return;
    }
    attempt.history.push(attempt.state);
    updateBoard(result.state);
    announce(`${characterLabel(id)} is seated.`);
}

function returnCharacter(id, focus = false) {
    const result = attempt.puzzle.remove(attempt.state, id);
    if (!result.ok) return;
    attempt.history.push(attempt.state);
    updateBoard(result.state);
    if (focus) trayButtons.get(id).focus();
    announce(`${characterLabel(id)} returned to the tray.`);
}

function markDropTarget(element) {
    if (dropTarget) delete dropTarget.dataset.dropReady;
    dropTarget = element;
    if (dropTarget) dropTarget.dataset.dropReady = "true";
}

function clearDrag() {
    dragged = null;
    markDropTarget(null);
}

function enableDrag(element, getCharacter, fromBoard) {
    element.addEventListener("dragstart", event => {
        const id = getCharacter();
        if (!id || Object.hasOwn(level.fixed, id) || !event.dataTransfer) {
            event.preventDefault();
            return;
        }
        dragged = { id, fromBoard };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", characterLabel(id));
    });
    element.addEventListener("dragend", clearDrag);
}

function mountLevel(index, focus = true) {
    if (index === levelIndex) {
        if (focus) levelTitle.focus();
        return;
    }
    if (attempt) attempt.history.length = 0;
    clearDrag();
    levelIndex = index;
    level = levels[index];
    attempt = attempts[index];
    selected = null;
    hintedSeat = null;

    levelTitle.textContent = level.title;
    document.title = `Kazudoku | ${level.title}`;
    board.replaceChildren();
    tray.replaceChildren();
    clueList.replaceChildren();
    seats = level.tiles.map(([row, col]) => {
        const element = button("seat");
        element.style.gridArea = `${row + 1} / ${col + 1}`;
        element.addEventListener("click", () => useSeat([row, col], element.dataset.occupant));
        enableDrag(element, () => element.dataset.occupant, true);
        board.append(element);
        return { element, row, col };
    });
    board.style.setProperty("--cols", level.cols);

    trayButtons = new Map(level.characters.filter(id => !Object.hasOwn(level.fixed, id)).map(id => {
        const element = button("portrait");
        element.append(portrait(id), span(characterLabel(id)));
        element.addEventListener("click", () => select(id));
        element.draggable = true;
        enableDrag(element, () => id, false);
        tray.append(element);
        return [id, element];
    }));

    clueStatuses = level.clues.map(({ type, a, b }, index) => {
        const item = document.createElement("li");
        const status = span("", "clue-status");
        status.hidden = true;
        const text = type === "not_adjacent"
            ? `${characterLabel(a)} cannot sit next to ${characterLabel(b)}.`
            : `${characterLabel(a)} sits ${relationship[type]} ${characterLabel(b)}.`;
        const number = span(String(index + 1), "clue-number");
        number.setAttribute("aria-hidden", "true");
        item.append(number, span(text), status);
        clueList.append(item);
        return status;
    });

    render();
    renderLevels();
    if (attempt.lastCheck) showResult(attempt.lastCheck);
    else announce("");
    if (focus) levelTitle.focus();
}

function render() {
    board.dataset.aiming = String(selected !== null);
    const occupants = new Map(Object.entries(attempt.state).map(([id, tile]) => [tile.join(","), id]));
    for (const { element, row, col } of seats) {
        const id = occupants.get(`${row},${col}`);
        const locked = Boolean(id && Object.hasOwn(level.fixed, id));
        element.dataset.occupant = id ?? "";
        element.dataset.empty = String(!id);
        element.toggleAttribute("data-hint-seat", !id && row === hintedSeat?.[0] && col === hintedSeat?.[1]);
        element.disabled = locked;
        element.draggable = Boolean(id && !locked);
        if (id && !locked) element.setAttribute("aria-pressed", String(id === selected));
        else element.removeAttribute("aria-pressed");

        const description = id ? characterLabel(id) + (locked ? " (locked)" : "") : "Empty seat";
        element.setAttribute("aria-label", `${description}, row ${row + 1}, column ${col + 1}`);
        if (id) {
            element.replaceChildren(portrait(id), span(characterLabel(id)));
            if (locked) element.append(span("Locked", "lock-label"));
        } else {
            const marker = span("+", "empty-mark");
            marker.setAttribute("aria-hidden", "true");
            element.replaceChildren(marker);
        }
    }

    for (const [id, element] of trayButtons) {
        element.hidden = Object.hasOwn(attempt.state, id);
        element.setAttribute("aria-pressed", String(id === selected));
    }
    trayEmpty.hidden = Object.keys(attempt.state).length !== level.characters.length;
    returnButton.hidden = !selected || !Object.hasOwn(attempt.state, selected);
    nextButton.hidden = !attempt.completed || attempt.lastCheck?.status !== "solved" ||
        levelIndex === levels.length - 1;
    undoButton.disabled = attempt.history.length === 0;
}

function allowDrop(event, target) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    markDropTarget(target);
}

board.addEventListener("dragover", event => {
    if (!dragged) return;
    const seat = event.target.closest(".seat");
    if (seat?.dataset.empty === "true") allowDrop(event, seat);
    else markDropTarget(null);
});
board.addEventListener("drop", event => {
    if (!dragged) return;
    event.preventDefault();
    const seat = seats.find(({ element }) => element === event.target.closest(".seat"));
    const { id } = dragged;
    clearDrag();
    if (seat) placeCharacter(id, [seat.row, seat.col], seat.element.dataset.occupant);
});
trayPanel.addEventListener("dragover", event => {
    if (dragged?.fromBoard) allowDrop(event, trayPanel);
});
trayPanel.addEventListener("drop", event => {
    if (!dragged?.fromBoard) return;
    event.preventDefault();
    const { id } = dragged;
    clearDrag();
    returnCharacter(id);
});
for (const group of [board, trayPanel]) {
    group.addEventListener("dragleave", event => {
        if (!group.contains(event.relatedTarget)) markDropTarget(null);
    });
}

board.addEventListener("keydown", event => {
    const direction = arrows[event.key];
    const current = seats.find(({ element }) => element === event.target);
    if (!direction || !current) return;
    event.preventDefault();
    const [dr, dc] = direction;
    for (let row = current.row + dr, col = current.col + dc;
        row >= 0 && row < level.rows && col >= 0 && col < level.cols;
        row += dr, col += dc) {
        const next = seats.find(seat => seat.row === row && seat.col === col);
        if (next && !next.element.disabled) {
            next.element.focus();
            return;
        }
    }
});

tray.addEventListener("keydown", event => {
    const direction = arrows[event.key];
    if (!direction) return;
    const visible = [...trayButtons.values()].filter(element => !element.hidden);
    const index = visible.indexOf(event.target);
    if (index < 0) return;
    event.preventDefault();
    visible[index + direction[0] + direction[1]]?.focus();
});

game.addEventListener("keydown", event => {
    if (event.key === "Escape" && selected) {
        event.preventDefault();
        select(selected);
    }
});

returnButton.addEventListener("click", () => returnCharacter(selected, true));

undoButton.addEventListener("click", () => {
    const previous = attempt.history.pop();
    if (!previous) return;
    updateBoard(previous);
    if (undoButton.disabled) checkButton.focus();
    announce("Last move undone.");
});

game.querySelector(".hint").addEventListener("click", () => {
    const { status, solutions } = attempt.puzzle.solve(attempt.state);
    if (status === "impossible") {
        announce("No solution fits these placements. Undo or move a seated character, then try again.", "conflict");
        return;
    }
    if (status === "unknown") {
        announce("The solver could not finish. Try checking your clues.");
        return;
    }
    const missing = level.characters.filter(id => !Object.hasOwn(attempt.state, id));
    const id = missing.includes(selected) ? selected : missing[0];
    if (!id) {
        announce("Everyone is seated. Use Check Solution to finish.");
        return;
    }
    const [row, col] = solutions[0][id];
    hintedSeat = [row, col];
    render();
    announce(`Solver hint: try ${characterLabel(id)} in row ${row + 1}, column ${col + 1}.`);
});

function showResult({ status, clueStatuses: statuses }) {
    showClueStatuses(statuses);
    const messages = {
        incomplete: "Seat everyone before finishing the puzzle.",
        conflict: "Some clues conflict. Move a character and check again.",
        invalid: "This seating arrangement is invalid.",
        solved: levelIndex === levels.length - 1
            ? `You solved ${level.title} and finished all ${levels.length} puzzles!`
            : "You solved it! Everyone is seated and all clues are satisfied.",
    };
    announce(messages[status], status);
}

checkButton.addEventListener("click", async () => {
    const active = attempt;
    const result = active.puzzle.check(active.state);
    active.lastCheck = result;
    hintedSeat = null;
    render();
    if (result.status === "solved" && accountReady) {
        showClueStatuses(result.clueStatuses);
        announce("The clues fit. Verifying and saving your completion…");
        const response = await saveBoard(true);
        if (response?.completion) {
            active.completed = true;
            addCompletion(response.completion);
            renderLevels();
        }
        if (attempt !== active || active.lastCheck !== result) return;
        if (!response?.completion) {
            announce("Your completion could not be saved. Check Solution again after resolving the save message.", "conflict");
            return;
        }
    } else if (result.status === "solved") {
        active.completed = true;
        renderLevels();
    }
    render();
    showResult(result);
});

game.querySelector(".reset").addEventListener("click", () => {
    const started = Object.keys(attempt.state).length > Object.keys(level.fixed).length;
    if (started && !window.confirm("Reset the puzzle and return all movable characters to the tray?")) return;
    attempt.history.length = 0;
    updateBoard(attempt.puzzle.initialState());
    announce("Puzzle reset.");
});

const levelButtons = levels.map((_, index) => {
    const item = document.createElement("li");
    const element = button("level-button");
    element.addEventListener("click", () => mountLevel(index));
    item.append(element);
    levelList.append(item);
    return element;
});

function renderLevels() {
    levelCount.textContent = `Level ${levelIndex + 1} of ${levels.length} · ${level.difficulty}`;
    levelButtons.forEach((element, index) => {
        const current = index === levelIndex;
        const unlocked = index === 0 || attempts[index - 1].completed;
        const status = attempts[index].completed ? " (completed)" : unlocked ? "" : " (locked)";
        element.textContent = `${index + 1}. ${levels[index].title}${status}`;
        element.disabled = !unlocked;
        if (current) element.setAttribute("aria-current", "step");
        else element.removeAttribute("aria-current");
    });
}

nextButton.addEventListener("click", () => mountLevel(levelIndex + 1));

function addCompletion(entry) {
    completionHistory.set(`${entry.level_id}:${entry.level_version}`, entry);
    renderHistory();
}

function renderHistory() {
    const entries = [...completionHistory.values()].sort((a, b) => b.completed_at.localeCompare(a.completed_at));
    historyEmpty.hidden = entries.length > 0;
    historyList.replaceChildren(...entries.map(entry => {
        const item = document.createElement("li");
        const time = document.createElement("time");
        time.dateTime = entry.completed_at;
        time.textContent = dateFormat.format(new Date(entry.completed_at));
        const title = levels.find(level => level.id === entry.level_id)?.title ?? entry.level_id;
        item.append(span(title), time);
        return item;
    }));
}

function saveBoard(check = false) {
    if (!accountReady) return Promise.resolve(null);

    const current = attempt;
    const { id, levelVersion } = level;
    const placements = current.state;
    pendingSaves++;
    signOut.disabled = true;
    saveStatus.textContent = "Saving progress…";
    let outcome = "";

    const save = saveQueue.then(async () => {
        if (current.stale) {
            outcome = "This board changed in another tab. Reload to use the latest save.";
            return null;
        }
        const url = new URL(account.progress + "/", window.location.href);
        const response = await fetch(new URL(encodeURIComponent(id), url), {
            method: "PUT",
            headers: { "Content-Type": "application/json", "X-CSRFToken": account.csrfToken },
            body: JSON.stringify({ levelVersion, placements, revision: current.revision, check }),
            keepalive: true,
        });
        if (response.status === 409) {
            current.stale = true;
            outcome = "This board changed in another tab. Reload to use the latest save.";
            return null;
        }
        if (!response.ok) {
            outcome = response.status === 401 || response.status === 400
                ? "Progress could not be saved. Reload or sign in again."
                : "Progress could not be saved. Try another move or check again.";
            return null;
        }
        const result = await response.json();
        current.revision = result.revision;
        return result;
    }).catch(() => {
        outcome = "Progress could not be saved. Try another move or check again.";
        return null;
    }).finally(() => {
        pendingSaves--;
        if (pendingSaves === 0) {
            signOut.disabled = false;
            saveStatus.textContent = outcome || "Progress saved";
        }
    });
    saveQueue = save;
    return save;
}

async function start() {
    let startIndex = 0;
    if (account?.signedIn) {
        try {
            const response = await fetch(account.progress, { cache: "no-store" });
            if (!response.ok) throw new Error("Progress unavailable");
            const { boards, recent, history } = await response.json();
            for (const entry of history) {
                completionHistory.set(`${entry.level_id}:${entry.level_version}`, entry);
                const index = levels.findIndex(level =>
                    level.id === entry.level_id && level.levelVersion === entry.level_version);
                if (index !== -1) attempts[index].completed = true;
            }
            const unfinished = attempts.findIndex(attempt => !attempt.completed);
            startIndex = unfinished === -1 ? levels.length - 1 : unfinished;
            for (const [index, level] of levels.entries()) {
                const draft = boards[level.id];
                const target = attempts[index];
                if (!draft) continue;
                target.revision = draft.revision;
                const result = target.puzzle.check(draft.placements);
                if (result.status === "invalid") continue;
                target.state = draft.placements;
                if (target.completed && result.status === "solved") target.lastCheck = result;
            }
            const resume = recent.map(id => levels.findIndex(level => level.id === id))
                .find(index => index >= 0 && index <= startIndex && !attempts[index].lastCheck);
            if (resume !== undefined) startIndex = resume;
            renderHistory();
            accountReady = true;
            saveStatus.textContent = "Account progress loaded. Moves save automatically.";
        } catch {
            saveStatus.textContent = "Saved progress could not be loaded. This attempt is temporary until you reload.";
        }
    }
    mountLevel(startIndex, false);
    game.hidden = false;
}

start();
