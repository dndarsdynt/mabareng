import type { GameModule } from "./types";

export async function loadGameModule(gameId: string): Promise<GameModule | null> {
  if (gameId === "dapur-santai") {
    const mod = await import("./cooking3d/index");
    return mod.cooking3DGameModule;
  }
  if (gameId === "rebut-panen") {
    const mod = await import("./harvest3d/index");
    return mod.harvest3DGameModule;
  }
  return null;
}
