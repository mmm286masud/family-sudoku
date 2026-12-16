import { fetchJson } from "./timed-fetch.mjs";
import { validateLevel } from "./validate-level.mjs";
import { readProgress, writeProgress, guestKey, accountKey } from "./progress.mjs";
import { createSoundEffects } from "./sound.mjs";
import { planHint } from "./hints.mjs";
import { furniture, structuralBlockers } from "./board-objects.mjs";
import { tileKey } from "./board-topology.mjs";
import { characters, levels } from "./levels.mjs";
import { createPuzzle } from "./engine.mjs";

if (!Array.isArray(levels) || levels.length !== 30) throw new Error("Incomplete puzzle catalog");
levels.forEach(validateLevel);

const game = document.querySelector(".game");
const welcome = document.querySelector(".welcome");
const welcomeTitle = document.querySelector("#welcome-title");
const homeLevels = welcome.querySelector(".home-levels");
const homeProgress = welcome.querySelector(".campaign-progress");
const playButton = welcome.querySelector(".play");
const skipTutorial = welcome.querySelector(".skip-tutorial");
const levelNav = game.querySelector(".level-nav");
const levelPanel = game.querySelector(".level-panel");
const levelTip = game.querySelector(".level-tip");
const winActions = game.querySelector(".win-actions");
const board = game.querySelector(".board");
const boardFrame = game.querySelector(".board-frame");
const seatCount = game.querySelector(".seat-count");
const tray = game.querySelector(".tray");
const trayPanel = game.querySelector(".tray-panel");
const trayEmpty = game.querySelector(".tray-empty");
const returnButton = game.querySelector(".return");
const feedback = game.querySelector(".feedback");
const clueList = game.querySelector(".clue-list");
const nextButton = game.querySelector(".next");
const undoButton = game.querySelector(".undo");
const skipLevelButton = game.querySelector(".skip-level");
const checkButton = game.querySelector(".check");
const levelCount = game.querySelector(".level-count");
const chapterList = game.querySelector(".level-chapters");
const trayTitle = document.querySelector("#tray-title");
const levelTitle = document.querySelector("#level-title");
const accountConfig = document.querySelector("#kazudoku-account");
const account = accountConfig ? JSON.parse(accountConfig.textContent) : null;
const portraitBase = document.querySelector('meta[name="kazudoku-portraits"]')?.content;
const saveStatus = document.querySelector(".save-status");
const localStatus = document.querySelector(".local-save-status");
const clearGuest = document.querySelector(".clear-guest");
const importGuest = document.querySelector(".import-guest");
const retrySave = document.querySelector(".retry-save");
const pending = new Map();
const signOut = document.querySelector(".account-bar form button");
const historyList = document.querySelector(".history-list");
const historyEmpty = document.querySelector(".history-empty");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const completionHistory = new Map();

const sound = createSoundEffects();
const soundToggle = document.querySelector(".sound-toggle");

soundToggle.hidden = !sound.available;
soundToggle.addEventListener("click", async () => {
    if (soundToggle.getAttribute("aria-disabled") === "true") return;
    soundToggle.setAttribute("aria-disabled", "true");
    const wasEnabled = soundToggle.getAttribute("aria-pressed") === "true";
    const enabled = await sound.setEnabled(!wasEnabled);
    soundToggle.setAttribute("aria-pressed", String(enabled));
    soundToggle.removeAttribute("aria-disabled");
    if (!wasEnabled && !enabled) localStatus.textContent = "Sound effects are unavailable.";
});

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

