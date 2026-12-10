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

function showProgress() {
    const levels = document.querySelectorAll("[data-level]");
    const history = document.getElementById("results");
    history.replaceChildren();
    const profile = sudokuProgress.activeProfile();
    const signedIn = profile !== null;
    profileForm.hidden = signedIn;
    signOut.hidden = !signedIn;
    signedInStatus.hidden = !signedIn;
    signedInStatus.textContent = signedIn ? `Signed in as Player ${profile.toUpperCase()}` : "";
    document.getElementById("levels").hidden = !signedIn;
    document.getElementById("history").hidden = !signedIn;
    const start = document.getElementById("start");
    start.setAttribute("href", "#demo-sign-in");
    notice.hidden = true;
    if (!signedIn) return;

    const results = sudokuProgress.results();
    let next = null;

    for (const entry of levels) {
        const level = Number(entry.dataset.level);
        const link = entry.querySelector("a");
        const locked = entry.querySelector(".locked");
        const unlocked = sudokuProgress.canPlay(level);
        link.hidden = !unlocked;
        if (locked) locked.hidden = unlocked;
        const result = results[level];
        entry.querySelector(".result").textContent = result ? " · Completed" : "";
        if (result) {
            const record = document.createElement("li");
            const minutes = Math.floor(result.seconds / 60);
            const seconds = String(result.seconds % 60).padStart(2, "0");
            record.textContent = `${link.textContent} · ${minutes}:${seconds}`;
            history.append(record);
        } else if (unlocked && !next) {
            next = link;
        }
    }

    start.href = (next || levels[levels.length - 1].querySelector("a")).href;
    document.getElementById("empty-history").hidden = history.childElementCount > 0;

    if (!sudokuProgress.storageAvailable()) {
        notice.textContent = "This browser blocked local storage. Enable it to save progress and unlock levels.";
        notice.hidden = false;
    }
}

window.addEventListener("pageshow", showProgress);
showProgress();
