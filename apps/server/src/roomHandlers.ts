import type { Server, Socket } from "socket.io";
import {
  GAME_CATALOG,
  getCatalogGame,
  isValidAvatarId,
  isValidRoomCode,
  MAX_PLAYERS_PER_ROOM,
  normalizeRoomCode,
  RECONNECT_GRACE_MS,
  validateNickname,
  type ClientToServerEvents,
  type RoomCloseReason,
  type ServerToClientEvents,
} from "@party/shared";
import { RoomStore, type InternalRoom } from "./roomStore.js";
import {
  clearEmptyRoomTimer,
  clearPlayerDisconnectTimer,
  clearScreenDisconnectTimer,
  scheduleEmptyRoomTimer,
  schedulePlayerDisconnectTimer,
  scheduleScreenDisconnectTimer,
} from "./timers.js";

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

const createRate = new Map<string, { count: number; resetAt: number }>();

function allowRoomCreate(socketKey: string): boolean {
  const now = Date.now();
  const entry = createRate.get(socketKey);
  if (!entry || now >= entry.resetAt) {
    createRate.set(socketKey, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count++;
  return true;
}

const CLOSE_MESSAGES: Record<RoomCloseReason, string> = {
  host_left: "Host keluar dari room. Sesi berakhir.",
  host_timeout: "Host tidak kembali dalam 60 detik. Room ditutup.",
  screen_closed: "Layar utama menutup room. Sesi berakhir.",
  screen_timeout: "Layar utama tidak kembali dalam 60 detik. Room ditutup.",
  empty_timeout: "Room ditutup otomatis karena tidak ada pemain.",
};

export function registerRoomHandlers(io: TypedIO, store: RoomStore): void {
  const broadcastSnapshot = (room: InternalRoom) => {
    io.to(room.code).emit("room:snapshot", store.toSnapshot(room));
  };

  const stopCountdown = (room: InternalRoom) => {
    if (room.countdownTimer) {
      clearInterval(room.countdownTimer);
      room.countdownTimer = null;
    }
    room.countdownSeconds = null;
  };

  const startCountdown = (room: InternalRoom) => {
    stopCountdown(room);
    room.pauseReason = null;
    room.reconnectDeadlineAt = null;
    room.status = "countdown";
    room.countdownSeconds = 3;
    broadcastSnapshot(room);

    room.countdownTimer = setInterval(() => {
      const active = store.getRoom(room.code);
      if (!active || active.status !== "countdown") {
        if (active) stopCountdown(active);
        return;
      }
      const next = (active.countdownSeconds ?? 1) - 1;
      if (next <= 0) {
        stopCountdown(active);
        active.status = "playing";
        broadcastSnapshot(active);
      } else {
        active.countdownSeconds = next;
        broadcastSnapshot(active);
      }
    }, 1000);
  };

  const notifyDisconnectInGame = (room: InternalRoom, playerId: string, checkMinPlayers: boolean) => {
    if (room.status !== "playing" && room.status !== "countdown" && room.status !== "paused") return;
    if (!room.participantIds.includes(playerId)) return;

    if (room.screenSocketId) {
      io.to(room.screenSocketId).emit("player:disconnected_game", { playerId });
    }

    if (checkMinPlayers) {
      const game = getCatalogGame(room.selectedGameId);
      const activeConnected = room.participantIds.filter((id) => room.players.get(id)?.connected).length;
      if (game && activeConnected < game.minPlayers) {
        stopCountdown(room);
        room.status = "catalog";
        room.participantIds = [];
        room.pauseReason = null;
        room.reconnectDeadlineAt = null;
        io.to(room.code).emit("room:notice", {
          message: `Ronde dihentikan karena pemain aktif kurang dari ${game.minPlayers}.`,
        });
      }
    }
  };

  const closeRoom = (roomCode: string, reason: RoomCloseReason) => {
    const room = store.deleteRoom(roomCode);
    if (!room) return;
    io.to(roomCode).emit("room:closed", {
      reason,
      message: CLOSE_MESSAGES[reason],
    });
    io.in(roomCode).socketsLeave(roomCode);
  };

  const detachCurrentBinding = (socket: TypedSocket) => {
    const binding = store.unbindSocket(socket.id);
    if (!binding) return;
    socket.leave(binding.roomCode);
    const room = store.getRoom(binding.roomCode);
    if (!room) return;
    if (binding.kind === "screen" && room.screenSocketId === socket.id) {
      room.screenSocketId = null;
      room.screenConnected = false;
    } else if (binding.kind === "player" && binding.playerId) {
      const p = room.players.get(binding.playerId);
      if (p && p.socketId === socket.id) {
        p.socketId = null;
        p.connected = false;
      }
    }
  };

  io.on("connection", (socket: TypedSocket) => {
    socket.on("room:create", (cb) => {
      const rateKey = socket.handshake.address || socket.id;
      if (!allowRoomCreate(rateKey)) {
        cb({
          ok: false,
          error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan buat room. Tunggu sebentar." },
        });
        return;
      }

      detachCurrentBinding(socket);
      const room = store.createRoom(socket.id);
      socket.join(room.code);
      scheduleEmptyRoomTimer(room, () => closeRoom(room.code, "empty_timeout"));

      cb({
        ok: true,
        data: {
          code: room.code,
          screenToken: room.screenToken,
          snapshot: store.toSnapshot(room),
        },
      });
    });

    socket.on("room:resume_screen", (payload, cb) => {
      const code = normalizeRoomCode(payload?.code ?? "");
      if (!isValidRoomCode(code)) {
        cb({ ok: false, error: { code: "INVALID_CODE", message: "Kode room tidak valid." } });
        return;
      }
      const room = store.getRoom(code);
      if (!room || room.screenToken !== payload?.screenToken) {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Room tidak ditemukan atau sudah berakhir." } });
        return;
      }

      if (room.screenSocketId && room.screenSocketId !== socket.id) {
        store.unbindSocket(room.screenSocketId);
      }

      clearScreenDisconnectTimer(room);
      room.screenSocketId = socket.id;
      room.screenConnected = true;
      store.bindSocket(socket.id, { kind: "screen", roomCode: room.code });
      socket.join(room.code);

      // Kebijakan OQ-012: jika laptop refresh saat ronde aktif, kembalikan ke lobby secara bersih.
      let notice: string | undefined;
      if (room.status === "countdown" || room.status === "playing" || room.status === "paused") {
        room.status = room.hostPlayerId ? "lobby" : "waiting_host";
        room.participantIds = [];
        room.countdownSeconds = null;
        room.pauseReason = null;
        room.reconnectDeadlineAt = null;
        notice = "Ronde dihentikan karena layar utama dimuat ulang.";
        io.to(room.code).emit("room:notice", { message: notice });
      }

      broadcastSnapshot(room);
      cb({ ok: true, data: { snapshot: store.toSnapshot(room), notice } });
    });

    socket.on("room:close", (cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "screen") {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Hanya layar utama yang bisa menutup room ini." } });
        return;
      }
      closeRoom(binding.roomCode, "screen_closed");
      cb({ ok: true, data: { closed: true } });
    });

    socket.on("room:check", (payload, cb) => {
      const code = normalizeRoomCode(payload?.code ?? "");
      if (!isValidRoomCode(code)) {
        cb({ ok: false, error: { code: "INVALID_CODE", message: "Format kode room harus 4 huruf/angka." } });
        return;
      }
      const room = store.getRoom(code);
      if (!room || room.status === "closed") {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Kode room tidak ditemukan atau sudah ditutup." } });
        return;
      }
      const takenAvatarIds = [...room.players.values()].map((p) => p.avatarId);
      cb({
        ok: true,
        data: {
          code: room.code,
          status: room.status,
          playerCount: room.players.size,
          maxPlayers: MAX_PLAYERS_PER_ROOM,
          isFull: room.players.size >= MAX_PLAYERS_PER_ROOM,
          takenAvatarIds,
        },
      });
    });

    socket.on("player:join", (payload, cb) => {
      const code = normalizeRoomCode(payload?.code ?? "");
      if (!isValidRoomCode(code)) {
        cb({ ok: false, error: { code: "INVALID_CODE", message: "Kode room tidak valid." } });
        return;
      }
      const room = store.getRoom(code);
      if (!room || room.status === "closed") {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Kode room tidak ditemukan atau sudah ditutup." } });
        return;
      }

      const nickResult = validateNickname(payload?.nickname ?? "");
      if (!nickResult.ok) {
        cb({ ok: false, error: { code: "INVALID_NICKNAME", message: nickResult.message } });
        return;
      }
      if (!isValidAvatarId(payload?.avatarId ?? "")) {
        cb({ ok: false, error: { code: "INVALID_AVATAR", message: "Pilih salah satu avatar bawaan." } });
        return;
      }

      detachCurrentBinding(socket);
      const joinResult = store.addPlayer(room, socket.id, nickResult.value, payload.avatarId);
      if (!joinResult.ok) {
        cb({ ok: false, error: { code: joinResult.code, message: joinResult.message } });
        return;
      }

      clearEmptyRoomTimer(room);
      socket.join(room.code);
      broadcastSnapshot(room);

      cb({
        ok: true,
        data: {
          playerId: joinResult.player.id,
          sessionToken: joinResult.player.sessionToken,
          snapshot: store.toSnapshot(room),
        },
      });
    });

    socket.on("player:resume", (payload, cb) => {
      const code = normalizeRoomCode(payload?.code ?? "");
      const room = store.getRoom(code);
      if (!room || room.status === "closed") {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Room sudah ditutup atau tidak ditemukan." } });
        return;
      }
      const player = [...room.players.values()].find((p) => p.sessionToken === payload?.sessionToken);
      if (!player) {
        cb({ ok: false, error: { code: "SESSION_EXPIRED", message: "Sesi sudah habis. Silakan bergabung ulang." } });
        return;
      }

      if (player.socketId && player.socketId !== socket.id) {
        store.unbindSocket(player.socketId);
      }
      clearPlayerDisconnectTimer(player);
      player.socketId = socket.id;
      player.connected = true;
      store.bindSocket(socket.id, { kind: "player", roomCode: room.code, playerId: player.id });
      socket.join(room.code);

      if (player.role === "host" && room.pauseReason === "host_disconnected") {
        room.pauseReason = null;
        room.reconnectDeadlineAt = null;
        if (room.status === "paused") {
          startCountdown(room);
          cb({ ok: true, data: { playerId: player.id, snapshot: store.toSnapshot(room) } });
          return;
        }
      }

      broadcastSnapshot(room);
      cb({ ok: true, data: { playerId: player.id, snapshot: store.toSnapshot(room) } });
    });

    socket.on("player:leave", (cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "player" || !binding.playerId) {
        cb({ ok: false, error: { code: "NOT_IN_ROOM", message: "Kamu tidak sedang berada di room." } });
        return;
      }
      const room = store.getRoom(binding.roomCode);
      if (!room) {
        cb({ ok: true, data: { left: true } });
        return;
      }
      const player = room.players.get(binding.playerId);
      if (!player) {
        cb({ ok: true, data: { left: true } });
        return;
      }

      // FR-015: Host yang sengaja keluar langsung menutup room.
      if (player.role === "host") {
        closeRoom(room.code, "host_left");
        cb({ ok: true, data: { left: true } });
        return;
      }

      const wasPlaying = room.status === "playing" || room.status === "countdown" || room.status === "paused";
      const wasParticipant = room.participantIds.includes(player.id);
      store.removePlayer(room, player.id);
      socket.leave(room.code);
      if (wasPlaying && wasParticipant) {
        notifyDisconnectInGame(room, player.id, true);
      }
      broadcastSnapshot(room);
      cb({ ok: true, data: { left: true } });
    });

    socket.on("player:kick", (payload, cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "player" || !binding.playerId) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Aksi ini hanya untuk Host." } });
        return;
      }
      const room = store.getRoom(binding.roomCode);
      if (!room || room.hostPlayerId !== binding.playerId) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Hanya Host yang bisa mengeluarkan pemain." } });
        return;
      }
      const targetId = payload?.targetPlayerId;
      if (!targetId || targetId === room.hostPlayerId) {
        cb({ ok: false, error: { code: "INVALID_TARGET", message: "Tidak bisa mengeluarkan Host." } });
        return;
      }
      const target = room.players.get(targetId);
      if (!target) {
        cb({ ok: false, error: { code: "PLAYER_NOT_FOUND", message: "Pemain tidak ditemukan di room." } });
        return;
      }

      const targetSocketId = target.socketId;
      const wasParticipant = room.participantIds.includes(targetId);
      store.removePlayer(room, targetId);
      if (wasParticipant) {
        notifyDisconnectInGame(room, targetId, true);
      }
      if (targetSocketId) {
        const targetSocket = io.sockets.sockets.get(targetSocketId);
        if (targetSocket) {
          targetSocket.emit("player:kicked", {
            reason: "kicked_by_host",
            message: "Kamu dikeluarkan dari room oleh Host.",
          });
          targetSocket.leave(room.code);
        }
      }

      broadcastSnapshot(room);
      cb({ ok: true, data: { kickedPlayerId: targetId } });
    });

    socket.on("audio:set_mute", (payload, cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Tidak terhubung ke room." } });
        return;
      }
      const room = store.getRoom(binding.roomCode);
      if (!room) {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Room tidak ditemukan." } });
        return;
      }
      // OQ-011: hanya layar utama atau Host yang mengatur mute audio utama room.
      const isAllowed = binding.kind === "screen" || binding.playerId === room.hostPlayerId;
      if (!isAllowed) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Hanya Host atau layar utama yang mengatur audio room." } });
        return;
      }
      room.mutedMainAudio = Boolean(payload?.muted);
      broadcastSnapshot(room);
      cb({ ok: true, data: { muted: room.mutedMainAudio } });
    });

    socket.on("test:set_mode", (payload, cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Tidak terhubung ke room." } });
        return;
      }
      const room = store.getRoom(binding.roomCode);
      if (!room) {
        cb({ ok: false, error: { code: "ROOM_NOT_FOUND", message: "Room tidak ditemukan." } });
        return;
      }
      const isAllowed = binding.kind === "screen" || binding.playerId === room.hostPlayerId;
      if (!isAllowed) {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Hanya Host atau layar utama yang bisa membuka uji controller." } });
        return;
      }
      room.controllerTestActive = Boolean(payload?.active);
      broadcastSnapshot(room);
      cb({ ok: true, data: { active: room.controllerTestActive } });
    });

    // Helper validasi khusus Host (FR-014, NFR-009, AC-018)
    const requireHostRoom = (socketId: string): { ok: true; room: InternalRoom } | { ok: false; code: string; message: string } => {
      const binding = store.getBinding(socketId);
      if (!binding || binding.kind !== "player" || !binding.playerId) {
        return { ok: false, code: "FORBIDDEN", message: "Perintah ini hanya bisa dilakukan oleh Host." };
      }
      const room = store.getRoom(binding.roomCode);
      if (!room || room.status === "closed") {
        return { ok: false, code: "ROOM_NOT_FOUND", message: "Room tidak ditemukan atau sudah ditutup." };
      }
      if (room.hostPlayerId !== binding.playerId) {
        return { ok: false, code: "FORBIDDEN", message: "Hanya Host yang dapat memilih atau memulai game." };
      }
      return { ok: true, room };
    };

    socket.on("catalog:open", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      room.controllerTestActive = false;
      room.status = "catalog";
      room.selectedGameId = null;
      room.participantIds = [];
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status } });
    });

    socket.on("catalog:move", (payload, cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      if (room.status !== "catalog" || room.selectedGameId !== null) {
        cb({ ok: false, error: { code: "INVALID_STATE", message: "Navigasi katalog hanya aktif saat melihat daftar game." } });
        return;
      }
      const dir = payload?.dir === -1 ? -1 : payload?.dir === 1 ? 1 : 0;
      const next = Math.max(0, Math.min(GAME_CATALOG.length - 1, room.catalogIndex + dir));
      room.catalogIndex = next;
      broadcastSnapshot(room);
      cb({ ok: true, data: { catalogIndex: next } });
    });

    socket.on("catalog:select", (payload, cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      if (room.status !== "catalog") {
        cb({ ok: false, error: { code: "INVALID_STATE", message: "Katalog belum dibuka." } });
        return;
      }
      const requestedId = payload?.gameId;
      const game = requestedId ? getCatalogGame(requestedId) : GAME_CATALOG[room.catalogIndex];
      if (!game) {
        cb({ ok: false, error: { code: "GAME_NOT_FOUND", message: "Game tidak ditemukan di katalog." } });
        return;
      }
      const idx = GAME_CATALOG.findIndex((g) => g.id === game.id);
      if (idx >= 0) room.catalogIndex = idx;
      room.selectedGameId = game.id;
      broadcastSnapshot(room);
      cb({ ok: true, data: { selectedGameId: game.id } });
    });

    socket.on("catalog:back", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      if (room.status === "selecting_players") {
        room.status = "catalog";
        room.participantIds = [];
      } else if (room.status === "catalog" && room.selectedGameId !== null) {
        room.selectedGameId = null;
      } else if (room.status === "catalog") {
        room.status = "lobby";
      }
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status, selectedGameId: room.selectedGameId } });
    });

    socket.on("round:prepare", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      const game = getCatalogGame(room.selectedGameId);
      if (!game) {
        cb({ ok: false, error: { code: "GAME_NOT_FOUND", message: "Pilih game terlebih dahulu." } });
        return;
      }
      const connectedPlayers = [...room.players.values()].filter((p) => p.connected);
      if (connectedPlayers.length < game.minPlayers) {
        cb({
          ok: false,
          error: {
            code: "NOT_ENOUGH_PLAYERS",
            message: `${game.title} membutuhkan minimal ${game.minPlayers} pemain (saat ini ${connectedPlayers.length} terhubung).`,
          },
        });
        return;
      }

      if (connectedPlayers.length > game.maxPlayers) {
        room.participantIds = connectedPlayers
          .sort((a, b) => a.joinedAt - b.joinedAt)
          .slice(0, game.maxPlayers)
          .map((p) => p.id);
        room.status = "selecting_players";
        broadcastSnapshot(room);
        cb({ ok: true, data: { status: room.status, participantIds: [...room.participantIds] } });
        return;
      }

      room.participantIds = connectedPlayers.map((p) => p.id);
      if (game.status === "ready") {
        room.lastResult = null;
        startCountdown(room);
        cb({ ok: true, data: { status: room.status, participantIds: [...room.participantIds] } });
        return;
      }
      const notice = `${game.title} lolos validasi ${room.participantIds.length} peserta. Gameplay 2D belum tersedia.`;
      io.to(room.code).emit("room:notice", { message: notice });
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status, participantIds: [...room.participantIds], notice } });
    });

    socket.on("round:toggle_participant", (payload, cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      if (room.status !== "selecting_players") {
        cb({ ok: false, error: { code: "INVALID_STATE", message: "Pemilihan peserta tidak sedang aktif." } });
        return;
      }
      const game = getCatalogGame(room.selectedGameId);
      if (!game) {
        cb({ ok: false, error: { code: "GAME_NOT_FOUND", message: "Game tidak ditemukan." } });
        return;
      }
      const targetId = payload?.playerId;
      if (!targetId || !room.players.has(targetId)) {
        cb({ ok: false, error: { code: "PLAYER_NOT_FOUND", message: "Pemain tidak ditemukan." } });
        return;
      }

      if (room.participantIds.includes(targetId)) {
        room.participantIds = room.participantIds.filter((id) => id !== targetId);
      } else {
        if (room.participantIds.length >= game.maxPlayers) {
          cb({
            ok: false,
            error: {
              code: "MAX_PARTICIPANTS",
              message: `Maksimal ${game.maxPlayers} peserta untuk ${game.title}. Lepas satu pemain dulu.`,
            },
          });
          return;
        }
        room.participantIds = [...room.participantIds, targetId];
      }
      broadcastSnapshot(room);
      cb({ ok: true, data: { participantIds: [...room.participantIds] } });
    });

    socket.on("round:confirm_participants", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      const game = getCatalogGame(room.selectedGameId);
      if (!game) {
        cb({ ok: false, error: { code: "GAME_NOT_FOUND", message: "Game tidak ditemukan." } });
        return;
      }
      const validIds = room.participantIds.filter((id) => room.players.get(id)?.connected);
      if (validIds.length < game.minPlayers || validIds.length > game.maxPlayers) {
        cb({
          ok: false,
          error: {
            code: "INVALID_PARTICIPANT_COUNT",
            message: `Pilih antara ${game.minPlayers} sampai ${game.maxPlayers} peserta yang terhubung.`,
          },
        });
        return;
      }
      room.participantIds = validIds;
      if (game.status === "ready") {
        room.lastResult = null;
        startCountdown(room);
        cb({ ok: true, data: { status: room.status } });
        return;
      }
      const notice = `${validIds.length} peserta dipilih untuk ${game.title}. Gameplay 2D belum tersedia.`;
      io.to(room.code).emit("room:notice", { message: notice });
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status, notice } });
    });

    socket.on("round:end_early", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      stopCountdown(room);
      room.status = "catalog";
      room.selectedGameId = null;
      room.participantIds = [];
      room.pauseReason = null;
      room.reconnectDeadlineAt = null;
      io.to(room.code).emit("room:notice", { message: "Ronde diakhiri oleh Host." });
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status } });
    });

    socket.on("round:return_catalog", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      stopCountdown(room);
      room.status = "catalog";
      room.selectedGameId = null;
      room.participantIds = [];
      room.lastResult = null;
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status } });
    });

    socket.on("round:replay", (cb) => {
      const auth = requireHostRoom(socket.id);
      if (!auth.ok) {
        cb({ ok: false, error: { code: auth.code, message: auth.message } });
        return;
      }
      const { room } = auth;
      const game = getCatalogGame(room.selectedGameId);
      if (!game || game.status !== "ready") {
        cb({ ok: false, error: { code: "GAME_NOT_FOUND", message: "Game tidak tersedia untuk diulang." } });
        return;
      }
      const connectedPlayers = [...room.players.values()].filter((p) => p.connected);
      if (connectedPlayers.length < game.minPlayers) {
        cb({
          ok: false,
          error: {
            code: "NOT_ENOUGH_PLAYERS",
            message: `${game.title} membutuhkan minimal ${game.minPlayers} pemain.`,
          },
        });
        return;
      }
      if (connectedPlayers.length > game.maxPlayers) {
        room.participantIds = connectedPlayers.sort((a, b) => a.joinedAt - b.joinedAt).slice(0, game.maxPlayers).map((p) => p.id);
        room.status = "selecting_players";
        broadcastSnapshot(room);
        cb({ ok: true, data: { status: room.status } });
        return;
      }
      room.participantIds = connectedPlayers.map((p) => p.id);
      room.lastResult = null;
      startCountdown(room);
      cb({ ok: true, data: { status: room.status } });
    });

    socket.on("game:finished", (result, cb) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "screen") {
        cb({ ok: false, error: { code: "FORBIDDEN", message: "Hanya layar utama yang dapat mengirim hasil game." } });
        return;
      }
      const room = store.getRoom(binding.roomCode);
      if (!room || room.status !== "playing") {
        cb({ ok: false, error: { code: "INVALID_STATE", message: "Tidak ada ronde yang sedang berjalan." } });
        return;
      }
      const safeScore = Math.max(0, Math.round(Number(result?.score) || 0));
      room.lastResult = {
        gameId: result.gameId,
        mode: result.mode,
        score: safeScore,
        winnerPlayerIds: result.winnerPlayerIds,
        summaryText: String(result.summaryText || "").slice(0, 140),
        completedAt: Date.now(),
      };
      for (const pid of room.participantIds) {
        room.sessionScores[pid] = (room.sessionScores[pid] ?? 0) + safeScore;
      }
      stopCountdown(room);
      room.status = "results";
      broadcastSnapshot(room);
      cb({ ok: true, data: { status: room.status } });
    });

    socket.on("input:joystick", (payload) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "player" || !binding.playerId) return;
      const room = store.getRoom(binding.roomCode);
      if (!room || !room.screenSocketId) return;
      if (!room.controllerTestActive && room.status !== "playing" && room.status !== "catalog") return;

      const rawX = typeof payload?.x === "number" && Number.isFinite(payload.x) ? payload.x : 0;
      const rawY = typeof payload?.y === "number" && Number.isFinite(payload.y) ? payload.y : 0;
      const mag = Math.hypot(rawX, rawY);
      const scale = mag > 1 ? 1 / mag : 1;
      const x = Math.round(rawX * scale * 1000) / 1000;
      const y = Math.round(rawY * scale * 1000) / 1000;

      // Diteruskan hanya ke layar utama (laptop) via volatile agar paket lama tidak menumpuk.
      const screenSocket = io.sockets.sockets.get(room.screenSocketId);
      if (!screenSocket) return;
      screenSocket.volatile.emit("input:forward", {
        playerId: binding.playerId,
        type: "joystick",
        payload: { x, y },
      });
    });

    socket.on("input:button", (payload) => {
      const binding = store.getBinding(socket.id);
      if (!binding || binding.kind !== "player" || !binding.playerId) return;
      const room = store.getRoom(binding.roomCode);
      if (!room || !room.screenSocketId) return;
      if (!room.controllerTestActive && room.status !== "playing" && room.status !== "catalog") return;

      const buttonId = typeof payload?.buttonId === "string" ? payload.buttonId.slice(0, 24) : "";
      if (!buttonId) return;

      const screenSocket = io.sockets.sockets.get(room.screenSocketId);
      if (!screenSocket) return;
      // Reliable emit agar tekanan tombol tidak hilang.
      screenSocket.emit("input:forward", {
        playerId: binding.playerId,
        type: "button",
        payload: { buttonId, pressed: Boolean(payload?.pressed) },
      });
    });

    socket.on("disconnect", () => {
      const binding = store.unbindSocket(socket.id);
      if (!binding) return;
      const room = store.getRoom(binding.roomCode);
      if (!room || room.status === "closed") return;

      if (binding.kind === "screen" && room.screenSocketId === socket.id) {
        room.screenSocketId = null;
        room.screenConnected = false;
        scheduleScreenDisconnectTimer(room, () => closeRoom(room.code, "screen_timeout"));
        broadcastSnapshot(room);
        return;
      }

      if (binding.kind === "player" && binding.playerId) {
        const player = room.players.get(binding.playerId);
        if (!player || player.socketId !== socket.id) return;
        player.socketId = null;
        player.connected = false;
        if (player.role === "host") {
          room.reconnectDeadlineAt = Date.now() + RECONNECT_GRACE_MS;
          if (room.status === "playing" || room.status === "countdown") {
            stopCountdown(room);
            room.status = "paused";
            room.pauseReason = "host_disconnected";
          }
        }
        // OQ-005 & AC-022: beri tahu game agar item dipegang dijatuhkan & cek batas min pemain
        notifyDisconnectInGame(room, player.id, player.role !== "host");
        schedulePlayerDisconnectTimer(player, () => {
          const activeRoom = store.getRoom(binding.roomCode);
          if (!activeRoom || activeRoom.status === "closed") return;
          if (player.role === "host") {
            closeRoom(activeRoom.code, "host_timeout");
          } else {
            store.removePlayer(activeRoom, player.id);
            broadcastSnapshot(activeRoom);
          }
        });
        broadcastSnapshot(room);
      }
    });
  });
}
