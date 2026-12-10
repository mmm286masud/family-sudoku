function showProgress() {
    const levels = document.querySelectorAll("[data-level]");
    const history = document.getElementById("results");
    history.replaceChildren();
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

    const start = document.getElementById("start");
    start.href = (next || levels[levels.length - 1].querySelector("a")).href;
    document.getElementById("empty-history").hidden = history.childElementCount > 0;

    const notice = document.getElementById("storage-message");
    if (!sudokuProgress.storageAvailable()) {
        notice.textContent = "This browser blocked local storage. Enable it to save progress and unlock levels.";
        notice.hidden = false;
    }
}

window.addEventListener("pageshow", showProgress);
showProgress();
