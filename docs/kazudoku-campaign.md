# Campaign deduction review

The first seven levels retain their existing IDs, order, and rules. New puzzles progress from three to eight movable portraits. The notes use one-based row and column labels. Each elimination follows a written clue or the one-character-per-seat rule.

For the existing tutorial and Family Reunion see [the original design notes](kazudoku-design.md). For the two reference boards see [the furniture rules](kazudoku-production-progress.md).

**Campaign order.** First Gatherings keeps levels 1–7 intact. Around the House adds eight easy puzzles, Family Visits adds ten medium puzzles, and Evening Together adds five hard puzzles. Later levels use fewer starting locks and more clues between movable characters. Difficulty is based on this deduction review and remains subject to player feedback.

**Run the catalog check.** From the repository root, run `node scripts/validate_kazudoku.mjs`. The JavaScript solver checks uniqueness within its search budget. The Python test suite independently enumerates each published puzzle.

**Existing puzzles.** Around the Corner places Mom relative to Dad and Son relative to Grandpa, then places Daughter under Son. Window Seats uses Grandma and Dad to narrow Mom’s options, then rules out the one that would put Son in an occupied seat. Sunday Supper locates Dad and Daughter through locked characters and uses the negative adjacency clue to choose between Son’s two candidates.

The following traces cover the 23 new boards. Candidate elimination repeats until each portrait has a single seat.

## 8. Reading Nook (easy)

- Eliminate R1C2 for Grandpa using the clue that Grandpa must be next to floor lamp.
- Dad takes R1C2 after eliminating R2C2, R3C3 because Dad must not be next to Mom.
- Grandpa takes R3C3 after eliminating R2C2 because Grandpa must not be next to Dad.
- Older Sister takes R2C2 after eliminating R1C2 because Dad already occupies a candidate seat.

## 9. By the Bookshelf (easy)

- Older Brother takes R2C3 after eliminating R1C1, R1C2, R3C1, R3C2 because Older Brother must be immediately above floor lamp.
- Grandma takes R3C2 after eliminating R1C1, R1C2, R2C3, R3C1 because Grandma must be next to Older Sister.
- Eliminate R1C2, R2C3, R3C2 for Grandpa using the clue that Grandpa must be next to Baby.
- Dad takes R3C1 after eliminating R1C1, R1C2, R2C3, R3C2 because Grandma must be immediately right of Dad.
- Grandpa takes R1C1 after eliminating R3C1 because Dad already occupies a candidate seat.

## 10. A Spot in the Sun (easy)

- Eliminate R2C3, R3C2 for Little Brother using the clue that Little Brother must not be next to floor lamp.
- Family Dog takes R4C2 after eliminating R1C3, R2C3, R3C2 because Grandpa must be immediately below Family Dog.
- Baby takes R3C2 after eliminating R1C3, R2C3, R4C2 because Baby must be next to Family Dog.
- Little Brother takes R1C3 after eliminating R4C2 because Family Dog already occupies a candidate seat.
- Older Sister takes R2C3 after eliminating R1C3 because Little Brother already occupies a candidate seat.

## 11. Quiet Corner (easy)

- Eliminate R1C2, R2C2, R3C4 for Older Sister using the clue that Older Sister must be next to floor lamp.
- Eliminate R3C4, R4C1 for Little Brother using the clue that Little Brother must be next to Baby.
- Eliminate R3C4, R4C1 for Baby using the clue that Little Brother must be next to Baby.
- Eliminate R3C4, R4C1 for Mom using the clue that Mom must be next to Baby.
- Eliminate R3C2 for Mom using the clue that Grandma must not be next to Mom.
- Mom takes R1C2 after eliminating R2C2 because Mom must not be next to Little Brother.
- Little Brother takes R3C2 after eliminating R1C2, R2C2 because Mom must not be next to Little Brother.
- Older Sister takes R4C1 after eliminating R3C2 because Little Brother already occupies a candidate seat.
- Baby takes R2C2 after eliminating R3C2 because Little Brother already occupies a candidate seat.

