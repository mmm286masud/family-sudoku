import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { button, seat } from "./helpers.mjs";

async function account(page, name) {
    const email = randomUUID() + "@example.test";
    const password = randomUUID();
    await page.goto("/kazudoku/");
    await page.getByRole("link", { name: "Create an account" }).click();
    await page.getByLabel("Display Name").fill(name);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await button(page, "Create Account").click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await button(page, "Sign In").click();
    await expect(page.locator(".save-status")).toContainText("Account progress loaded");
}

test("Flask guest and verified account progress stay independent", async ({ page, browser }) => {
    await account(page, "First test player");
    await button(page, "Play tutorial").click();
    await expect(button(page, "Skip Level")).toBeHidden();

    const saveURL = "**/kazudoku/api/progress/first-family-gathering";
    await page.route(saveURL, route => route.abort(), { times: 1 });
    await seat(page, "Mom", 1, 2);
    await expect(button(page, "Retry account save")).toBeVisible();
    await page.reload();
    await button(page, "Continue: First Family Gathering").click();
    await expect(button(page, "Mom, row 1, column 2")).toBeVisible();
    await button(page, "Retry account save").click();
    await expect(page.locator(".save-status")).toHaveText("Progress saved");

    const stale = await page.context().newPage();
    await stale.goto("/kazudoku/");
    await button(stale, "Continue: First Family Gathering").click();
    await seat(page, "Son", 2, 2);
    await button(page, "Check Solution").click();
    await expect(button(page, "Next Level")).toBeVisible();
    await page.getByText("Completion history", { exact: true }).click();
    await expect(page.locator(".history-list")).toContainText("First Family Gathering");

    stale.once("dialog", dialog => dialog.accept());
    await button(stale, "Reset").click();
    await expect(stale.locator(".save-status")).toContainText("another tab");
    await stale.close();
    await page.getByRole("link", { name: "Account dashboard" }).click();
    await expect(page.getByText("First gatherings · 1 of 7 complete")).toBeVisible();

    const other = await browser.newPage();
    try {
        await account(other, "Second test player");
        await expect(other.locator(".history-list li")).toHaveCount(0);
        await button(other, "Play tutorial").click();
        await expect(button(other, "Mom")).toBeVisible();
        await expect(button(other, "3. Family Reunion (locked)")).toBeDisabled();
    } finally {
        await other.close();
    }

    await page.goto("/play");
    await expect(page).toHaveTitle(/Family Sudoku/);
    await page.goto("/kazudoku/");
    await button(page, "Sign out").click();
    await expect(page.getByText("Playing as a guest")).toBeVisible();
    await expect(page.locator(".campaign-progress")).toHaveText("0 of 30 puzzles completed");
    expect((await page.request.get("/kazudoku/api/progress")).status()).toBe(401);
    await page.goto("/play");
    await expect(page).toHaveURL(/\/login$/);
});
