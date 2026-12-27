export type ItemKind =
  | "bread"
  | "bun"
  | "croissant"
  | "lettuce_raw"
  | "lettuce_chopped"
  | "tomato_raw"
  | "tomato_chopped"
  | "onion_raw"
  | "onion_chopped"
  | "cheese_raw"
  | "cheese_sliced"
  | "egg_raw"
  | "egg_cooked"
  | "egg_burnt"
  | "patty_raw"
  | "patty_cooked"
  | "patty_burnt"
  | "mushroom_raw"
  | "mushroom_cooked"
  | "mushroom_burnt";

export type HeldObject =
  | { kind: "item"; item: ItemKind }
  | { kind: "plate"; contents: ItemKind[] };

export interface RecipeDef {
  id: string;
  title: string;
  required: ItemKind[];
  durationSec: number;
  points: number;
}

export const RECIPES: readonly RecipeDef[] = [
  {
    id: "roti-selada",
    title: "Roti Selada",
    required: ["bread", "lettuce_chopped"],
    durationSec: 55,
    points: 100,
  },
  {
    id: "croissant-keju",
    title: "Croissant Keju",
    required: ["croissant", "cheese_sliced"],
    durationSec: 58,
    points: 135,
  },
  {
    id: "roti-telur",
    title: "Roti Telur",
    required: ["bread", "egg_cooked"],
    durationSec: 60,
    points: 140,
  },
  {
    id: "salad-segar",
    title: "Salad Segar",
    required: ["lettuce_chopped", "tomato_chopped", "onion_chopped"],
    durationSec: 78,
    points: 155,
  },
  {
    id: "burger-klasik",
    title: "Burger Klasik",
    required: ["bun", "patty_cooked", "lettuce_chopped"],
    durationSec: 82,
    points: 195,
  },
  {
    id: "toast-keju-telur",
    title: "Toast Keju Telur",
    required: ["bread", "egg_cooked", "cheese_sliced"],
    durationSec: 85,
    points: 215,
  },
  {
    id: "croissant-jamur",
    title: "Croissant Jamur",
    required: ["croissant", "mushroom_cooked", "egg_cooked"],
    durationSec: 88,
    points: 235,
  },
  {
    id: "burger-jamur-keju",
    title: "Burger Jamur",
    required: ["bun", "patty_cooked", "mushroom_cooked", "cheese_sliced"],
    durationSec: 108,
    points: 280,
  },
  {
    id: "burger-komplit",
    title: "Burger Komplit",
    required: ["bun", "patty_cooked", "cheese_sliced", "tomato_chopped", "onion_chopped", "lettuce_chopped"],
    durationSec: 145,
    points: 360,
  },
] as const;

export function isChoppableRaw(item: ItemKind): boolean {
  return (
    item === "lettuce_raw" ||
    item === "tomato_raw" ||
    item === "onion_raw" ||
    item === "cheese_raw"
  );
}

export function getChoppedResult(item: ItemKind): ItemKind | null {
  switch (item) {
    case "lettuce_raw": return "lettuce_chopped";
    case "tomato_raw": return "tomato_chopped";
    case "onion_raw": return "onion_chopped";
    case "cheese_raw": return "cheese_sliced";
    default: return null;
  }
}

export function isCookableRaw(item: ItemKind): boolean {
  return item === "egg_raw" || item === "patty_raw" || item === "mushroom_raw";
}

export function getCookedResult(item: ItemKind): ItemKind | null {
  switch (item) {
    case "egg_raw": return "egg_cooked";
    case "patty_raw": return "patty_cooked";
    case "mushroom_raw": return "mushroom_cooked";
    default: return null;
  }
}

export function isCookedItem(item: ItemKind): boolean {
  return item === "egg_cooked" || item === "patty_cooked" || item === "mushroom_cooked";
}

export function getBurntResult(item: ItemKind): ItemKind | null {
  switch (item) {
    case "egg_cooked": return "egg_burnt";
    case "patty_cooked": return "patty_burnt";
    case "mushroom_cooked": return "mushroom_burnt";
    default: return null;
  }
}

export function isBurntItem(item: ItemKind): boolean {
  return item === "egg_burnt" || item === "patty_burnt" || item === "mushroom_burnt";
}

export function canAddToPlate(plateContents: ItemKind[], item: ItemKind): boolean {
  if (
    item === "lettuce_raw" ||
    item === "tomato_raw" ||
    item === "onion_raw" ||
    item === "cheese_raw" ||
    item === "egg_raw" ||
    item === "egg_burnt" ||
    item === "patty_raw" ||
    item === "patty_burnt" ||
    item === "mushroom_raw" ||
    item === "mushroom_burnt"
  ) {
    return false;
  }
  if (plateContents.includes(item)) return false;
  return true;
}

export function plateMatchesRecipe(contents: ItemKind[], recipe: RecipeDef): boolean {
  if (contents.length !== recipe.required.length) return false;
  return recipe.required.every((req) => contents.includes(req));
}

export function getItemLabel(item: ItemKind): string {
  switch (item) {
    case "bread": return "Roti Tawar";
    case "bun": return "Burger Bun";
    case "croissant": return "Croissant";
    case "lettuce_raw": return "Selada";
    case "lettuce_chopped": return "Selada Siap";
    case "tomato_raw": return "Tomat";
    case "tomato_chopped": return "Tomat Iris";
    case "onion_raw": return "Bawang";
    case "onion_chopped": return "Bawang Iris";
    case "cheese_raw": return "Keju";
    case "cheese_sliced": return "Keju Iris";
    case "egg_raw": return "Telur";
    case "egg_cooked": return "Telur Matang";
    case "egg_burnt": return "Telur Gosong!";
    case "patty_raw": return "Patty";
    case "patty_cooked": return "Patty Matang";
    case "patty_burnt": return "Patty Gosong!";
    case "mushroom_raw": return "Jamur";
    case "mushroom_cooked": return "Jamur Tumis";
    case "mushroom_burnt": return "Jamur Gosong!";
  }
}

export function getItemIconPath(item: string): string {
  switch (item) {
    case "bread": return "/assets/cooking/bread.png";
    case "bun": return "/assets/cooking/bun.png";
    case "croissant": return "/assets/cooking/croissant.png";
    case "lettuce_chopped": return "/assets/cooking/lettuce_chopped.png";
    case "tomato_chopped": return "/assets/cooking/tomato_chopped.png";
    case "onion_chopped": return "/assets/cooking/onion_chopped.png";
    case "cheese_sliced": return "/assets/cooking/cheese_sliced.png";
    case "egg_cooked": return "/assets/cooking/egg_cooked.png";
    case "patty_cooked": return "/assets/cooking/patty_cooked.png";
    case "mushroom_cooked": return "/assets/cooking/mushroom_cooked.png";
    default: return "/assets/cooking/plate_empty.png";
  }
}
