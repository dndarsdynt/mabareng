import type { GameModule } from "../types";
import { mountHarvest3DGame } from "./Harvest3DScene";

export const harvest3DGameModule: GameModule = {
  id: "rebut-panen",
  mount: mountHarvest3DGame,
};
