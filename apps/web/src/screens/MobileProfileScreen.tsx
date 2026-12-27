import { useEffect, useState, type FormEvent } from "react";
import {
  AVATAR_OPTIONS,
  NICKNAME_MAX_LENGTH,
  validateNickname,
} from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { savePlayerSession } from "../realtime/session";
import { getSocket } from "../realtime/socketClient";

interface MobileProfileScreenProps {
  code: string;
  initialTakenAvatarIds?: string[];
  onBack: () => void;
  onJoined: (playerId: string) => void;
}

export function MobileProfileScreen({
  code,
  initialTakenAvatarIds = [],
  onBack,
  onJoined,
}: MobileProfileScreenProps) {
  const [nickname, setNickname] = useState("");
  const [takenIds, setTakenIds] = useState<string[]>(initialTakenAvatarIds);
  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(() => {
    const firstFree = AVATAR_OPTIONS.find((a) => !initialTakenAvatarIds.includes(a.id));
    return firstFree?.id ?? AVATAR_OPTIONS[0].id;
  });
  const [loadingRoom, setLoadingRoom] = useState(initialTakenAvatarIds.length === 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.timeout(10_000).emit("room:check", { code }, (err, ack) => {
      setLoadingRoom(false);
      if (err || !ack.ok) {
        setError(!err && !ack.ok ? ack.error.message : "Gagal memeriksa room.");
        return;
      }
      if (ack.data.isFull) {
        setError(`Room penuh (maksimal ${ack.data.maxPlayers} HP).`);
        return;
      }
      setTakenIds(ack.data.takenAvatarIds);
      setSelectedAvatarId((prev) => {
        if (!ack.data.takenAvatarIds.includes(prev)) return prev;
        const firstFree = AVATAR_OPTIONS.find((a) => !ack.data.takenAvatarIds.includes(a.id));
        return firstFree?.id ?? prev;
      });
    });
  }, [code]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateNickname(nickname);
    if (!check.ok) {
      setError(check.message);
      return;
    }

    setSubmitting(true);
    getSocket().timeout(10_000).emit(
      "player:join",
      { code, nickname: check.value, avatarId: selectedAvatarId },
      (err, ack) => {
        setSubmitting(false);
        if (err) {
          setError("Koneksi ke server lambat atau terputus. Coba lagi.");
          return;
        }
        if (!ack.ok) {
          setError(ack.error.message);
          if (ack.error.code === "AVATAR_TAKEN") {
            setTakenIds((prev) => (prev.includes(selectedAvatarId) ? prev : [...prev, selectedAvatarId]));
          }
          return;
        }
        savePlayerSession(code, ack.data.playerId, ack.data.sessionToken);
        onJoined(ack.data.playerId);
      }
    );
  };

  return (
    <div className="app-shell">
      <main className="mobile-main" style={{ justifyContent: "flex-start" }}>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
            <Badge tone="info">Room {code}</Badge>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 800 }}>Atur Profil</h1>
          </div>

          <div className="field">
            <label htmlFor="nickname-input" className="field-label">
              Nickname (2 sampai {NICKNAME_MAX_LENGTH} karakter, tanpa emoji)
            </label>
            <input
              id="nickname-input"
              className="input"
              type="text"
              maxLength={NICKNAME_MAX_LENGTH}
              autoComplete="nickname"
              placeholder="Contoh: Raka"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          <fieldset style={{ border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            <legend className="field-label" style={{ marginBottom: 4 }}>
              Pilih Avatar (12 bawaan, unik per room)
            </legend>

            {loadingRoom ? (
              <p style={{ color: "var(--color-ink-muted)", fontSize: "0.9rem" }}>Memuat avatar yang tersedia...</p>
            ) : (
              <div className="avatar-grid">
                {AVATAR_OPTIONS.map((avatar) => {
                  const taken = takenIds.includes(avatar.id);
                  const selected = !taken && selectedAvatarId === avatar.id;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      className={`avatar-tile ${selected ? "selected" : ""}`}
                      disabled={taken}
                      aria-pressed={selected}
                      aria-label={taken ? `${avatar.label} sudah dipakai` : `Pilih ${avatar.label}`}
                      onClick={() => setSelectedAvatarId(avatar.id)}
                    >
                      <AvatarCircle avatarId={avatar.id} size={46} disabled={taken} />
                      <span
                        className="avatar-tile-note"
                        style={{
                          color: selected
                            ? "var(--color-accent-tint-ink)"
                            : "var(--color-ink-muted)",
                        }}
                      >
                        {taken ? "Dipakai" : selected ? "Dipilih" : "\u00A0"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
            <Button type="submit" variant="primary" fullWidth disabled={submitting || loadingRoom}>
              {submitting ? "Masuk ke lobby..." : "Masuk Lobby"}
            </Button>
            <Button variant="surface" fullWidth onClick={onBack}>
              Ganti Kode Room
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
