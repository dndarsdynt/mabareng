export type StationKind =
  | "floor"
  | "counter"
  | "stove"
  | "board"
  | "plates"
  | "serve"
  | "trash"
  | "crate_bread"
  | "crate_bun"
  | "crate_croissant"
  | "crate_lettuce"
  | "crate_onion"
  | "crate_tomato"
  | "crate_cheese"
  | "crate_egg"
  | "crate_patty"
  | "crate_mushroom";

export const GRID_COLS = 14;
export const GRID_ROWS = 8;
export const TILE_SIZE = 80;
export const ARENA_WIDTH = GRID_COLS * TILE_SIZE;
export const ARENA_HEIGHT = GRID_ROWS * TILE_SIZE;

// Dapur Bistro Lega 14x8: 3 jenis roti + 7 bahan lain + 4 kompor + 3 talenan + 2 piring + 2 loket + 2 sampah
const MAP_ROWS = [
  "MKKKMTTMPPMLLM",
  "R............O",
  "U............C",
  "N...MM..MM...E",
  "S...MT..KM...D",
  "W............J",
  "B............B",
  "MMMMMMMMMMMMMM",
] as const;

export function charToStation(ch: string): StationKind {
  switch (ch) {
    case "M": return "counter";
    case "K": return "stove";
    case "T": return "board";
    case "P": return "plates";
    case "L": return "serve";
    case "B": return "trash";
    case "R": return "crate_bread";
    case "U": return "crate_bun";
    case "N": return "crate_croissant";
    case "S": return "crate_lettuce";
    case "W": return "crate_onion";
    case "O": return "crate_tomato";
    case "C": return "crate_cheese";
    case "E": return "crate_egg";
    case "D": return "crate_patty";
    case "J": return "crate_mushroom";
    default: return "floor";
  }
}

export function buildLevelGrid(): StationKind[][] {
  return MAP_ROWS.map((row) => [...row].map(charToStation));
}

export const CHEF_SPAWNS: readonly { col: number; row: number; spriteKey: string }[] = [
  { col: 2, row: 2, spriteKey: "chef_blue" },
  { col: 11, row: 2, spriteKey: "chef_green" },
  { col: 2, row: 5, spriteKey: "chef_yellow" },
  { col: 11, row: 5, spriteKey: "chef_coral" },
] as const;

export const ROUND_DURATION_SEC = 180;
export const CHOP_DURATION_SEC = 1.8;
export const COOK_DURATION_SEC = 4.0;
export const BURN_DURATION_SEC = 12.0;
export const MAX_ACTIVE_ORDERS = 3;
export const FAST_BONUS_POINTS = 35;
export const EXPIRED_PENALTY_POINTS = 20;