## 12. Afternoon Visit (easy)

- Dad takes R2C5 after eliminating R1C2, R2C2, R2C4, R3C5 because Dad must be immediately below potted plant.
- Older Brother takes R2C2 after eliminating R1C2, R2C4, R2C5, R3C5 because Grandma must be immediately below Older Brother.
- Eliminate R1C2, R2C5, R3C5 for Family Dog using the clue that Mom must be next to Family Dog.
- Eliminate R1C2, R2C2 for Baby using the clue that Older Brother must not be next to Baby.
- Family Dog takes R2C4 after eliminating R2C2 because Older Brother already occupies a candidate seat.
- Baby takes R3C5 after eliminating R2C4 because Family Dog already occupies a candidate seat.
- Older Sister takes R1C2 after eliminating R3C5 because Baby already occupies a candidate seat.

## 13. Plant Room (easy)

- Grandpa takes R2C2 after eliminating R2C1, R2C3, R2C4, R3C1, R4C3 because Grandpa must be immediately above potted plant.
- Eliminate R2C1 for Dad using the clue that Dad must not be next to bookshelf.
- Older Sister takes R4C3 after eliminating R2C1, R2C2, R2C3, R2C4, R3C1 because Mom must be immediately above Older Sister.
- Eliminate R2C1, R3C1, R4C3 for Grandma using the clue that Grandma must be immediately right of Older Brother.
- Eliminate R2C4, R3C1, R4C3 for Older Brother using the clue that Grandma must be immediately right of Older Brother.
- Grandma takes R2C4 after eliminating R2C3 because Grandma must be immediately right of Older Brother.
- Older Brother takes R2C3 after eliminating R2C1 because Grandma must be immediately right of Older Brother.
- Dad takes R3C1 after eliminating R2C3 because Older Brother already occupies a candidate seat.

## 14. The Narrow Hall (easy)

- Grandma takes R3C3 after eliminating R2C2, R2C3, R2C4, R3C4 because Grandma must be immediately right of potted plant.
- Grandpa takes R2C2 after eliminating R2C3, R2C4, R3C3, R3C4 because Grandpa must be immediately above potted plant.
- Eliminate R2C2, R2C4, R3C3 for Baby using the clue that Grandma must be next to Baby.
- Eliminate R2C3 for Dad using the clue that Dad must not be next to Mom.
- Baby takes R3C4 after eliminating R2C3 because Grandpa must not be next to Baby.
- Dad takes R2C4 after eliminating R3C4 because Baby already occupies a candidate seat.
- Family Dog takes R2C3 after eliminating R3C4 because Baby already occupies a candidate seat.

## 15. Before Supper (easy)

- Little Brother takes R4C4 after eliminating R2C3, R2C4, R3C1, R3C3, R3C4 because Little Brother must be immediately right of bookshelf.
- Eliminate R2C3, R2C4, R3C4, R4C4 for Older Sister using the clue that Mom must be next to Older Sister.
- Eliminate R2C3, R3C1, R3C3, R4C4 for Grandma using the clue that Grandma must be immediately right of Older Brother.
- Eliminate R2C4, R3C1, R3C4, R4C4 for Older Brother using the clue that Grandma must be immediately right of Older Brother.
- Eliminate R2C3 for Dad using the clue that Dad must not be next to Family Dog.
- Older Brother takes R3C3 after eliminating R2C3 because Grandpa must not be next to Older Brother.
- Older Sister takes R3C1 after eliminating R3C3 because Older Brother already occupies a candidate seat.
- Grandma takes R3C4 after eliminating R2C4 because Grandma must be immediately right of Older Brother.
- Dad takes R2C4 after eliminating R3C1 because Older Sister already occupies a candidate seat.

## 16. Lamp and Leaves (medium)