const chapters = [
    { title: "First gatherings", first: 1, last: 7 },
    { title: "Around the house", first: 8, last: 15 },
    { title: "Family visits", first: 16, last: 25 },
    { title: "Evening together", first: 26, last: levels.length },
];
const entryIndex = levels.findIndex(level => level.id === "around-the-corner");
const onboardingTips = {
    "first-family-gathering": "Start with a locked portrait. Look for an empty seat that shares an edge with it.",
    "a-room-for-everyone": "A fixed object takes up its whole tile. Use it as a landmark when a clue names it.",
    "around-the-pillar": "The pillar takes up a tile and is never named in a clue. Work from the other landmarks.",
};
let resumeIndex = 0;
let levelIndex;
let level;
let attempt;
let selected;
let hintedSeat;
let hintedClue;
let hintPlan;
let hintStep = 0;
const skippedLevels = new Set();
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
    image.src = new URL(folder + characters[id].portrait, document.baseURI);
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
    feedback.classList.remove("celebrate");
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
    clearHint();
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
    clearHint();
    showClueStatuses();
    render();
    if (!account?.signedIn) storeGuest();
    else if (accountReady) saveBoard();
}

function placeCharacter(id, tile, occupant) {
    if (occupant === id) return;
    const focusLeavesTray = document.activeElement === trayButtons.get(id);
    const result = attempt.puzzle.place(attempt.state, id, tile);
    if (!result.ok) {
        announce(occupant ? `${characterLabel(occupant)} is already in that seat.` : "Choose another seat.");
        return;
    }
    attempt.history.push(attempt.state);
    updateBoard(result.state);
    if (focusLeavesTray) seats.find(seat => seat.row === tile[0] && seat.col === tile[1])?.element.focus();
    announce(`${characterLabel(id)} is seated.`);
    sound.play("place");
}

