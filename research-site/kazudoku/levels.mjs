import { fetchJson } from "./timed-fetch.mjs";

async function loadCatalog() {
    if (typeof document === "undefined") {
        const catalog = await import("./levels.json", { with: { type: "json" } });
        return catalog.default;
    }
    const response = await fetchJson(new URL("./levels.json", import.meta.url), { cache: "no-cache" });
    if (!response.ok) throw new Error("Unable to load the puzzle catalog");
    return response.data;
}

// Portrait filenames refer to the existing static/sprites/portraits collection.
export const characters = Object.freeze({
    dad: { label: "Dad", portrait: "dad.png" },
    mom: { label: "Mom", portrait: "mom.png" },
    grandpa: { label: "Grandpa", portrait: "grandpa.png" },
    grandma: { label: "Grandma", portrait: "grandma.png" },
    "older-brother": { label: "Older Brother", portrait: "older-brother.png" },
    "older-sister": { label: "Older Sister", portrait: "older-sister.png" },
    "little-brother": { label: "Little Brother", portrait: "little-brother.png" },
    baby: { label: "Baby", portrait: "baby.png" },
    "family-dog": { label: "Family Dog", portrait: "family-dog.png" },
    son: { label: "Son", portrait: "older-brother.png" },
    daughter: { label: "Daughter", portrait: "older-sister.png" },
});

export const legacyCharacterIds = Object.freeze({ son: "older-brother", daughter: "older-sister" });

export const levels = await loadCatalog();
