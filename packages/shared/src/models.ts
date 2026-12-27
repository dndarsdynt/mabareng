export type RoomStatus =
  | "waiting_host"
  | "lobby"
  | "catalog"
  | "selecting_players"
  | "countdown"
  | "playing"
  | "paused"
  | "results"
  | "closed";

export type PlayerRole = "host" | "player";

export type RoomCloseReason =
  | "host_left"
  | "host_timeout"
  | "screen_closed"
  | "screen_timeout"
  | "empty_timeout";

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatarId: string;
  role: PlayerRole;
  connected: boolean;
  joinedAt: number;
}

export interface GameResult {
  gameId: string;
  mode: "cooperative" | "competitive";
  score: number;
  winnerPlayerIds?: string[];
  summaryText: string;
  completedAt: number;
}

export interface RoomSnapshot {
  code: string;
  status: RoomStatus;
  hostPlayerId: string | null;
  screenConnected: boolean;
  players: PublicPlayer[];
  catalogIndex: number;
  selectedGameId: string | null;
  participantIds: string[];
  countdownSeconds: number | null;
  pauseReason: "host_disconnected" | "screen_disconnected" | null;
  reconnectDeadlineAt: number | null;
  lastResult: GameResult | null;
  sessionScores: Record<string, number>;
  mutedMainAudio: boolean;
  controllerTestActive: boolean;
}

export interface AckError {
  code: string;
  message: string;
}

export type Ack<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: AckError };
