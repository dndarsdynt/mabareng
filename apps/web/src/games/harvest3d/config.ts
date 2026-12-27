export type FruitKind = "apple" | "orange" | "melon" | "star";

export interface FruitDef {
  kind: FruitKind;
  label: string;
  points: number;
  speedFactor: number;
  radius: number;
  color: number;
}

export const FRUIT_DEFS: Record<FruitKind, FruitDef> = {
  apple:  { kind: "apple",  label: "Apel",      points: 10, speedFactor: 1.00, radius: 0.28, color: 0xe84a45 },
  orange: { kind: "orange", label: "Jeruk",     points: 20, speedFactor: 0.98, radius: 0.30, color: 0xf79428 },
  melon:  { kind: "melon",  label: "Semangka",  points: 35, speedFactor: 0.88, radius: 0.36, color: 0x3fa85c },
  star:   { kind: "star",   label: "Bintang!",  points: 60, speedFactor: 1.00, radius: 0.36, color: 0xffd036 },
};

export interface HarvesterPalette {
  body: number;
  band: number;
  skin: number;
  hair: number;
  hex: string;
}

export const HARVESTER_PALETTES: readonly HarvesterPalette[] = [
  { body: 0x3558d9, band: 0x223ea3, skin: 0xfacfb0, hair: 0x4f3a30, hex: "#4f74f2" }, // Royal Blue
  { body: 0xe04b56, band: 0xa62b34, skin: 0xd19871, hair: 0x261e1c, hex: "#ff6670" }, // Punchy Coral
  { body: 0xf09b16, band: 0xbd7106, skin: 0xfcd7b8, hair: 0x70482b, hex: "#ffb533" }, // Marigold
  { body: 0x1b9473, band: 0x12664f, skin: 0xe6af8a, hair: 0x362a24, hex: "#2ed1a5" }, // Mint Teal
  { body: 0x7b4cc9, band: 0x563096, skin: 0xf2c6a6, hair: 0x3b2a36, hex: "#a375f5" }, // Berry Plum
  { body: 0x1d87c4, band: 0x125e8c, skin: 0xe0ac88, hair: 0x2d2420, hex: "#45b6f5" }, // Sky Cobalt
] as const;

export const ARENA_RADIUS = 5.95;
export const BASKET_RING_RADIUS = 5.15;
export const ROUND_DURATION_SEC = 90;
export const GOLDEN_RUSH_SEC = 15;
export const MAX_CARRY = 3;
export const PICKUP_RANGE = 1.08;
export const THROW_AUTO_AIM_RANGE = 4.9;
export const PLAYER_SPEED = 4.3;
export const DASH_SPEED = 9.4;
export const DASH_DURATION = 0.17;
export const DASH_COOLDOWN = 1.3;
export const STUN_DURATION = 0.28;
export const INVULN_DURATION = 1.0;
export const MAX_FRUITS_ON_GROUND = 16;
export const PLAYER_RADIUS = 0.42;
