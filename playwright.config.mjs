import { defineConfig, devices } from "@playwright/test";

const pages = "http://127.0.0.1:8121/family-sudoku/";
const flask = "http://127.0.0.1:8122";
const desktop = (name, browserName) => ({
    name,
    testMatch: ["**/pages.spec.mjs", "**/recovery.spec.mjs"],
    use: { ...devices[name], browserName, baseURL: pages },
});

export default defineConfig({
    testDir: "./tests/browser",
    timeout: 45_000,
    expect: { timeout: 8_000 },
    forbidOnly: !!process.env.CI,
    workers: 1,
    reporter: [["list"], ["html", { open: "never" }]],
    use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
    projects: [
        desktop("Desktop Chrome", "chromium"),
        desktop("Desktop Firefox", "firefox"),
        desktop("Desktop Safari", "webkit"),
        {
            name: "Mobile Chrome emulation",
            testMatch: "**/touch.spec.mjs",
            use: { ...devices["Pixel 7"], baseURL: pages },
        },
        {
            name: "Mobile Safari emulation",
            testMatch: "**/touch.spec.mjs",
            use: { ...devices["iPhone SE"], baseURL: pages },
        },
        {
            name: "Flask Chromium",
            testMatch: "**/account.spec.mjs",
            use: { browserName: "chromium", baseURL: flask },
        },
    ],
    webServer: [
        { command: "python -B tests/browser/serve.py pages 8121", url: pages, reuseExistingServer: false },
        { command: "python -B tests/browser/serve.py flask 8122", url: flask + "/kazudoku/", reuseExistingServer: false },
    ],
});
