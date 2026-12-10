const profileForm = document.getElementById("profile-form");
const profileSelect = document.getElementById("profile");
const signOut = document.getElementById("sign-out");
const signedInStatus = document.getElementById("signed-in-status");
const notice = document.getElementById("storage-message");

profileForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!sudokuProgress.signIn(profileSelect.value)) {
        notice.textContent = "This browser blocked session storage. Enable it to use a demo profile.";
        notice.hidden = false;
        return;
    }
    showProgress();
    document.getElementById("start").focus();
});

signOut.addEventListener("click", () => {
    sudokuProgress.signOut();
    showProgress();
    profileSelect.focus();
});

const settingsForm = document.getElementById("settings-form");
const displayName = document.getElementById("display-name");
const settingsMessage = document.getElementById("settings-message");

settingsForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!sudokuProgress.updateName(displayName.value)) {
        settingsMessage.textContent = "Enter a display name and allow browser storage to save it.";
        return;
    }
    showProgress();
    settingsMessage.textContent = "Display name updated successfully.";
});

function formatTime(seconds) {
    return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
        String(seconds % 60).padStart(2, "0");
}

function renderHistory(labels) {
    const records = sudokuProgress.records();
    const body = document.getElementById("results");
    body.replaceChildren();
    for (const record of records) {
        const row = body.insertRow();
        const date = record.date ? record.date.slice(0, 19).replace("T", " ") : "—";
        for (const value of [labels.get(record.level), formatTime(record.seconds), "Completed", date]) {
            row.insertCell().textContent = value;
        }
        row.cells[2].classList.add("completed");
    }
    document.getElementById("empty-history").hidden = records.length !== 0;
    document.getElementById("history-table").hidden = records.length === 0;
    document.getElementById("game-count").textContent = records.length;
    document.getElementById("best-time").textContent = records.length
        ? formatTime(Math.min(...records.map(record => record.seconds))) : "--:--";
}

function showProgress() {
    const levels = document.querySelectorAll("[data-level]");
    document.getElementById("results").replaceChildren();
    const profile = sudokuProgress.activeProfile();
    const signedIn = profile !== null;
    profileForm.hidden = signedIn;
    signOut.hidden = !signedIn;
    signedInStatus.hidden = !signedIn;
    const name = sudokuProgress.displayName();
    signedInStatus.textContent = signedIn ? `Signed in as ${name}` : "";
    document.getElementById("welcome").textContent = signedIn ? `Welcome, ${name}!` : "";
    displayName.value = name;
    settingsMessage.textContent = "";
    document.getElementById("dashboard").hidden = !signedIn;
    document.getElementById("settings").hidden = !signedIn;
    document.getElementById("history").hidden = !signedIn;
    const start = document.getElementById("start");
    start.setAttribute("href", "#demo-sign-in");
    notice.hidden = true;
    if (!signedIn) return;

    const results = sudokuProgress.results();
    let next = null;
    const labels = new Map();

    for (const entry of levels) {
        const level = Number(entry.dataset.level);
        const link = entry.querySelector("a");
        const locked = entry.querySelector(".locked");
        const unlocked = sudokuProgress.canPlay(level);
        link.hidden = !unlocked;
        if (locked) locked.hidden = unlocked;
        const result = results[level];
        entry.querySelector(".result").textContent = result ? " · Completed" : "";
        labels.set(level, link.textContent.split(" · ").at(-1));
        if (!result && unlocked && !next) {
            next = link;
        }
    }

    start.href = (next || levels[levels.length - 1].querySelector("a")).href;
    document.getElementById("continue-playing").href = start.href;
    renderHistory(labels);

    if (!sudokuProgress.storageAvailable()) {
        notice.textContent = "This browser blocked local storage. Enable it to save progress and unlock levels.";
        notice.hidden = false;
    }
}

window.addEventListener("pageshow", showProgress);
showProgress();
