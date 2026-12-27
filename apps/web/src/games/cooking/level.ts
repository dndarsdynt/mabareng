export type StationKind =
  | "floor"
  | "counter"
  | "stove"
  | "board"
  | "plates"
  | "serve"
  | "trash"
  | "crate_bread"
  | "crate_lettuce"
  | "crate_egg";

export const GRID_COLS = 12;
export const GRID_ROWS = 7;
export const TILE_SIZE = 80;
export const ARENA_WIDTH = GRID_COLS * TILE_SIZE; // 960
export const ARENA_HEIGHT = GRID_ROWS * TILE_SIZE; // 560

// Peta Dapur Sore 12x7 persis sesuai game-design.md Bagian 5
const MAP_ROWS = [
  "MKKMTTMPPMLL",
  "M..........M",
  "R..........M",
  "S...MM.....M",
  "E..........M",
  "M..........B",
  "MMMMMMMMMMMM",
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
    case "S": return "crate_lettuce";
    case "E": return "crate_egg";
    default: return "floor";
  }
}

export function buildLevelGrid(): StationKind[][] {
  return MAP_ROWS.map((row) => [...row].map(charToStation));
}

export const CHEF_SPAWNS: readonly { col: number; row: number; spriteKey: string }[] = [
  { col: 3, row: 2, spriteKey: "chef_blue" },
  { col: 8, row: 2, spriteKey: "chef_green" },
  { col: 3, row: 4, spriteKey: "chef_yellow" },
  { col: 8, row: 4, spriteKey: "chef_coral" },
] as const;

export const ROUND_DURATION_SEC = 180;
export const CHOP_DURATION_SEC = 2.0;
export const COOK_DURATION_SEC = 4.0;
export const BURN_DURATION_SEC = 11.0;
export const MAX_ACTIVE_ORDERS = 3;
export const FAST_BONUS_POINTS = 30;
export const EXPIRED_PENALTY_POINTS = 20;
