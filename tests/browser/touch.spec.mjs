import { expect, test } from "@playwright/test";
import { button } from "./helpers.mjs";

test("mobile tap-to-place and guest resume work with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./kazudoku/");
    await button(page, "Play tutorial").tap();
    await button(page, "Mom").tap();
    await button(page, "Empty seat, row 1, column 2").tap();
    await button(page, "Son").tap();
    await button(page, "Empty seat, row 2, column 2").tap();
    await button(page, "Check Solution").tap();
    const feedback = page.locator(".feedback");
    await expect(feedback).toHaveAttribute("data-result", "solved");
    await expect(feedback).toHaveCSS("animation-name", "none");
    await button(page, "Next Level").tap();
    await page.reload();
    await button(page, "Continue: Around the Corner").tap();
    await expect(page.locator("#level-title")).toHaveText("Around the Corner");
});