- Eliminate R2C2, R3C3 for Dad using the clue that Dad must not be next to potted plant.
- Eliminate R2C2, R3C4, R4C4 for Grandma using the clue that Grandma must be immediately left of Older Brother.
- Eliminate R2C2, R3C3, R4C3 for Older Brother using the clue that Grandma must be immediately left of Older Brother.
- Dad takes R4C4 after eliminating R3C4, R4C3 because Dad must be immediately below Older Brother.
- Older Brother takes R3C4 after eliminating R4C4 because Dad must be immediately below Older Brother.
- Eliminate R2C2 for Older Sister using the clue that Older Sister must not be next to Little Brother.
- Grandma takes R3C3 after eliminating R4C3 because Grandma must be immediately left of Older Brother.
- Older Sister takes R4C3 after eliminating R3C3 because Grandma already occupies a candidate seat.
- Family Dog takes R2C2 after eliminating R4C3 because Older Sister already occupies a candidate seat.

## 17. The Open Alcove (medium)

- Eliminate R1C2 for Little Brother using the clue that Little Brother must not be next to floor lamp.
- Eliminate R4C1 for Little Brother using the clue that Little Brother must not be next to bookshelf.
- Dad takes R4C1 after eliminating R1C2, R2C2, R2C3, R3C3, R4C3 because Dad must be immediately left of Baby.
- Grandpa takes R4C3 after eliminating R1C2, R2C2, R2C3, R3C3, R4C1 because Grandpa must be next to Older Sister.
- Family Dog takes R3C3 after eliminating R1C2, R2C2, R2C3, R4C1, R4C3 because Grandpa must be next to Family Dog.
- Eliminate R2C3, R3C3, R4C3 for Older Brother using the clue that Older Brother must not be next to Family Dog.
- Little Brother takes R2C2 after eliminating R2C3, R3C3, R4C3 because Little Brother must not be next to Family Dog.
- Older Brother takes R1C2 after eliminating R2C2 because Little Brother already occupies a candidate seat.

## 18. A Pair of Corners (medium)

- Older Brother takes R3C2 after eliminating R1C3, R2C2, R4C3, R4C4 because Older Brother must be immediately left of floor lamp.
- Family Dog takes R4C3 after eliminating R1C3, R2C2, R3C2, R4C4 because Family Dog must be immediately below floor lamp.
- Eliminate R3C2, R4C3 for Little Brother using the clue that Little Brother must not be next to bookshelf.
- Grandpa takes R2C2 after eliminating R1C3, R3C2, R4C3, R4C4 because Grandpa must be next to Older Brother.
- Dad takes R4C4 after eliminating R1C3, R2C2, R3C2, R4C3 because Dad must be next to Family Dog.
- Little Brother takes R1C3 after eliminating R4C4 because Dad already occupies a candidate seat.

## 19. Gallery Walk (medium)

- Eliminate R2C4, R4C4 for Grandma using the clue that Grandma must not be next to bookshelf.
- Eliminate R2C4, R4C4 for Little Brother using the clue that Little Brother must not be next to bookshelf.
- Baby takes R1C3 after eliminating R2C2, R2C3, R2C4, R3C1, R3C2, R4C4 because Mom must be immediately left of Baby.
- Family Dog takes R2C3 after eliminating R1C3, R2C2, R2C4, R3C1, R3C2, R4C4 because Baby must be next to Family Dog.
- Eliminate R2C3, R3C1, R3C2, R4C4 for Older Brother using the clue that Older Brother must be next to Family Dog.
- Eliminate R2C3, R3C2 for Older Sister using the clue that Grandpa must not be next to Older Sister.
- Eliminate R1C3, R2C2 for Little Brother using the clue that Mom must not be next to Little Brother.
- Grandma takes R2C2 after eliminating R3C1, R3C2 because Grandma must not be next to Little Brother.
- Little Brother takes R3C1 after eliminating R3C2 because Grandma must not be next to Little Brother.
- Older Brother takes R2C4 after eliminating R2C2 because Grandma already occupies a candidate seat.
- Older Sister takes R4C4 after eliminating R3C1 because Little Brother already occupies a candidate seat.

## 20. Shelves and Shadows (medium)

