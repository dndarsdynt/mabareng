import { useState, type FormEvent } from "react";
import { isValidRoomCode, normalizeRoomCode } from "@party/shared";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { getSocket } from "../realtime/socketClient";

interface MobileJoinScreenProps {
  initialCode?: string;
  initialNotice?: string | null;
  onBack: () => void;
  onRoomVerified: (code: string, takenAvatarIds: string[]) => void;
}

export function MobileJoinScreen({
  initialCode = "",
  initialNotice = null,
  onBack,
  onRoomVerified,
}: MobileJoinScreenProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalized = normalizeRoomCode(code);
    if (!isValidRoomCode(normalized)) {
      setError("Masukkan 4 huruf/angka kode room yang valid.");
      return;
    }

    setChecking(true);
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    socket.timeout(10_000).emit("room:check", { code: normalized }, (err, ack) => {
      setChecking(false);
      if (err) {
        setError("Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi.");
        return;
      }
      if (!ack.ok) {
        setError(ack.error.message);
        return;
      }
      if (ack.data.isFull) {
        setError(`Room penuh (maksimal ${ack.data.maxPlayers} HP).`);
        return;
      }
      onRoomVerified(ack.data.code, ack.data.takenAvatarIds);
    });
  };

  return (
    <div className="app-shell">
      <main className="mobile-main">
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
            <Badge tone="info">Mabareng</Badge>
            <h1 style={{ fontSize: "1.85rem", fontWeight: 800 }}>Gabung Room</h1>
            <p style={{ color: "var(--color-ink-muted)" }}>
              Masukkan kode room 4 karakter yang tampil di layar laptop.
            </p>
          </div>

          {initialNotice && (
            <div className="alert-notice" role="status">
              {initialNotice}
            </div>
          )}

          <div className="field">
            <label htmlFor="room-code-input" className="field-label">
              Kode Room
            </label>
            <input
              id="room-code-input"
              className="input input-code"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={4}
              placeholder="AB4K"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              aria-invalid={Boolean(error)}
            />
          </div>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" fullWidth disabled={checking}>
            {checking ? "Mengecek room..." : "Masuk"}
          </Button>
        </form>

        <Button variant="surface" fullWidth onClick={onBack}>
          Kembali
        </Button>
      </main>
    </div>
  );
}
