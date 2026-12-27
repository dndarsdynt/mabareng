const SCREEN_KEY_PREFIX = "party_screen_";
const PLAYER_KEY_PREFIX = "party_player_";

export function saveScreenToken(code: string, token: string): void {
  sessionStorage.setItem(`${SCREEN_KEY_PREFIX}${code.toUpperCase()}`, token);
}

export function getScreenToken(code: string): string | null {
  return sessionStorage.getItem(`${SCREEN_KEY_PREFIX}${code.toUpperCase()}`);
}

export function clearScreenToken(code: string): void {
  sessionStorage.removeItem(`${SCREEN_KEY_PREFIX}${code.toUpperCase()}`);
}

export function savePlayerSession(code: string, playerId: string, sessionToken: string): void {
  sessionStorage.setItem(
    `${PLAYER_KEY_PREFIX}${code.toUpperCase()}`,
    JSON.stringify({ playerId, sessionToken })
  );
}

export function getPlayerSession(code: string): { playerId: string; sessionToken: string } | null {
  const raw = sessionStorage.getItem(`${PLAYER_KEY_PREFIX}${code.toUpperCase()}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { playerId?: string; sessionToken?: string };
    if (parsed.playerId && parsed.sessionToken) {
      return { playerId: parsed.playerId, sessionToken: parsed.sessionToken };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPlayerSession(code: string): void {
  sessionStorage.removeItem(`${PLAYER_KEY_PREFIX}${code.toUpperCase()}`);
}
