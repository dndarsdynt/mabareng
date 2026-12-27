import { AVATAR_MAP } from "./avatars.js";

export const ROOM_CODE_LENGTH = 4;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_PLAYERS_PER_ROOM = 10;
export const RECONNECT_GRACE_MS = 60_000;
export const EMPTY_ROOM_TIMEOUT_MS = 10 * 60_000;
export const NICKNAME_MIN_LENGTH = 2;
export const NICKNAME_MAX_LENGTH = 16;

// Huruf, angka, spasi, dash, dan underscore saja (tanpa emoji / karakter kontrol di MVP, OQ-010).
const NICKNAME_PATTERN = /^[A-Za-z0-9 _-]+$/;
const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function isValidRoomCode(code: string): boolean {
  return ROOM_CODE_PATTERN.test(normalizeRoomCode(code));
}

export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validateNickname(raw: string): { ok: true; value: string } | { ok: false; message: string } {
  const value = normalizeNickname(raw);
  if (value.length === 0) {
    return { ok: false, message: "Nickname wajib diisi." };
  }
  if (value.length < NICKNAME_MIN_LENGTH) {
    return { ok: false, message: `Nickname minimal ${NICKNAME_MIN_LENGTH} karakter.` };
  }
  if (value.length > NICKNAME_MAX_LENGTH) {
    return { ok: false, message: `Nickname maksimal ${NICKNAME_MAX_LENGTH} karakter.` };
  }
  if (!NICKNAME_PATTERN.test(value)) {
    return { ok: false, message: "Gunakan huruf, angka, spasi, tanda hubung (-), atau garis bawah (_) tanpa emoji." };
  }
  return { ok: true, value };
}

export function isValidAvatarId(avatarId: string): boolean {
  return AVATAR_MAP.has(avatarId);
}
