import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { MAX_PLAYERS_PER_ROOM, type RoomSnapshot } from "@party/shared";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { ControllerTestArena } from "../components/ControllerTestArena";
import { HeaderBar } from "../components/HeaderBar";
import { PlayerRow } from "../components/PlayerRow";
import { LaptopCatalogScreen } from "./LaptopCatalogScreen";
import { LaptopGameScreen } from "./LaptopGameScreen";
import { LaptopResultScreen } from "./LaptopResultScreen";
import { clearScreenToken, getScreenToken } from "../realtime/session";
import { getSocket } from "../realtime/socketClient";
import { useRoomEvents } from "../realtime/useRoom";

interface LaptopLobbyScreenProps {
  code: string;
  onGoHome: (notice?: string) => void;
}

export function LaptopLobbyScreen({ code, onGoHome }: LaptopLobbyScreenProps) {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeDialogRef = useRef<HTMLDialogElement | null>(null);

  const resumeRoom = useCallback(() => {
    const token = getScreenToken(code);
    if (!token) {
      setLoading(false);
      setError("Sesi layar utama untuk room ini tidak ditemukan. Buat room baru dari halaman awal.");
      return;
    }

    setError(null);
    setLoading(true);
    const socket = getSocket();
    socket.timeout(10_000).emit("room:resume_screen", { code, screenToken: token }, (err, ack) => {
      setLoading(false);
      if (err) {
        setError("Koneksi ke server terputus. Coba hubungkan ulang.");
        return;
      }
      if (!ack.ok) {
        clearScreenToken(code);
        setError(ack.error.message);
        return;
      }
      setSnapshot(ack.data.snapshot);
      if (ack.data.notice) setNotice(ack.data.notice);
    });
  }, [code]);

  useEffect(() => {
    resumeRoom();
    const socket = getSocket();
    const onReconnect = () => resumeRoom();
    socket.on("connect", onReconnect);
    return () => {
      socket.off("connect", onReconnect);
    };
  }, [resumeRoom]);

  useRoomEvents({
    onSnapshot: (next) => {
      if (next.code === code.toUpperCase()) {
        setSnapshot(next);
        setLoading(false);
        setError(null);
      }
    },
    onClosed: (payload) => {
      clearScreenToken(code);
      onGoHome(payload.message);
    },
    onNotice: (payload) => setNotice(payload.message),
  });

  const handleToggleMute = () => {
    if (!snapshot) return;
    getSocket().emit("audio:set_mute", { muted: !snapshot.mutedMainAudio }, () => {});
  };

  const handleToggleTestArena = () => {
    if (!snapshot) return;
    getSocket().emit("test:set_mode", { active: !snapshot.controllerTestActive }, () => {});
  };

  const confirmCloseRoom = () => {
    closeDialogRef.current?.close();
    getSocket().emit("room:close", () => {
      clearScreenToken(code);
      onGoHome("Room telah ditutup.");
    });
  };

  const publicOrigin =
    (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.trim().replace(/\/$/, "") ||
    window.location.origin;
  const joinUrl = `${publicOrigin}/join/${code.toUpperCase()}`;

  const isFullscreenGame =
    snapshot !== null &&
    (snapshot.status === "countdown" ||
      snapshot.status === "playing" ||
      snapshot.status === "paused");

  return (
    <div className={isFullscreenGame ? "game-fullscreen-shell surface-navy" : "app-shell"}>
      {!isFullscreenGame && (
        <HeaderBar
          onNavigateHome={() => closeDialogRef.current?.showModal()}
          muted={snapshot?.mutedMainAudio ?? false}
          onToggleMute={snapshot ? handleToggleMute : undefined}
          onCloseRoom={snapshot ? () => closeDialogRef.current?.showModal() : undefined}
        />
      )}

      {isFullscreenGame && snapshot ? (
        <LaptopGameScreen
          snapshot={snapshot}
          onToggleMute={handleToggleMute}
          onRequestClose={() => closeDialogRef.current?.showModal()}
        />
      ) : (
      <main className="page-main">
        {notice && (
          <div className="alert-notice" role="status" style={{ marginBottom: 16 }}>
            {notice}
          </div>
        )}

        {loading && !snapshot && (
          <div className="card" style={{ padding: 48, textAlign: "center" }}>
            <h1 style={{ fontSize: "1.5rem", marginBottom: 8 }}>Menyiapkan lobby...</h1>
            <p style={{ color: "var(--color-ink-muted)" }}>Menghubungkan ke server room.</p>
          </div>
        )}

        {!loading && error && (
          <div className="card" style={{ padding: 40, maxWidth: 540, margin: "24px auto", textAlign: "center", display: "flex", flexDirection: "column", gap: 16 }}>
            <h1 style={{ fontSize: "1.5rem" }}>Lobby tidak bisa dibuka</h1>
            <div className="alert-error" role="alert">{error}</div>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              {getScreenToken(code) && (
                <Button variant="primary" onClick={resumeRoom}>
                  Coba Lagi
                </Button>
              )}
              <Button variant="surface" onClick={() => onGoHome()}>
                Kembali ke Awal
              </Button>
            </div>
          </div>
        )}

        {snapshot && snapshot.status === "results" && (
          <LaptopResultScreen snapshot={snapshot} />
        )}

        {snapshot && (snapshot.status === "catalog" || snapshot.status === "selecting_players") && (
          <LaptopCatalogScreen snapshot={snapshot} notice={notice} />
        )}

        {snapshot &&
          snapshot.status !== "catalog" &&
          snapshot.status !== "selecting_players" &&
          snapshot.status !== "results" && (
          <div className="lobby-split">
            <section className="card card-active qr-card" aria-labelledby="qr-heading">
              <h2 id="qr-heading" style={{ fontSize: "1.35rem" }}>
                Pindai untuk bergabung
              </h2>

              <div className="qr-frame">
                <QRCodeSVG
                  value={joinUrl}
                  size={220}
                  level="M"
                  fgColor="#1F2730"
                  bgColor="#FFFFFF"
                  title={`QR Code untuk bergabung ke room ${snapshot.code}`}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", color: "var(--color-ink-muted)" }}>
                  KODE ROOM
                </span>
                <span className="room-code-display tabular-nums">{snapshot.code}</span>
              </div>

              <p style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)", overflowWrap: "anywhere" }}>
                {joinUrl}
              </p>

              <p style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)" }}>
                HP pertama yang bergabung otomatis menjadi Host.
              </p>
            </section>

            <section style={{ display: "flex", flexDirection: "column", gap: 18 }} aria-labelledby="players-heading">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <h1 id="players-heading" style={{ fontSize: "clamp(1.6rem, 2.5vw, 2rem)" }}>
                  Pemain di Lobby
                </h1>
                <Badge tone="info">
                  {snapshot.players.length} / {MAX_PLAYERS_PER_ROOM} HP
                </Badge>
              </div>

              <div className="player-list">
                {snapshot.players.length === 0 ? (
                  <div className="empty-slot">
                    Belum ada pemain. Pindai QR code di samping untuk menjadi Host.
                  </div>
                ) : (
                  snapshot.players.map((player) => (
                    <PlayerRow key={player.id} player={player} avatarSize={60} />
                  ))
                )}

                {snapshot.players.length > 0 && snapshot.players.length < MAX_PLAYERS_PER_ROOM && (
                  <div className="empty-slot">
                    Menunggu pemain lain bergabung (tersisa {MAX_PLAYERS_PER_ROOM - snapshot.players.length} slot)
                  </div>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  flexWrap: "wrap",
                  paddingTop: 8,
                }}
              >
                <Button
                  variant={snapshot.controllerTestActive ? "secondary" : "primary"}
                  onClick={handleToggleTestArena}
                >
                  {snapshot.controllerTestActive ? "Tutup Arena Uji Controller" : "Uji Controller Analog"}
                </Button>
                <span style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)" }}>
                  Katalog game dibuka oleh Host dari smartphone.
                </span>
              </div>

              {snapshot.controllerTestActive && (
                <ControllerTestArena
                  players={snapshot.players}
                  onClose={handleToggleTestArena}
                />
              )}
            </section>
          </div>
        )}
      </main>
      )}

      <dialog ref={closeDialogRef} className="confirm-dialog" aria-labelledby="close-room-title">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <h2 id="close-room-title" style={{ fontSize: "1.35rem" }}>
            Tutup room sekarang?
          </h2>
          <p style={{ color: "var(--color-ink-muted)" }}>
            Semua smartphone yang terhubung akan dikembalikan ke halaman awal dan sesi dihapus.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <Button variant="surface" onClick={() => closeDialogRef.current?.close()}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmCloseRoom}>
              Ya, Tutup Room
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