- Baby takes R4C4 after eliminating R1C2, R1C4, R2C1, R2C3, R3C1, R3C2 because Baby must be next to floor lamp.
- Eliminate R1C2, R1C4, R2C1, R3C1, R4C4 for Older Brother using the clue that Older Brother must be next to bookshelf.
- Eliminate R2C3, R3C2 for Dad using the clue that Dad must not be next to bookshelf.
- Grandpa takes R3C1 after eliminating R1C2, R1C4, R2C1, R2C3, R3C2, R4C4 because Grandpa must be next to Older Brother.
- Older Brother takes R3C2 after eliminating R2C3 because Grandpa must be next to Older Brother.
- Eliminate R1C2, R1C4, R2C3, R3C1, R4C4 for Mom using the clue that Grandpa must be next to Mom.
- Eliminate R1C2, R2C1, R2C3, R3C2 for Grandma using the clue that Grandma must not be next to Little Brother.
- Grandma takes R1C4 after eliminating R4C4 because Baby already occupies a candidate seat.
- Mom takes R2C1 after eliminating R3C2 because Older Brother already occupies a candidate seat.
- Dad takes R1C2 after eliminating R2C1 because Mom already occupies a candidate seat.
- Family Dog takes R2C3 after eliminating R1C2 because Dad already occupies a candidate seat.

## 21. At the Crossing (medium)

- Baby takes R2C5 after eliminating R1C2, R1C5, R2C1, R3C1, R3C2, R3C3 because Baby must be immediately right of potted plant.
- Little Brother takes R3C3 after eliminating R1C2, R1C5, R2C1, R2C5, R3C1, R3C2 because Little Brother must be immediately below floor lamp.
- Eliminate R3C3 for Family Dog using the clue that Family Dog must not be next to bookshelf.
- Older Brother takes R2C1 after eliminating R1C2, R1C5, R2C5, R3C1, R3C2, R3C3 because Older Brother must be immediately left of Older Sister.
- Family Dog takes R1C5 after eliminating R1C2, R2C1, R2C5, R3C1, R3C2 because Baby must be immediately below Family Dog.
- Eliminate R1C2 for Dad using the clue that Grandma must not be next to Dad.
- Eliminate R2C1, R3C1 for Grandpa using the clue that Grandpa must not be next to Older Brother.
- Mom takes R1C2 after eliminating R3C1, R3C2 because Dad must not be next to Mom.
- Grandpa takes R3C2 after eliminating R1C2 because Mom already occupies a candidate seat.
- Dad takes R3C1 after eliminating R3C2 because Grandpa already occupies a candidate seat.

## 22. The Little Library (medium)

- Eliminate R2C2, R3C3 for Older Sister using the clue that Older Sister must not be next to potted plant.
- Older Sister takes R1C3 after eliminating R2C1, R2C3, R2C4, R3C4 because Grandpa must be immediately right of Older Sister.
- Eliminate R1C3, R2C1, R2C2, R2C4 for Dad using the clue that Dad must be immediately below Mom.
- Eliminate R2C1, R2C2, R3C3, R3C4 for Mom using the clue that Dad must be immediately below Mom.
- Older Brother takes R2C3 after eliminating R1C3, R2C1, R2C2, R2C4, R3C3, R3C4 because Older Brother must be next to Older Sister.
- Little Brother takes R2C2 after eliminating R1C3, R2C1, R2C3, R2C4, R3C3, R3C4 because Older Brother must be immediately right of Little Brother.
- Mom takes R2C4 after eliminating R1C3 because Older Sister already occupies a candidate seat.
- Family Dog takes R3C3 after eliminating R2C1, R3C4 because Older Brother must be next to Family Dog.
- Dad takes R3C4 after eliminating R3C3 because Dad must be immediately below Mom.
- Grandma takes R2C1 after eliminating R3C3 because Family Dog already occupies a candidate seat.

## 23. Across the Room (medium)

