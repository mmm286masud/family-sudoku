import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { createPuzzle } from "../../research-site/kazudoku/engine.mjs";
import { characters, levels } from "../../research-site/kazudoku/levels.mjs";
import { button, seat, skipTo, trackErrors } from "./helpers.mjs";

test("built tutorial supports keyboard play, hints, undo and reload", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("./kazudoku/");
    await expect(page.getByText("Guest progress saves in this browser.")).toBeVisible();
    await button(page, "Play tutorial").press("Enter");
    await expect(page.getByRole("heading", { name: "Character tray" })).toBeFocused();
    for (const step of [1, 2, 3]) {
        await button(page, "Hint").click();
        await expect(page.locator(".feedback")).toContainText("Hint " + step + " of 3");
        await expect(page.locator("[data-hint-seat]")).toHaveCount(step === 3 ? 1 : 0);
    }
    await expect(page.locator(".seat-count")).toContainText("2 of 4");
    await button(page, "Mom").press("Enter");
    const firstSeat = button(page, "Empty seat, row 1, column 2");
    await firstSeat.press("ArrowDown");
    await expect(button(page, "Empty seat, row 2, column 2")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(firstSeat).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(button(page, "Mom, row 1, column 2")).toBeVisible();
    await button(page, "Undo").click();
    await expect(button(page, "Mom")).toBeVisible();
    await seat(page, "Mom", 1, 2);
    await page.reload();
    await button(page, "Continue: First Family Gathering").click();
    await expect(button(page, "Mom, row 1, column 2")).toBeVisible();
    await seat(page, "Son", 2, 2);
    await expect(page.locator(".clue-status:visible")).toHaveCount(0);
    await button(page, "Check Solution").click();
    await expect(page.locator(".feedback")).toHaveAttribute("data-result", "solved");
    await button(page, "Next Level").click();
    await expect(page.locator("#level-title")).toHaveText("Around the Corner");
    expect(errors).toEqual([]);
    await page.goto("./play/");
    await expect(page).toHaveTitle(/Family Sudoku/);
});

test("furniture and pillar render accessibly and reject placement", async ({ page, browserName }) => {
    const errors = trackErrors(page);
    await page.goto("./kazudoku/");
    await skipTo(page, 6);
    await expect(page.locator(".obstacle")).toHaveCount(3);
    await expect(page.locator(".board-cell")).toHaveCount(12);
    for (const width of [320, 375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const boxes = await page.locator(".board-cell").evaluateAll(cells =>
            cells.map(cell => cell.getBoundingClientRect().toJSON()));
        for (const box of boxes) expect(Math.abs(box.width - box.height)).toBeLessThan(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await seat(page, "Dad", 1, 3);
    await button(page, "Check Solution").click();
    await expect(page.locator(".feedback")).toContainText("Some clues already conflict");
    await button(page, "Undo").click();
    await button(page, "Dad").click();
    await page.getByRole("img", { name: /Bookshelf, fixed object/ }).click();
    await expect(page.locator(".feedback")).toContainText("blocks this tile");
    await expect(page.locator(".seat-count")).toHaveText("6 of 9 seats filled");
    await button(page, "Empty seat, row 2, column 2").click();
    if (browserName === "chromium") {
        await button(page, "Mom").dragTo(button(page, "Empty seat, row 1, column 3"));
        await expect(button(page, "Mom, row 1, column 3")).toBeVisible();
    } else {
        await seat(page, "Mom", 1, 3);
    }
    await seat(page, "Older Brother", 3, 3);
    await button(page, "Check Solution").click();
    await expect(page.locator(".feedback")).toHaveAttribute("data-result", "solved");
    await button(page, "Next Level").click();
    const pillar = page.getByRole("img", { name: "Pillar, blocked, row 1, column 2" });
    await expect(pillar).toBeVisible();
    await button(page, "Dad").click();
    await pillar.click();
    await expect(page.locator(".seat-count")).toHaveText("3 of 9 seats filled");
    if (browserName === "chromium") {
        await page.evaluate(axe.source);
        const { violations } = await page.evaluate(() => window.axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        }));
        expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }))).toEqual([]);
    }
    expect(errors).toEqual([]);
});

test("catalog failure offers a reload and missing assets return 404", async ({ page, request }) => {
    expect((await request.get("./kazudoku/nonexistent.mjs")).status()).toBe(404);
    const catalog = "**/levels.json";
    await page.route(catalog, route => route.fulfill({ json: { invalid: true } }));
    await page.goto("./kazudoku/index.html");
    await expect(page.getByText(/couldn’t load the puzzles/)).toBeVisible();
    await page.unroute(catalog);
    await button(page, "Reload Kazudoku").click();
    await expect(button(page, "Play tutorial")).toBeVisible();

    const oldSave = JSON.stringify({ version: 0, boards: [] });
    await page.evaluate(save => localStorage.setItem("kazudoku:guest", save), oldSave);
    await page.reload();
    await expect(page.getByText(/unreadable or older guest save/)).toBeVisible();
    await button(page, "Play tutorial").click();
    expect(await page.evaluate(() => localStorage.getItem("kazudoku:guest"))).toBe(oldSave);
});

test("Chromium guest can solve all 30 boards through the UI", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Full-campaign traversal runs once in Chromium");
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await page.goto("./kazudoku/");
    await button(page, "Play tutorial").click();
    for (const [index, level] of levels.entries()) {
        await test.step(level.title, async () => {
            await expect(page.locator("#level-title")).toHaveText(level.title);
            const { solutions } = createPuzzle(level).solve();
            for (const [id, [row, col]] of Object.entries(solutions[0])) {
                if (!Object.hasOwn(level.fixed, id)) {
                    await seat(page, characters[id].label, row + 1, col + 1);
                }
            }
            await button(page, "Check Solution").click();
            await expect(page.locator(".feedback")).toHaveAttribute("data-result", "solved");
            if (index < levels.length - 1) await button(page, "Next Level").click();
        });
    }
    await expect(button(page, "Skip Level")).toBeHidden();
    await button(page, "Return Home").click();
    await expect(page.locator(".campaign-progress")).toHaveText("30 of 30 puzzles completed");
    await page.reload();
    await expect(page.locator(".campaign-progress")).toHaveText("30 of 30 puzzles completed");
    expect(errors).toEqual([]);
});