function returnCharacter(id, focus = false) {
    const result = attempt.puzzle.remove(attempt.state, id);
    if (!result.ok) return;
    attempt.history.push(attempt.state);
    updateBoard(result.state);
    if (focus) trayButtons.get(id).focus();
    announce(`${characterLabel(id)} returned to the tray.`);
    sound.play("return");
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

function objectTile({ kind, label, type }, row, col) {
    const tile = document.createElement("div");
    tile.className = `board-cell obstacle obstacle-${type}`;
    const state = type === "object" ? "Fixed object" : "Blocked";
    const image = document.createElement("img");
    tile.setAttribute("role", "img");
    tile.setAttribute("aria-label", `${label}, ${state.toLowerCase()}, row ${row + 1}, column ${col + 1}`);
    image.src = new URL(`./art/${kind}.png`, import.meta.url);
    image.alt = "";
    image.draggable = false;
    tile.append(image, span(label, "obstacle-label"), span(state, "obstacle-state"));
    tile.addEventListener("click", () => {
        announce(`${label} blocks this tile. Choose an empty seat.`);
    });
    return tile;
}

function clueText({ type, a, b }, objects) {
    function label(endpoint) {
        if (typeof endpoint === "string") return characterLabel(endpoint);
        if (endpoint.kind === "character") return characterLabel(endpoint.id);
        return `the ${objects.get(endpoint.id).label.toLowerCase()}`;
    }
    const subject = label(a);
    const verb = a.kind === "object" ? "is" : "sits";
    const text = type === "not_adjacent"
        ? `${subject} cannot ${a.kind === "object" ? "be" : "sit"} next to ${label(b)}.`
        : `${subject} ${verb} ${relationship[type]} ${label(b)}.`;
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function focusLevel() {
    trayTitle.focus({ preventScroll: true });
    game.scrollIntoView({ block: "start" });
}

function mountLevel(index, focus = true) {
    if (index === levelIndex) {
        document.title = `Kazudoku | ${level.title}`;
        if (focus) focusLevel();
        return;
    }
    if (attempt) attempt.history.length = 0;
    clearDrag();
    levelIndex = index;
    level = levels[index];
    attempt = attempts[index];
    selected = null;
    clearHint();

    levelTitle.textContent = level.title;
    document.title = `Kazudoku | ${level.title}`;
    board.replaceChildren();
    tray.replaceChildren();
    clueList.replaceChildren();
    const objects = new Map((level.objects ?? []).map(item =>
        [item.id, { ...item, type: "object", label: item.label ?? furniture[item.kind] }]));
    const obstacles = new Map([...objects.values()].map(item => [tileKey(item.at), item]));
    for (const item of level.blockers ?? []) {
        obstacles.set(tileKey(item.at), { ...item, type: "blocker", label: item.label ?? structuralBlockers[item.kind] });
    }
    seats = [];
    for (const [row, col] of level.tiles) {
        const obstacle = obstacles.get(tileKey([row, col]));
        const element = obstacle ? objectTile(obstacle, row, col) : button("board-cell seat");
        element.style.gridRow = row + 1;
        element.style.gridColumn = col + 1;
        if (!obstacle) {
            element.addEventListener("click", () => useSeat([row, col], element.dataset.occupant));
            enableDrag(element, () => element.dataset.occupant, true);
            seats.push({ element, row, col });
        }
        board.append(element);
    }
    boardFrame.style.setProperty("--cols", level.cols);
    levelTip.textContent = onboardingTips[level.id] ?? "";
    levelTip.hidden = !levelTip.textContent;

    trayButtons = new Map(level.characters.filter(id => !Object.hasOwn(level.fixed, id)).map(id => {
        const element = button("portrait");
        element.append(portrait(id), span(characterLabel(id)));
        element.addEventListener("click", () => select(id));
        element.draggable = true;
        enableDrag(element, () => id, false);
        tray.append(element);
        return [id, element];
    }));

    clueStatuses = level.clues.map((clue, index) => {
        const item = document.createElement("li");
        const status = span("", "clue-status");
        status.hidden = true;
        const text = clueText(clue, objects);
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
    if (focus) focusLevel();
}

function render() {
    board.dataset.aiming = String(selected !== null);
    const placed = Object.keys(attempt.state).length;
    seatCount.textContent = level.schemaVersion === 2
        ? `${placed} of ${seats.length} seats filled`
        : `${placed} of ${level.characters.length} characters seated`;
    const occupants = new Map(Object.entries(attempt.state).map(([id, tile]) => [tile.join(","), id]));
    for (const { element, row, col } of seats) {
        const id = occupants.get(`${row},${col}`);
        const locked = Boolean(id && Object.hasOwn(level.fixed, id));
        const occupantChanged = element.dataset.occupant !== (id ?? "");
        element.dataset.occupant = id ?? "";
        element.dataset.empty = String(!id);
        element.toggleAttribute("data-hint-seat", !id && row === hintedSeat?.[0] && col === hintedSeat?.[1]);
        element.disabled = locked;
        element.draggable = Boolean(id && !locked);
        if (id && !locked) element.setAttribute("aria-pressed", String(id === selected));
        else element.removeAttribute("aria-pressed");

        if (!occupantChanged) continue;
        const coordinate = `row ${row + 1}, column ${col + 1}`;
        const description = id ? characterLabel(id) : "Empty seat";
        if (locked) {
            // Disabled seats have a text name and a separately announced coordinate.
            const position = span(coordinate);
            position.id = `locked-seat-${row}-${col}`;
            position.hidden = true;
            element.removeAttribute("aria-label");
            element.setAttribute("aria-describedby", position.id);
            element.replaceChildren(portrait(id), span(characterLabel(id)), span(" Locked", "lock-label"), position);
        } else if (id) {
            element.setAttribute("aria-label", `${description}, ${coordinate}`);
            element.replaceChildren(portrait(id), span(description));
        } else {
            element.setAttribute("aria-label", `${description}, ${coordinate}`);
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
    winActions.hidden = !attempt.completed || attempt.lastCheck?.status !== "solved";
    nextButton.hidden = levelIndex === levels.length - 1;
    undoButton.disabled = attempt.history.length === 0;
    skipLevelButton.hidden = Boolean(account?.signedIn) || !winActions.hidden ||
        levelIndex === levels.length - 1;
    clueStatuses.forEach((element, index) => {
        element.parentElement.toggleAttribute("data-hint-clue", index === hintedClue);
    });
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

function clearHint() {
    hintPlan = null;
    hintStep = 0;
    hintedClue = null;
    hintedSeat = null;
}

function seatLabel([row, col]) {
    return `row ${row + 1}, column ${col + 1}`;
}

function hintClue(index) {
    return `Clue ${index + 1}: ${clueStatuses[index].previousElementSibling.textContent}`;
}

game.querySelector(".hint").addEventListener("click", () => {
    hintPlan ??= planHint(level, attempt.puzzle, attempt.state, selected);
    const { kind, clueIndex, exclusionClueIndex, character, excluded, tile } = hintPlan;
    hintedClue = clueIndex;
    if (kind !== "steps") {
        const messages = {
            conflict: `${clueIndex === undefined ? "" : hintClue(clueIndex) + " "}These placements conflict. Try Undo or move a character.`,
            impossible: "No solution fits these placements. Undo or move a seated character and try again.",
            invalid: "The board contains an invalid placement. Try Undo or Reset.",
            unknown: "The solver reached its search limit. Use the written clues to keep playing.",
            solved: "This arrangement satisfies all the clues. Select Check Solution to finish.",
        };
        render();
        announce(messages[kind], kind === "conflict" || kind === "impossible" ? "conflict" : "");
        return;
    }

    hintStep = Math.min(hintStep + 1, 3);
    const name = characterLabel(character);
    if (hintStep === 1) {
        const focus = clueIndex === undefined
            ? `Compare the empty seats available to ${name}.`
            : `Start with ${name}. ${hintClue(clueIndex)}`;
        announce(`Hint 1 of 3. ${focus} Select Hint again for an elimination.`);
    } else if (hintStep === 2) {
        if (exclusionClueIndex !== undefined) hintedClue = exclusionClueIndex;
        const reason = exclusionClueIndex === undefined
            ? "The remaining clues leave no solution with that placement."
            : `That seat breaks clue ${exclusionClueIndex + 1}.`;
        const explanation = excluded
            ? `Rule out ${seatLabel(excluded)} for ${name}. ${reason}`
            : `For ${name}, consider empty seats only and check each against the written clues.`;
        announce(`Hint 2 of 3. ${explanation} Select Hint again to see one compatible seat.`);
    } else {
        hintedSeat = tile;
        announce(`Hint 3 of 3. ${name} can sit in ${seatLabel(tile)}. The seat is highlighted.`);
    }
    render();
});

function showResult({ status, clueStatuses: statuses }) {
    showClueStatuses(statuses);
    const messages = {
        incomplete: statuses.includes("conflict")
            ? "Some clues already conflict. You can fix those moves before seating everyone."
            : "Seat everyone before finishing the puzzle.",
        conflict: "Some clues conflict. Move a character and check again.",
        invalid: "This seating arrangement is invalid.",
        solved: attempts.every(entry => entry.completed)
            ? `You solved ${level.title} and finished all ${levels.length} puzzles!`
            : levelIndex === levels.length - 1
                ? "You solved the final room! Return home to replay or solve any skipped puzzles."
                : "You solved it! Everyone is seated and all clues are satisfied.",
    };
    announce(messages[status], status);
}

checkButton.addEventListener("click", async () => {
    const active = attempt;
    const alreadyCelebrated = active.completed && active.lastCheck?.status === "solved";
    const result = active.puzzle.check(active.state);
    if (result.status === "solved" && account?.signedIn && !accountReady) {
        announce("Sign in again or reload to verify and save this board.", "conflict");
        return;
    }
    active.lastCheck = result;
    clearHint();
    render();
    if (result.status === "solved" && accountReady) {
        showClueStatuses(result.clueStatuses);
        announce("The clues fit. Verifying and saving your completion…");
        const response = await saveBoard(true);
        if (response?.completion) {
            active.completed = true;
            addCompletion(response.completion);
            if (welcome.hidden) renderLevels();
            else showHome(false);
        }
        if (attempt !== active || active.lastCheck !== result) return;
        if (!response?.completion) {
            announce("Your completion could not be saved. Check Solution again after resolving the save message.", "conflict");
            return;
        }
    } else if (result.status === "solved") {
        active.completed = true;
        renderLevels();
        if (!account?.signedIn) storeGuest();
    }
    render();
    showResult(result);
    if (result.status === "solved" && !alreadyCelebrated) {
        feedback.classList.add("celebrate");
        sound.play("solved");
    }
});

game.querySelector(".reset").addEventListener("click", () => {
    const started = Object.keys(attempt.state).length > Object.keys(level.fixed).length;
    if (started && !window.confirm("Reset the puzzle and return all movable characters to the tray?")) return;
    attempt.history.length = 0;
    updateBoard(attempt.puzzle.initialState());
    announce("Puzzle reset.");
});

const levelButtons = [];
const chapterPanels = chapters.map(({ title, first, last }) => {
    const group = document.createElement("details");
    group.className = "level-chapter";
    const summary = document.createElement("summary");
    summary.append(span(title), span(`${first}–${last}`, "chapter-range"));
    const list = document.createElement("ol");
    list.className = "level-list";
    list.start = first;
    levels.slice(first - 1, last).forEach((_, offset) => {
        const index = first + offset - 1;
        const item = document.createElement("li");
        const element = button("level-button");
        element.addEventListener("click", () => openLevel(index));
        item.append(element);
        list.append(item);
        levelButtons[index] = element;
    });
    group.append(summary, list);
    chapterList.append(group);
    return group;
});

function chapterIndex(index) {
    return chapters.findIndex(({ first, last }) => index + 1 >= first && index + 1 <= last);
}

function canPlay(index) {
    return index >= 0 && index < levels.length &&
        (index === 0 || index === entryIndex || attempts[index].completed ||
            attempts[index - 1].completed || skippedLevels.has(index - 1));
}

function renderLevels() {
    if (level) {
        const chapter = chapters[chapterIndex(levelIndex)].title;
        levelCount.textContent = `Level ${levelIndex + 1} of ${levels.length} · ${level.difficulty} · ${chapter}`;
    }
    levelButtons.forEach((element, index) => {
        const current = !game.hidden && index === levelIndex;
        const unlocked = canPlay(index);
        const status = attempts[index].completed ? " (completed)"
            : skippedLevels.has(index) ? " (skipped)" : unlocked ? "" : " (locked)";
        element.textContent = `${index + 1}. ${levels[index].title}${status}`;
        element.disabled = !unlocked;
        if (current) element.setAttribute("aria-current", "step");
        else element.removeAttribute("aria-current");
    });
}

function openLevel(index) {
    if (!canPlay(index)) return;
    welcome.hidden = true;
    game.hidden = false;
    levelPanel.insertBefore(levelNav, levelPanel.querySelector(".home-button"));
    resumeIndex = index;
    mountLevel(index, false);
    chapterPanels[chapterIndex(index)].open = true;
    renderLevels();
    if (!account?.signedIn) storeGuest();
    focusLevel();
}

function showHome(focus = true) {
    if (attempt) {
        clearHint();
        render();
        if (!attempt.lastCheck) announce("");
    }
    if (attempt?.lastCheck?.status === "solved" && attempt.completed && canPlay(levelIndex + 1)) {
        resumeIndex = levelIndex + 1;
    }
    game.hidden = true;
    welcome.hidden = false;
    homeLevels.append(levelNav);
    const completed = attempts.filter(entry => entry.completed).length;
    homeProgress.textContent = `${completed} of ${levels.length} puzzles completed`;
    const started = resumeIndex > 0 || completed > 0 || attempts[0].revision > 0 ||
        Object.keys(attempts[0].state).length > Object.keys(levels[0].fixed).length;
    playButton.textContent = started ? `Continue: ${levels[resumeIndex].title}` : "Play tutorial";
    skipTutorial.hidden = started || entryIndex < 0;
    document.title = "Kazudoku";
    renderLevels();
    if (focus) welcomeTitle.focus();
    if (focus && !account?.signedIn) storeGuest();
}

playButton.addEventListener("click", () => openLevel(resumeIndex));
skipTutorial.addEventListener("click", () => openLevel(entryIndex));
game.querySelector(".home-button").addEventListener("click", () => showHome());
game.querySelector(".win-home").addEventListener("click", () => showHome());
nextButton.addEventListener("click", () => openLevel(levelIndex + 1));
skipLevelButton.addEventListener("click", () => {
    if (account?.signedIn || levelIndex >= levels.length - 1) return;
    const skipped = level;
    if (!attempt.completed) skippedLevels.add(levelIndex);
    openLevel(levelIndex + 1);
    if (skippedLevels.has(levelIndex - 1)) announce(`${skipped.title} skipped. You can return to it from the level picker.`);
});
game.querySelector(".replay").addEventListener("click", () => {
    attempt.history.length = 0;
    updateBoard(attempt.puzzle.initialState());
    announce("Puzzle ready to replay.");
    focusLevel();
});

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

let guest = readProgress(guestKey);
const outboxKey = account?.signedIn ? accountKey(account.saveScope) : null;
let outbox = outboxKey ? readProgress(outboxKey) : null;

function validDraft(draft, index) {
    return draft && draft.id === levels[index].id && draft.levelVersion === levels[index].levelVersion &&
        attempts[index].puzzle.check(draft.placements).status !== "invalid";
}

function guestDraft({ id, levelVersion }) {
    return guest.data?.boards.find(board => board?.id === id && board.levelVersion === levelVersion);
}

function restoreGuest() {
    if (guest.status === "unavailable") {
        localStatus.textContent = "Browser storage is unavailable. Your moves are temporary.";
        clearGuest.hidden = true;
        return 0;
    }
    if (guest.status === "unreadable") {
        localStatus.textContent = "This browser has an unreadable or older guest save. Clear guest progress to save a new game.";
        return 0;
    }
    localStatus.textContent = "Guest progress saves in this browser.";
    for (const [index, item] of levels.entries()) {
        const draft = guestDraft(item);
        if (!canPlay(index) || !validDraft(draft, index)) continue;
        const target = attempts[index];
        target.state = draft.placements;
        const result = target.puzzle.check(target.state);
        target.completed = draft.completed === true && target.puzzle.check(draft.completion).status === "solved";
        if (target.completed && result.status === "solved") target.lastCheck = result;
        if (draft.skipped === true) skippedLevels.add(index);
    }
    const saved = levels.findIndex(item => item.id === guest.data?.resume);
    return canPlay(saved) ? saved : 0;
}

function storeGuest() {
    if (guest.status === "unreadable" || guest.status === "unavailable") return;
    const boards = levels.flatMap((item, index) => {
        const target = attempts[index];
        const skipped = skippedLevels.has(index);
        const previous = guestDraft(item);
        const completed = target.completed;
        if (!completed && !skipped && index !== resumeIndex && !previous) return [];
        return [{ id: item.id, levelVersion: item.levelVersion, placements: target.state, completed, skipped,
            ...(completed && { completion: previous?.completion ?? target.state }) }];
    });
    const archived = guest.data?.boards.filter(board =>
        typeof board?.id === "string" && Number.isSafeInteger(board.levelVersion) &&
        !levels.some(item => item.id === board.id && item.levelVersion === board.levelVersion)) ?? [];
    const data = { boards: [...boards, ...archived], resume: levels[resumeIndex].id };
    const result = writeProgress(guestKey, data, guest.raw);
    if (result.status === "ready") guest = { ...result, data };
    else localStatus.textContent = result.status === "conflict"
        ? "Guest progress changed in another tab. This tab's new moves are temporary. Reload to use the browser save."
        : "Browser storage is unavailable. Your moves are temporary.";
}

clearGuest.addEventListener("click", () => {
    if (!window.confirm("Clear all Kazudoku guest progress in this browser?")) return;
    const result = writeProgress(guestKey, null);
    if (result.status === "empty") window.location.reload();
    else localStatus.textContent = "Browser storage could not be cleared.";
});

function persistOutbox() {
    if (outbox.status === "unreadable") return;
    const result = writeProgress(outboxKey, { boards: [...pending.values()] }, outbox.raw);
    if (result.status === "ready") outbox = result;
    else localStatus.textContent = "Another tab or browser storage prevented a local recovery copy. Keep this tab open to retry.";
}

function requestProgress(url, options = {}) {
    return fetchJson(url, {
        ...options,
        headers: { ...options.headers, "X-Kazudoku-Account": String(account.saveScope) },
    });
}

function saveBoard(check = false, draft = null) {
    if (!accountReady) return Promise.resolve(null);

    const current = draft ? attempts[levels.findIndex(item => item.id === draft.id)] : attempt;
    const entry = draft ?? { id: level.id, levelVersion: level.levelVersion, placements: current.state, check, revision: current.revision };
    const { id, levelVersion, placements } = entry;
    pending.set(id, entry);
    persistOutbox();
    pendingSaves++;
    signOut.disabled = true;
    retrySave.hidden = true;
    saveStatus.textContent = "Saving progress…";
    let outcome = "";

    const save = saveQueue.then(async () => {
        if (current.stale) {
            outcome = "This board changed in another tab. Retry Account Save to review the conflict.";
            return null;
        }
        entry.revision = current.revision;
        if (pending.get(id) === entry) persistOutbox();
        const url = new URL(account.progress + "/", window.location.href);
        const response = await requestProgress(new URL(encodeURIComponent(id), url), {
            method: "PUT",
            headers: { "Content-Type": "application/json", "X-CSRFToken": account.csrfToken },
            body: JSON.stringify({ levelVersion, placements, revision: entry.revision, check: entry.check }),
            keepalive: true,
        });
        let result;
        if (response.status === 409) {
            const latest = await requestProgress(account.progress, { cache: "no-store" });
            if (!latest.ok) throw new Error("Saved progress unavailable");
            const { boards, history } = latest.data;
            const saved = boards[id];
            const completion = history.find(item => item.level_id === id && item.level_version === levelVersion);
            const same = saved?.placements && Object.keys(saved.placements).length === Object.keys(placements).length &&
                Object.entries(placements).every(([person, tile]) => String(tile) === String(saved.placements[person]));
            if (same && (!entry.check || completion)) result = { revision: saved.revision, completion: entry.check ? completion : null };
            else {
                current.stale = true;
                current.serverRevision = saved?.revision ?? 0;
                outcome = "This board changed in another tab. Retry Account Save to review the conflict.";
                return null;
            }
        } else if (!response.ok) {
            outcome = response.status === 401 || response.status === 400
                ? "Your session or saved version changed. Reload or sign in again to recover your moves."
                : response.status === 503
                    ? "Account storage is temporarily unavailable. Retry Account Save in a moment."
                    : "Account save failed. Retry Account Save when the connection is back.";
            return null;
        } else {
            result = response.data;
        }
        current.revision = result.revision;
        if (pending.get(id) === entry) {
            pending.delete(id);
        } else if (pending.has(id)) {
            pending.get(id).revision = result.revision;
        }
        persistOutbox();
        return result;
    }).catch(() => {
        outcome = "Account save interrupted. Retry Account Save when the connection is back.";
        return null;
    }).finally(() => {
        pendingSaves--;
        if (pendingSaves === 0) {
            signOut.disabled = false;
            retrySave.hidden = pending.size === 0;
            saveStatus.textContent = outcome || (pending.size ? "Some boards still have pending saves." : "Progress saved");
        }
    });
    saveQueue = save;
    return save;
}

retrySave.addEventListener("click", async () => {
    for (const draft of [...pending.values()]) {
        const index = levels.findIndex(item => item.id === draft.id);
        const current = attempts[index];
        if (current.stale) {
            if (!window.confirm(`Replace the newer account board for ${levels[index].title} with the recovery copy from this tab?`)) continue;
            current.revision = current.serverRevision;
            current.stale = false;
        }
        const before = current.state;
        const saved = await saveBoard(draft.check, draft);
        if (!saved) continue;
        if (current.state === before) current.state = draft.placements;
        if (saved.completion) {
            current.completed = true;
            addCompletion(saved.completion);
        }
        if (levelIndex === index) {
            current.lastCheck = saved.completion && current.state === draft.placements ? current.puzzle.check(current.state) : null;
            render();
            if (current.lastCheck) showResult(current.lastCheck);
            else announce("Recovered board saved.");
        }
        renderLevels();
        if (game.hidden) showHome(false);
    }
});

function offerGuestCopy() {
    const index = levels.findIndex(item => item.id === guest.data?.resume);
    if (!canPlay(index)) return;
    const draft = guestDraft(levels[index]);
    if (!validDraft(draft, index) || attempts[index].revision || pending.has(draft.id) ||
        Object.keys(draft.placements).length <= Object.keys(levels[index].fixed).length) return;
    importGuest.hidden = false;
    importGuest.addEventListener("click", () => {
        if (attempts[index].revision || pending.has(draft.id)) {
            importGuest.hidden = true;
            return;
        }
        if (!window.confirm("Copy this guest board to your account? You can use Check Solution to verify it.")) return;
        importGuest.hidden = true;
        openLevel(index);
        updateBoard(draft.placements);
    });
}

async function start() {
    clearGuest.hidden = Boolean(account?.signedIn);
    let startIndex = account?.signedIn ? 0 : restoreGuest();
    if (account?.signedIn) localStatus.textContent = "Account progress saves separately from guest play.";
    if (account?.signedIn) {
        try {
            const response = await requestProgress(account.progress, { cache: "no-store" });
            if (!response.ok) throw new Error("Progress unavailable");
            const { boards, recent, history } = response.data;
            for (const entry of history) {
                completionHistory.set(`${entry.level_id}:${entry.level_version}`, entry);
                const index = levels.findIndex(level =>
                    level.id === entry.level_id && level.levelVersion === entry.level_version);
                if (index !== -1) attempts[index].completed = true;
            }
            for (const [index, level] of levels.entries()) {
                const draft = boards[level.id];
                const target = attempts[index];
                if (!draft) continue;
                target.revision = draft.revision;
                const result = target.puzzle.check(draft.placements);
                if (result.status === "invalid") {
                    localStatus.textContent = "A saved board could not be restored. Your verified history is still available.";
                    continue;
                }
                target.state = draft.placements;
                if (target.completed && result.status === "solved") target.lastCheck = result;
            }
            const continuingCampaign = attempts.slice(1).some(entry => entry.completed) ||
                recent.some(id => id !== levels[0].id);
            const unfinished = attempts.findIndex((entry, index) =>
                !entry.completed && canPlay(index) && (index !== 0 || !continuingCampaign));
            startIndex = unfinished === -1 ? levels.length - 1 : unfinished;
            const resume = recent.map(id => levels.findIndex(level => level.id === id))
                .find(index => canPlay(index) && !attempts[index].lastCheck);
            if (resume !== undefined) startIndex = resume;
            renderHistory();
            accountReady = true;
            if (outbox.status === "unreadable") {
                localStatus.textContent = "An older browser recovery copy could not be restored. Account saves are available.";
            }
            for (const draft of outbox.data?.boards ?? []) {
                const index = levels.findIndex(item => item.id === draft?.id);
                if (!canPlay(index) || !validDraft(draft, index) ||
                    !Number.isSafeInteger(draft.revision) || draft.revision < 0 || typeof draft.check !== "boolean") continue;
                const current = attempts[index];
                pending.set(draft.id, draft);
                if (draft.revision === current.revision) {
                    current.state = draft.placements;
                    current.lastCheck = null;
                    startIndex = index;
                } else {
                    // Retry compares the server board before offering an overwrite.
                    current.revision = draft.revision;
                }
            }
            retrySave.hidden = pending.size === 0;
            offerGuestCopy();
            saveStatus.textContent = pending.size
                ? "Account progress loaded. A browser recovery copy is ready to retry."
                : "Account progress loaded. Moves save automatically.";
        } catch {
            saveStatus.textContent = "Saved progress could not be loaded. This attempt is temporary until you reload.";
        }
    }
    resumeIndex = startIndex;
    chapterPanels[chapterIndex(startIndex)].open = true;
    showHome(false);
}

await start();
