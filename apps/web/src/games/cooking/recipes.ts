export type ItemKind =
  | "bread"
  | "lettuce_raw"
  | "lettuce_chopped"
  | "egg_raw"
  | "egg_cooked"
  | "egg_burnt";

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
    durationSec: 45,
    points: 100,
  },
  {
    id: "roti-telur",
    title: "Roti Telur",
    required: ["bread", "egg_cooked"],
    durationSec: 50,
    points: 140,
  },
  {
    id: "roti-komplit",
    title: "Roti Komplit",
    required: ["bread", "lettuce_chopped", "egg_cooked"],
    durationSec: 65,
    points: 200,
  },
] as const;

export function canAddToPlate(plateContents: ItemKind[], item: ItemKind): boolean {
  if (item === "lettuce_raw" || item === "egg_raw" || item === "egg_burnt") return false;
  if (plateContents.includes(item)) return false;
  return true;
}

export function plateMatchesRecipe(contents: ItemKind[], recipe: RecipeDef): boolean {
  if (contents.length !== recipe.required.length) return false;
  return recipe.required.every((req) => contents.includes(req));
}

export function isCompleteSandwich(contents: ItemKind[]): boolean {
  return (
    contents.includes("bread") &&
    contents.includes("lettuce_chopped") &&
    contents.includes("egg_cooked")
  );
}

export function getItemSpriteKey(item: ItemKind): string {
  switch (item) {
    case "bread": return "item_bread";
    case "lettuce_raw": return "item_lettuce_raw";
    case "lettuce_chopped": return "item_lettuce_chopped";
    case "egg_raw": return "item_egg_raw";
    case "egg_cooked": return "item_egg_cooked";
    case "egg_burnt": return "item_egg_burnt";
  }
}

export function getItemIconPath(item: string): string {
  switch (item) {
    case "bread": return "/assets/cooking/bread.png";
    case "lettuce_chopped": return "/assets/cooking/lettuce_chopped.png";
    case "egg_cooked": return "/assets/cooking/egg_cooked.png";
    default: return "/assets/cooking/plate_empty.png";
  }
}
