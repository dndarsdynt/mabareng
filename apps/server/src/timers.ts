import { EMPTY_ROOM_TIMEOUT_MS, RECONNECT_GRACE_MS } from "@party/shared";
import type { InternalPlayer, InternalRoom } from "./roomStore.js";

export function clearEmptyRoomTimer(room: InternalRoom): void {
  if (room.emptyRoomTimer) {
    clearTimeout(room.emptyRoomTimer);
    room.emptyRoomTimer = null;
  }
}

export function scheduleEmptyRoomTimer(room: InternalRoom, onTimeout: () => void): void {
  clearEmptyRoomTimer(room);
  room.emptyRoomTimer = setTimeout(() => {
    room.emptyRoomTimer = null;
    onTimeout();
  }, EMPTY_ROOM_TIMEOUT_MS);
}

export function clearScreenDisconnectTimer(room: InternalRoom): void {
  if (room.screenDisconnectTimer) {
    clearTimeout(room.screenDisconnectTimer);
    room.screenDisconnectTimer = null;
  }
  if (room.pauseReason === "screen_disconnected") {
    room.pauseReason = null;
    room.reconnectDeadlineAt = null;
  }
}

export function scheduleScreenDisconnectTimer(room: InternalRoom, onTimeout: () => void): void {
  clearScreenDisconnectTimer(room);
  room.reconnectDeadlineAt = Date.now() + RECONNECT_GRACE_MS;
  room.screenDisconnectTimer = setTimeout(() => {
    room.screenDisconnectTimer = null;
    onTimeout();
  }, RECONNECT_GRACE_MS);
}

export function clearPlayerDisconnectTimer(player: InternalPlayer): void {
  if (player.disconnectTimer) {
    clearTimeout(player.disconnectTimer);
    player.disconnectTimer = null;
  }
}

export function schedulePlayerDisconnectTimer(player: InternalPlayer, onTimeout: () => void): void {
  clearPlayerDisconnectTimer(player);
  player.disconnectTimer = setTimeout(() => {
    player.disconnectTimer = null;
    onTimeout();
  }, RECONNECT_GRACE_MS);
}
