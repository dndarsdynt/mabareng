import type { Ack, GameResult, RoomCloseReason, RoomSnapshot } from "./models.js";

export interface RoomCreateResponse {
  code: string;
  screenToken: string;
  snapshot: RoomSnapshot;
}

export interface RoomCheckResponse {
  code: string;
  status: RoomSnapshot["status"];
  playerCount: number;
  maxPlayers: number;
  isFull: boolean;
  takenAvatarIds: string[];
}

export interface PlayerJoinPayload {
  code: string;
  nickname: string;
  avatarId: string;
}

export interface PlayerJoinResponse {
  playerId: string;
  sessionToken: string;
  snapshot: RoomSnapshot;
}

export interface PlayerResumePayload {
  code: string;
  sessionToken: string;
}

export interface ScreenResumePayload {
  code: string;
  screenToken: string;
}

export interface PlayerKickPayload {
  targetPlayerId: string;
}

export interface AudioMutePayload {
  muted: boolean;
}

export interface JoystickPayload {
  x: number; // -1..1
  y: number; // -1..1
}

export interface ButtonInputPayload {
  buttonId: string;
  pressed: boolean;
}

export type ForwardedInput =
  | { playerId: string; type: "joystick"; payload: JoystickPayload }
  | { playerId: string; type: "button"; payload: ButtonInputPayload };

export interface ClientToServerEvents {
  "room:create": (cb: (ack: Ack<RoomCreateResponse>) => void) => void;
  "room:resume_screen": (payload: ScreenResumePayload, cb: (ack: Ack<{ snapshot: RoomSnapshot; notice?: string }>) => void) => void;
  "room:close": (cb: (ack: Ack<{ closed: true }>) => void) => void;
  "room:check": (payload: { code: string }, cb: (ack: Ack<RoomCheckResponse>) => void) => void;
  "player:join": (payload: PlayerJoinPayload, cb: (ack: Ack<PlayerJoinResponse>) => void) => void;
  "player:resume": (payload: PlayerResumePayload, cb: (ack: Ack<{ playerId: string; snapshot: RoomSnapshot }>) => void) => void;
  "player:leave": (cb: (ack: Ack<{ left: true }>) => void) => void;
  "player:kick": (payload: PlayerKickPayload, cb: (ack: Ack<{ kickedPlayerId: string }>) => void) => void;
  "audio:set_mute": (payload: AudioMutePayload, cb: (ack: Ack<{ muted: boolean }>) => void) => void;
  "test:set_mode": (payload: { active: boolean }, cb: (ack: Ack<{ active: boolean }>) => void) => void;
  "catalog:open": (cb: (ack: Ack<{ status: RoomSnapshot["status"] }>) => void) => void;
  "catalog:move": (payload: { dir: -1 | 1 }, cb: (ack: Ack<{ catalogIndex: number }>) => void) => void;
  "catalog:select": (payload: { gameId?: string }, cb: (ack: Ack<{ selectedGameId: string }>) => void) => void;
  "catalog:back": (cb: (ack: Ack<{ status: RoomSnapshot["status"]; selectedGameId: string | null }>) => void) => void;
  "round:prepare": (cb: (ack: Ack<{ status: RoomSnapshot["status"]; participantIds: string[]; notice?: string }>) => void) => void;
  "round:toggle_participant": (payload: { playerId: string }, cb: (ack: Ack<{ participantIds: string[] }>) => void) => void;
  "round:confirm_participants": (cb: (ack: Ack<{ status: RoomSnapshot["status"]; notice?: string }>) => void) => void;
  "round:end_early": (cb: (ack: Ack<{ status: RoomSnapshot["status"] }>) => void) => void;
  "round:replay": (cb: (ack: Ack<{ status: RoomSnapshot["status"] }>) => void) => void;
  "round:return_catalog": (cb: (ack: Ack<{ status: RoomSnapshot["status"] }>) => void) => void;
  "game:finished": (payload: GameResult, cb: (ack: Ack<{ status: RoomSnapshot["status"] }>) => void) => void;
  "input:joystick": (payload: JoystickPayload) => void;
  "input:button": (payload: ButtonInputPayload) => void;
}

export interface ServerToClientEvents {
  "room:snapshot": (snapshot: RoomSnapshot) => void;
  "room:closed": (payload: { reason: RoomCloseReason; message: string }) => void;
  "player:kicked": (payload: { reason: "kicked_by_host"; message: string }) => void;
  "player:disconnected_game": (payload: { playerId: string }) => void;
  "room:notice": (payload: { message: string }) => void;
  "input:forward": (event: ForwardedInput) => void;
}
