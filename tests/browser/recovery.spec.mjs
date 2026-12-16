import { expect, test } from "@playwright/test";
import { button, seat } from "./helpers.mjs";

test("guest play works in memory when browser storage is unavailable", async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
            get() { throw new DOMException("Storage blocked", "SecurityError"); },
        });
    });
    await page.goto("./kazudoku/");
    await expect(page.getByText("Browser storage is unavailable. Your moves are temporary.")).toBeVisible();
    await expect(button(page, "Clear guest progress")).toBeHidden();
    await button(page, "Play tutorial").click();
    await seat(page, "Mom", 1, 2);
    await seat(page, "Son", 2, 2);
    await button(page, "Check Solution").click();
    await expect(button(page, "Next Level")).toBeVisible();
});

test("saving a current board preserves a different revision in the same browser", async ({ page }) => {
    const legacy = {
        id: "first-family-gathering", levelVersion: 99,
        placements: { dad: [0, 0], grandma: [0, 2], mom: [1, 1] },
    };
    await page.goto("./kazudoku/");
    await page.evaluate(board => localStorage.setItem("kazudoku:guest", JSON.stringify({
        version: 1, resume: board.id, boards: [board],
    })), legacy);
    await page.reload();
    await button(page, "Play tutorial").click();
    await expect(button(page, "Mom")).toBeVisible();
    await seat(page, "Mom", 1, 2);
    await page.reload();
    await button(page, "Continue: First Family Gathering").click();
    await expect(button(page, "Mom, row 1, column 2")).toBeVisible();
    const boards = await page.evaluate(() => JSON.parse(localStorage.getItem("kazudoku:guest")).boards);
    expect(boards).toContainEqual(legacy);
    expect(boards.find(board => board.levelVersion === 1).placements.mom).toEqual([0, 1]);
});
