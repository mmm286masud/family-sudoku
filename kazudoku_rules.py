"""Validate Kazudoku's catalog, placements, and published clues."""
import re

DIRECTIONS = {"above": (-1, 0), "below": (1, 0), "left_of": (0, -1), "right_of": (0, 1)}
CLUE_TYPES = DIRECTIONS.keys() | {"adjacent", "not_adjacent"}
LEGACY_IDS = {"son": "older-brother", "daughter": "older-sister"}
CHARACTERS = {
    "grandpa", "grandma", "dad", "mom", "older-brother", "older-sister",
    "little-brother", "baby", "family-dog",
}
FURNITURE = {"bookshelf": "Bookshelf", "floor-lamp": "Floor lamp", "potted-plant": "Potted plant"}
BLOCKERS = {"pillar": "Pillar"}


def is_coordinate(tile):
    return isinstance(tile, list) and len(tile) == 2 and all(type(value) is int for value in tile)


def seat_coordinates(level):
    occupied = {tuple(item["at"]) for field in ("objects", "blockers") for item in level.get(field, [])}
    return {tuple(tile) for tile in level["tiles"]} - occupied


def valid_placements(level, placements):
    if not isinstance(placements, dict) or not placements.keys() <= set(level["characters"]):
        return False

    seats = seat_coordinates(level)
    occupied = set()
    for tile in placements.values():
        if not is_coordinate(tile):
            return False
        key = tuple(tile)
        if key not in seats or key in occupied:
            return False
        occupied.add(key)
    return all(placements.get(character) == tile for character, tile in level["fixed"].items())


def check_board(level, placements):
    if not valid_placements(level, placements):
        return {"status": "invalid", "clueStatuses": []}
    objects = {item["id"]: item["at"] for item in level.get("objects", [])}

    def position(endpoint):
        if isinstance(endpoint, str):
            return placements.get(endpoint)
        anchors = objects if endpoint["kind"] == "object" else placements
        return anchors.get(endpoint["id"])

    statuses = []
    for clue in level["clues"]:
        left, right = position(clue["a"]), position(clue["b"])
        if left is None or right is None:
            statuses.append("unresolved")
            continue
        delta = (left[0] - right[0], left[1] - right[1])
        adjacent = abs(delta[0]) + abs(delta[1]) == 1
        relation = clue["type"]
        if relation == "adjacent":
            satisfied = adjacent
        elif relation == "not_adjacent":
            satisfied = not adjacent
        else:
            satisfied = delta == DIRECTIONS[relation]
        statuses.append("satisfied" if satisfied else "conflict")

    if len(placements) < len(level["characters"]):
        status = "incomplete"
    else:
        status = "solved" if all(value == "satisfied" for value in statuses) else "conflict"
    return {"status": status, "clueStatuses": statuses}


def solved(level, placements):
    return check_board(level, placements)["status"] == "solved"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def stable_id(value):
    return isinstance(value, str) and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value) is not None


def check_obstacles(level, tiles):
    ids, coordinates, labels, objects = set(), set(), set(), set()
    for field, kinds in (("objects", FURNITURE), ("blockers", BLOCKERS)):
        entries = level.get(field)
        require(isinstance(entries, list), "Version 2 needs objects and blockers arrays.")
        for item in entries:
            require(isinstance(item, dict) and item.keys() <= {"id", "kind", "at", "label"}, "Invalid obstacle fields.")
            item_id, kind, at = item.get("id"), item.get("kind"), item.get("at")
            require(stable_id(item_id) and item_id not in ids, "Invalid or duplicate obstacle ID.")
            require(isinstance(kind, str) and kind in kinds, "Unknown obstacle kind.")
            require(is_coordinate(at) and tuple(at) in tiles and tuple(at) not in coordinates,
                    "Obstacle must occupy a distinct visible tile.")
            label = item.get("label", kinds[kind])
            require(isinstance(label, str) and label.strip(), "Obstacle label is empty.")
            name = label.strip().lower()
            require(name not in labels, "Obstacle labels must be distinct.")
            labels.add(name)
            coordinates.add(tuple(at))
            ids.add(item_id)
            if field == "objects":
                objects.add(item_id)
    return objects