- Little Brother takes R3C3 after eliminating R1C2, R2C1, R3C1, R4C1, R4C3, R5C1 because Little Brother must be immediately right of bookshelf.
- Mom takes R2C1 after eliminating R1C2, R3C1, R3C3, R4C1, R4C3, R5C1 because Mom must be immediately left of potted plant.
- Eliminate R1C2, R2C1 for Baby using the clue that Baby must not be next to potted plant.
- Dad takes R4C3 after eliminating R1C2, R2C1, R3C1, R3C3, R4C1, R5C1 because Dad must be next to Little Brother.
- Family Dog takes R3C1 after eliminating R1C2, R2C1, R3C3, R4C1, R4C3, R5C1 because Mom must be immediately above Family Dog.
- Eliminate R1C2, R3C1, R3C3, R4C3, R5C1 for Older Sister using the clue that Older Sister must be next to Family Dog.
- Older Sister takes R4C1 after eliminating R2C1 because Mom already occupies a candidate seat.
- Baby takes R5C1 after eliminating R3C1 because Family Dog already occupies a candidate seat.
- Grandma takes R1C2 after eliminating R5C1 because Baby already occupies a candidate seat.

## 24. The Second Visit (medium)

- Mom takes R3C2 after eliminating R1C1, R1C2, R1C4, R2C1, R2C4, R3C3 because Mom must be immediately below floor lamp.
- Eliminate R1C2, R1C4 for Baby using the clue that Baby must not be next to potted plant.
- Eliminate R1C2, R1C4 for Grandma using the clue that Grandma must not be next to potted plant.
- Eliminate R2C4, R3C3 for Dad using the clue that Dad must not be next to bookshelf.
- Grandma takes R1C1 after eliminating R2C1, R2C4, R3C2, R3C3 because Grandma must be immediately above Older Sister.
- Older Sister takes R2C1 after eliminating R1C1, R1C2, R1C4, R2C4, R3C2, R3C3 because Grandma must be immediately above Older Sister.
- Eliminate R1C2, R2C1, R3C2 for Dad using the clue that Dad must be immediately above Family Dog.
- Eliminate R1C1, R1C2, R1C4, R3C2, R3C3 for Family Dog using the clue that Dad must be immediately above Family Dog.
- Dad takes R1C4 after eliminating R1C1 because Grandma already occupies a candidate seat.
- Family Dog takes R2C4 after eliminating R2C1 because Older Sister already occupies a candidate seat.
- Baby takes R3C3 after eliminating R2C4 because Family Dog already occupies a candidate seat.
- Older Brother takes R1C2 after eliminating R2C4 because Family Dog already occupies a candidate seat.

## 25. After the Rain (medium)

- Eliminate R1C2, R1C4, R2C1, R3C4 for Mom using the clue that Mom must be next to potted plant.
- Eliminate R2C2, R2C4, R3C3 for Older Brother using the clue that Older Brother must not be next to potted plant.
- Grandma takes R3C4 after eliminating R1C2, R1C4, R2C1, R2C2, R2C4, R3C3 because Grandma must be immediately below Mom.
- Mom takes R2C4 after eliminating R2C2, R3C3 because Grandma must be immediately below Mom.
- Eliminate R1C2, R1C4, R2C1, R2C4, R3C3 for Dad using the clue that Dad must be immediately right of Older Sister.
- Eliminate R1C2, R1C4, R2C2, R2C4, R3C4 for Older Sister using the clue that Dad must be immediately right of Older Sister.
- Eliminate R1C4, R2C2, R3C4 for Baby using the clue that Dad must be next to Baby.
- Dad takes R2C2 after eliminating R3C4 because Grandma already occupies a candidate seat.
- Older Sister takes R2C1 after eliminating R3C3 because Dad must be immediately right of Older Sister.
- Eliminate R3C3 for Baby using the clue that Dad must be next to Baby.
- Baby takes R1C2 after eliminating R2C1 because Older Sister already occupies a candidate seat.
- Older Brother takes R1C4 after eliminating R1C2 because Baby already occupies a candidate seat.
- Grandpa takes R3C3 after eliminating R1C4 because Older Brother already occupies a candidate seat.

## 26. The Long Evening (hard)

