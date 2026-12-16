const startup = document.querySelector(".startup");
const message = startup.querySelector(".startup-message");
const retry = startup.querySelector(".startup-retry");
retry.hidden = true;

try {
    await import("./tutorial.mjs");
    startup.hidden = true;
} catch {
    message.textContent = "Kazudoku couldn’t load the puzzles. Try reloading the game.";
    retry.hidden = false;
}