def check_clues(clues, roster, objects, version2):
    require(isinstance(clues, list) and (not version2 or len(clues) <= 32), "Invalid clue list.")
    referenced = set()
    for clue in clues:
        require(isinstance(clue, dict) and clue.keys() == {"type", "a", "b"}, "Invalid clue fields.")
        require(isinstance(clue["type"], str) and clue["type"] in CLUE_TYPES, "Unknown clue type.")
        endpoints = (clue["a"], clue["b"])
        if not version2:
            require(all(isinstance(item, str) and item in roster for item in endpoints), "Unknown clue character.")
        else:
            for endpoint in endpoints:
                require(isinstance(endpoint, dict) and endpoint.keys() == {"kind", "id"} and
                        isinstance(endpoint["id"], str), "Invalid typed endpoint.")
                kind, endpoint_id = endpoint["kind"], endpoint["id"]
                if kind == "object":
                    require(endpoint_id in objects, "Unknown clue furniture.")
                    referenced.add(endpoint_id)
                else:
                    require(kind == "character" and endpoint_id in roster, "Unknown clue character.")
            require(any(item["kind"] == "character" for item in endpoints), "Clue needs a character.")
        require(endpoints[0] != endpoints[1], "Clue needs distinct endpoints.")
    require(referenced == objects, "Each furniture object needs a clue.")


def validate_level(level):
    require(isinstance(level, dict), "Level must be an object.")
    version = level.get("schemaVersion")
    require(type(version) is int and version in (1, 2), "Unsupported level schema version.")
    version2 = version == 2
    fields = {"schemaVersion", "levelVersion", "id", "title", "difficulty", "rows", "cols",
              "tiles", "characters", "fixed", "clues"}
    require(level.keys() == (fields | {"objects", "blockers"} if version2 else fields), "Invalid level fields.")
    require(stable_id(level["id"]), "Invalid level ID.")
    require(type(level["levelVersion"]) is int and level["levelVersion"] > 0, "Invalid level version.")
    require(all(isinstance(level[key], str) and level[key].strip() for key in ("title", "difficulty")),
            "Level title and difficulty are required.")
    rows, cols, raw_tiles = level["rows"], level["cols"], level["tiles"]
    require(type(rows) is int and rows > 0 and type(cols) is int and cols > 0, "Invalid board dimensions.")
    require(isinstance(raw_tiles, list) and raw_tiles, "Level needs visible tiles.")
    if version2:
        require(rows <= 8 and cols <= 8 and len(raw_tiles) <= 25, "Board exceeds version 2 size limits.")
    require(all(is_coordinate(tile) and 0 <= tile[0] < rows and 0 <= tile[1] < cols for tile in raw_tiles),
            "Invalid visible tile.")
    tiles = set(map(tuple, raw_tiles))
    require(len(tiles) == len(raw_tiles), "Duplicate visible tile.")
    visited = {tuple(raw_tiles[0])}
    queue = list(visited)
    for row, col in queue:
        for dr, dc in DIRECTIONS.values():
            neighbor = row + dr, col + dc
            if neighbor in tiles and neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
    require(visited == tiles, "Visible tiles must connect through shared edges.")
    objects = check_obstacles(level, tiles) if version2 else set()
    roster = level["characters"]
    allowed = CHARACTERS if version2 else CHARACTERS | LEGACY_IDS.keys()
    require(isinstance(roster, list) and roster and
            all(isinstance(character, str) and character in allowed for character in roster), "Invalid character roster.")
    require(len({LEGACY_IDS.get(character, character) for character in roster}) == len(roster),
            "Duplicate character identity.")
    require(len(roster) <= len(seat_coordinates(level)), "The level has too few seats.")
    require(valid_placements(level, level["fixed"]), "Invalid fixed placements.")
    check_clues(level["clues"], set(roster), objects, version2)


def validate_catalog(levels):
    require(isinstance(levels, list) and levels, "Catalog needs at least one level.")
    ids = set()
    for level in levels:
        try:
            validate_level(level)
            require(level["id"] not in ids, "Duplicate level ID.")
        except ValueError as error:
            name = level.get("id", "unnamed") if isinstance(level, dict) else "unnamed"
            raise ValueError(f"Kazudoku level {name}: {error}") from error
        ids.add(level["id"])
    return levels