- Mom takes R3C3 after eliminating R1C2, R1C3, R2C3, R2C4, R3C4, R4C3 because Mom must be immediately right of floor lamp.
- Baby takes R1C3 after eliminating R1C2, R2C3, R2C4, R3C3, R3C4, R4C3 because Baby must be immediately left of bookshelf.
- Eliminate R1C3, R2C4, R3C3, R3C4, R4C3 for Family Dog using the clue that Baby must be next to Family Dog.
- Little Brother takes R2C3 after eliminating R1C2, R1C3, R2C4, R3C3, R3C4, R4C3 because Mom must be immediately below Little Brother.
- Eliminate R2C3, R3C3, R3C4, R4C3 for Grandpa using the clue that Grandpa must not be next to Mom.
- Family Dog takes R1C2 after eliminating R2C3 because Little Brother already occupies a candidate seat.
- Grandpa takes R2C4 after eliminating R1C2 because Family Dog already occupies a candidate seat.
- Dad takes R4C3 after eliminating R2C4, R3C4 because Grandpa must not be next to Dad.
- Older Brother takes R3C4 after eliminating R4C3 because Dad already occupies a candidate seat.

## 27. Two Ways Around (hard)

- Grandma takes R3C1 after eliminating R1C2, R1C3, R2C2, R2C3, R3C2, R3C3 because Grandma must be immediately below bookshelf.
- Eliminate R3C2 for Little Brother using the clue that Little Brother must not be next to floor lamp.
- Eliminate R3C1 for Older Brother using the clue that Older Brother must not be next to potted plant.
- Older Sister takes R3C2 after eliminating R1C2, R1C3, R2C2, R2C3, R3C1, R3C3 because Grandma must be immediately left of Older Sister.
- Eliminate R1C2, R1C3, R3C1 for Dad using the clue that Dad must be immediately below Family Dog.
- Eliminate R3C1, R3C2, R3C3 for Family Dog using the clue that Dad must be immediately below Family Dog.
- Eliminate R2C2, R3C1, R3C3 for Little Brother using the clue that Older Sister must not be next to Little Brother.
- Eliminate R1C3 for Family Dog using the clue that Little Brother must not be next to Family Dog.
- Eliminate R2C2, R3C2, R3C3 for Older Brother using the clue that Older Brother must not be next to Older Sister.
- Eliminate R2C3 for Dad using the clue that Dad must be immediately below Family Dog.
- Eliminate R2C2 for Family Dog using the clue that Dad must be immediately below Family Dog.
- Eliminate R1C3 for Little Brother using the clue that Little Brother must not be next to Family Dog.
- Dad takes R3C3 after eliminating R2C2 because Dad must not be next to Little Brother.
- Little Brother takes R1C2 after eliminating R2C3 because Dad must not be next to Little Brother.
- Family Dog takes R2C3 after eliminating R1C2 because Little Brother already occupies a candidate seat.
- Older Brother takes R1C3 after eliminating R2C3 because Family Dog already occupies a candidate seat.
- Grandpa takes R2C2 after eliminating R1C3 because Older Brother already occupies a candidate seat.

## 28. The Winding Room (hard)

- Eliminate R1C1, R1C4, R2C3, R2C4, R3C3, R4C3 for Older Brother using the clue that Older Brother must be next to potted plant.
- Eliminate R2C1, R4C1 for Grandpa using the clue that Grandpa must not be next to potted plant.
- Eliminate R3C3 for Mom using the clue that Mom must not be next to floor lamp.
- Baby takes R4C3 after eliminating R1C1, R1C4, R2C1, R2C3, R2C4, R3C3, R4C1 because Older Sister must be immediately left of Baby.
- Little Brother takes R3C3 after eliminating R1C1, R1C4, R2C1, R2C3, R2C4, R4C1, R4C3 because Little Brother must be next to Baby.
- Family Dog takes R2C3 after eliminating R1C1, R1C4, R2C1, R2C4, R3C3, R4C1, R4C3 because Little Brother must be immediately below Family Dog.
- Eliminate R1C1, R1C4, R2C1, R2C3, R4C1, R4C3 for Grandma using the clue that Grandma must be next to Family Dog.
- Mom takes R1C1 after eliminating R1C4, R2C1, R2C3, R2C4, R4C1, R4C3 because Mom must be next to Older Brother.
- Older Brother takes R2C1 after eliminating R4C1 because Mom must be next to Older Brother.
- Grandma takes R2C4 after eliminating R3C3 because Little Brother already occupies a candidate seat.
- Grandpa takes R1C4 after eliminating R2C4 because Grandma already occupies a candidate seat.
- Dad takes R4C1 after eliminating R2C4 because Grandma already occupies a candidate seat.

