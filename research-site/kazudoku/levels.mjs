import levelData from "./levels.json" with { type: "json" };

// Portrait filenames refer to the existing static/sprites/portraits collection.
export const characters = Object.freeze({
    dad: { label: "Dad", portrait: "dad.png" },
    mom: { label: "Mom", portrait: "mom.png" },
    grandpa: { label: "Grandpa", portrait: "grandpa.png" },
    grandma: { label: "Grandma", portrait: "grandma.png" },
    son: { label: "Son", portrait: "older-brother.png" },
    daughter: { label: "Daughter", portrait: "older-sister.png" },
});

export const levels = levelData;
