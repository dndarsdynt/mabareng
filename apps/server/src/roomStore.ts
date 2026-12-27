import { randomBytes, randomUUID } from "node:crypto";
import {
  MAX_PLAYERS_PER_ROOM,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  type GameResult,
  type PlayerRole,
  type PublicPlayer,
  type RoomSnapshot,
  type RoomStatus,
} from "@party/shared";

export interface InternalPlayer extends PublicPlayer {
  socketId: string | null;
  sessionToken: string;
  disconnectTimer: NodeJS.Timeout | null;
}

export interface InternalRoom {
  code: string;
  status: RoomStatus;
  screenSocketId: string | null;
  screenToken: string;
  screenConnected: boolean;
  screenDisconnectTimer: NodeJS.Timeout | null;
  emptyRoomTimer: NodeJS.Timeout | null;
  countdownTimer: NodeJS.Timeout | null;
  hostPlayerId: string | null;
  players: Map<string, InternalPlayer>;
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
  createdAt: number;
}

export interface SocketBinding {
  kind: "screen" | "player";
  roomCode: string;
  playerId?: string;
}

function generateCode(): string {
  const bytes = randomBytes(ROOM_CODE_LENGTH);
  let out = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    out += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return out;
}

export class RoomStore {
  private readonly rooms = new Map<string, InternalRoom>();
  private readonly socketBindings = new Map<string, SocketBinding>();

  private allocateUniqueCode(): string {
    for (let attempt = 0; attempt < 100; attempt++) {
      const code = generateCode();
      if (!this.rooms.has(code)) return code;
    }
    throw new Error("Gagal membuat kode room unik. Coba lagi.");
  }

  createRoom(screenSocketId: string): InternalRoom {
    const code = this.allocateUniqueCode();
    const room: InternalRoom = {
      code,
      status: "waiting_host",
      screenSocketId,
      screenToken: randomUUID(),
      screenConnected: true,
      screenDisconnectTimer: null,
      emptyRoomTimer: null,
      countdownTimer: null,
      hostPlayerId: null,
      players: new Map(),
      catalogIndex: 0,
      selectedGameId: null,
      participantIds: [],
      countdownSeconds: null,
      pauseReason: null,
      reconnectDeadlineAt: null,
      lastResult: null,
      sessionScores: {},
      mutedMainAudio: false,
      controllerTestActive: false,
      createdAt: Date.now(),
    };
    this.rooms.set(code, room);
    this.socketBindings.set(screenSocketId, { kind: "screen", roomCode: code });
    return room;
  }

  getRoom(code: string): InternalRoom | undefined {
    return this.rooms.get(code);
  }

  getBinding(socketId: string): SocketBinding | undefined {
    return this.socketBindings.get(socketId);
  }

  bindSocket(socketId: string, binding: SocketBinding): void {
    this.socketBindings.set(socketId, binding);
  }

  unbindSocket(socketId: string): SocketBinding | undefined {
    const binding = this.socketBindings.get(socketId);
    this.socketBindings.delete(socketId);
    return binding;
  }

  // Penetapan host bersifat atomik (sinkron tanpa await di dalam blok ini, FR-011 / BR-004).
  addPlayer(
    room: InternalRoom,
    socketId: string,
    nickname: string,
    avatarId: string
  ): { ok: true; player: InternalPlayer } | { ok: false; code: string; message: string } {
    if (room.status === "closed") {
      return { ok: false, code: "ROOM_CLOSED", message: "Room ini sudah ditutup." };
    }
    if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
      return { ok: false, code: "ROOM_FULL", message: `Room sudah penuh (maksimal ${MAX_PLAYERS_PER_ROOM} HP).` };
    }

    const lowerNick = nickname.toLowerCase();
    for (const existing of room.players.values()) {
      if (existing.nickname.toLowerCase() === lowerNick) {
        return { ok: false, code: "NICKNAME_TAKEN", message: `Nickname "${nickname}" sudah dipakai di room ini.` };
      }
      if (existing.avatarId === avatarId) {
        return { ok: false, code: "AVATAR_TAKEN", message: "Avatar itu sudah dipilih pemain lain." };
      }
    }

    const isFirst = room.hostPlayerId === null;
    const role: PlayerRole = isFirst ? "host" : "player";
    const player: InternalPlayer = {
      id: randomUUID(),
      nickname,
      avatarId,
      role,
      connected: true,
      joinedAt: Date.now(),
      socketId,
      sessionToken: randomUUID(),
      disconnectTimer: null,
    };

    room.players.set(player.id, player);
    if (isFirst) {
      room.hostPlayerId = player.id;
      if (room.status === "waiting_host") {
        room.status = "lobby";
      }
    }

    this.socketBindings.set(socketId, {
      kind: "player",
      roomCode: room.code,
      playerId: player.id,
    });

    return { ok: true, player };
  }

  removePlayer(room: InternalRoom, playerId: string): InternalPlayer | undefined {
    const player = room.players.get(playerId);
    if (!player) return undefined;
    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = null;
    }
    if (player.socketId) {
      this.socketBindings.delete(player.socketId);
    }
    room.players.delete(playerId);
    room.participantIds = room.participantIds.filter((id) => id !== playerId);
    if (room.players.size === 0 && room.hostPlayerId !== playerId) {
      room.status = "waiting_host";
    }
    return player;
  }

  deleteRoom(code: string): InternalRoom | undefined {
    const room = this.rooms.get(code);
    if (!room) return undefined;
    room.status = "closed";
    if (room.emptyRoomTimer) clearTimeout(room.emptyRoomTimer);
    if (room.countdownTimer) clearInterval(room.countdownTimer);
    if (room.screenDisconnectTimer) clearTimeout(room.screenDisconnectTimer);
    if (room.screenSocketId) this.socketBindings.delete(room.screenSocketId);
    for (const p of room.players.values()) {
      if (p.disconnectTimer) clearTimeout(p.disconnectTimer);
      if (p.socketId) this.socketBindings.delete(p.socketId);
    }
    this.rooms.delete(code);
    return room;
  }

  toSnapshot(room: InternalRoom): RoomSnapshot {
    const players: PublicPlayer[] = [...room.players.values()]
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatarId: p.avatarId,
        role: p.role,
        connected: p.connected,
        joinedAt: p.joinedAt,
      }));

    return {
      code: room.code,
      status: room.status,
      hostPlayerId: room.hostPlayerId,
      screenConnected: room.screenConnected,
      players,
      catalogIndex: room.catalogIndex,
      selectedGameId: room.selectedGameId,
      participantIds: [...room.participantIds],
      countdownSeconds: room.countdownSeconds,
      pauseReason: room.pauseReason,
      reconnectDeadlineAt: room.reconnectDeadlineAt,
      lastResult: room.lastResult,
      sessionScores: { ...room.sessionScores },
      mutedMainAudio: room.mutedMainAudio,
      controllerTestActive: room.controllerTestActive,
    };
  }
}
