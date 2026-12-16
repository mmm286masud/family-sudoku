import { expect } from "@playwright/test";

export function button(page, name) {
    return page.getByRole("button", { name, exact: true });
}

export async function seat(page, name, row, column) {
    await button(page, name).click();
    await button(page, `Empty seat, row ${row}, column ${column}`).click();
}

export async function skipTo(page, number) {
    await button(page, "Play tutorial").click();
    for (let index = 1; index < number; index++) {
        await button(page, "Skip Level").click();
    }
    await expect(page.locator(".level-count")).toContainText(`Level ${number} of 30`);
}

export function trackErrors(page) {
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    return errors;
}