## 29. Lights at Dusk (hard)

- Eliminate R1C4, R3C2, R3C3, R4C2, R4C3 for Grandpa using the clue that Grandpa must be next to bookshelf.
- Eliminate R1C3, R1C4, R3C2, R3C3, R4C2, R4C3 for Mom using the clue that Mom must be next to potted plant.
- Grandma takes R1C1 after eliminating R1C3, R1C4, R2C2, R3C2, R3C3, R4C2, R4C3 because Grandma must be immediately left of bookshelf.
- Eliminate R1C1, R1C4, R2C2, R3C3, R4C3 for Older Brother using the clue that Older Brother must be immediately left of Family Dog.
- Eliminate R1C1, R1C3, R2C2, R3C2, R4C2 for Family Dog using the clue that Older Brother must be immediately left of Family Dog.
- Older Brother takes R3C2 after eliminating R1C3, R4C2 because Older Brother must be immediately above Baby.
- Baby takes R4C2 after eliminating R1C1, R1C3, R1C4, R2C2, R3C2, R3C3, R4C3 because Older Brother must be immediately above Baby.
- Mom takes R2C2 after eliminating R1C1 because Grandma already occupies a candidate seat.
- Family Dog takes R3C3 after eliminating R1C4, R4C3 because Older Brother must be immediately left of Family Dog.
- Eliminate R3C3, R4C3 for Little Brother using the clue that Little Brother must not be next to Family Dog.
- Grandpa takes R1C3 after eliminating R2C2 because Mom already occupies a candidate seat.
- Little Brother takes R1C4 after eliminating R1C3 because Grandpa already occupies a candidate seat.
- Older Sister takes R4C3 after eliminating R3C3 because Family Dog already occupies a candidate seat.

## 30. Everyone Together (hard)

- Eliminate R1C1, R1C2, R2C1, R3C1, R4C3 for Dad using the clue that Dad must be next to bookshelf.
- Eliminate R4C3 for Older Sister using the clue that Older Sister must not be next to potted plant.
- Mom takes R3C1 after eliminating R1C1, R1C2, R1C3, R2C1, R2C2, R3C3, R4C3 because Grandma must be immediately right of Mom.
- Family Dog takes R2C2 after eliminating R1C1, R1C2, R1C3, R2C1, R3C1, R3C3, R4C3 because Grandma must be immediately below Family Dog.
- Eliminate R1C1, R1C3, R2C2, R3C1, R3C3, R4C3 for Baby using the clue that Baby must be next to Family Dog.
- Eliminate R1C1, R1C2, R2C1, R3C1, R3C3, R4C3 for Little Brother using the clue that Little Brother must be immediately right of Baby.
- Eliminate R1C2, R2C1, R2C2 for Older Sister using the clue that Older Sister must not be next to Family Dog.
- Little Brother takes R1C3 after eliminating R2C2 because Family Dog already occupies a candidate seat.
- Baby takes R1C2 after eliminating R2C1 because Little Brother must be immediately right of Baby.
- Dad takes R3C3 after eliminating R1C3 because Little Brother already occupies a candidate seat.
- Eliminate R3C3, R4C3 for Grandpa using the clue that Grandpa must not be next to Dad.
- Older Sister takes R1C1 after eliminating R3C3 because Dad already occupies a candidate seat.
- Grandpa takes R2C1 after eliminating R1C1 because Older Sister already occupies a candidate seat.
- Older Brother takes R4C3 after eliminating R2C1 because Grandpa already occupies a candidate seat.
