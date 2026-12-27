import type { GameModule } from "../types";
import { mountCooking3DGame } from "./Cooking3DScene";

export const cooking3DGameModule: GameModule = {
  id: "dapur-santai",
  mount: mountCooking3DGame,
};
