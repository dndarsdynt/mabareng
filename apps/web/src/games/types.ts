import type { ForwardedInput, GameResult, PublicPlayer } from "@party/shared";

export interface ActiveOrderHUD {
  uid: string;
  recipeId: string;
  title: string;
  ingredients: string[];
  points: number;
  remainingSec: number;
  durationSec: number;
}

export interface CookingHUDState {
  timeRemainingSec: number;
  durationSec: number;
  score: number;
  ordersServed: number;
  orders: ActiveOrderHUD[];
  feedbackText: string | null;
}

export interface HarvestPlayerHUD {
  id: string;
  nickname: string;
  colorHex: string;
  score: number;
  carryingCount: number;
  isLeader: boolean;
  connected: boolean;
}

export interface HarvestHUDState {
  timeRemainingSec: number;
  durationSec: number;
  isGoldenRush: boolean;
  players: HarvestPlayerHUD[];
  feedbackText: string | null;
}

export interface GameHostCallbacks {
  onFinish: (result: GameResult) => void;
  onHudUpdate?: (hud: CookingHUDState) => void;
  onHarvestHudUpdate?: (hud: HarvestHUDState) => void;
}

export interface GameInstance {
  handleInput(playerId: string, event: ForwardedInput): void;
  handlePlayerDisconnected(playerId: string): void;
  handlePlayerReconnected(playerId: string): void;
  setMuted(muted: boolean): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}

export interface GameModule {
  id: string;
  mount(
    container: HTMLElement,
    participants: PublicPlayer[],
    muted: boolean,
    cb: GameHostCallbacks
  ): GameInstance;
}
