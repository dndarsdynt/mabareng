import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicPlayer, RoomSnapshot } from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { PlayerRow } from "../components/PlayerRow";
import { clearPlayerSession, getPlayerSession } from "../realtime/session";
import { getSocket } from "../realtime/socketClient";
import { useRoomEvents, useSocketConnection } from "../realtime/useRoom";
import { MobileControllerScreen } from "./MobileControllerScreen";

interface MobileLobbyScreenProps {
  code: string;
  onExit: (notice?: string) => void;
}

export function MobileLobbyScreen({ code, onExit }: MobileLobbyScreenProps) {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [kickTarget, setKickTarget] = useState<PublicPlayer | null>(null);
  const [controllerOpen, setControllerOpen] = useState(false);
  const { connected: socketConnected } = useSocketConnection();
  const leaveDialogRef = useRef<HTMLDialogElement | null>(null);
  const kickDialogRef = useRef<HTMLDialogElement | null>(null);

  const resumePlayer = useCallback(() => {
    const saved = getPlayerSession(code);
    if (!saved) {
      setLoading(false);
      setError("Sesi pemain tidak ditemukan. Silakan gabung ulang.");
      return;
    }
    setLoading(true);
    setError(null);
    getSocket().timeout(10_000).emit(
      "player:resume",
      { code, sessionToken: saved.sessionToken },
      (err, ack) => {
        setLoading(false);
        if (err) {
          setError("Tidak dapat terhubung ke server. Coba lagi.");
          return;
        }
        if (!ack.ok) {
          clearPlayerSession(code);
          setError(ack.error.message);
          return;
        }
        setMyPlayerId(ack.data.playerId);
        setSnapshot(ack.data.snapshot);
      }
    );
  }, [code]);

  useEffect(() => {
    resumePlayer();
    const socket = getSocket();
    const onReconnect = () => resumePlayer();
    socket.on("connect", onReconnect);
    return () => {
      socket.off("connect", onReconnect);
    };
  }, [resumePlayer]);

  useRoomEvents({
    onSnapshot: (next) => {
      if (next.code === code.toUpperCase()) {
        setSnapshot(next);
        setLoading(false);
        if (
          next.controllerTestActive ||
          next.status === "catalog" ||
          next.status === "selecting_players" ||
          next.status === "countdown" ||
          next.status === "playing" ||
          next.status === "paused" ||
          next.status === "results"
        ) {
          setControllerOpen(true);
        }
      }
    },
    onClosed: (payload) => {
      clearPlayerSession(code);
      onExit(payload.message);
    },
    onKicked: (payload) => {
      clearPlayerSession(code);
      onExit(payload.message);
    },
    onNotice: (payload) => setNotice(payload.message),
  });

  const me = snapshot?.players.find((p) => p.id === myPlayerId) ?? null;
  const isHost = me?.role === "host";

  const confirmLeave = () => {
    leaveDialogRef.current?.close();
    getSocket().emit("player:leave", () => {
      clearPlayerSession(code);
      onExit(isHost ? "Kamu keluar dan room ditutup." : "Kamu telah keluar dari room.");
    });
  };

  const openKickDialog = (player: PublicPlayer) => {
    setKickTarget(player);
    kickDialogRef.current?.showModal();
  };

  const confirmKick = () => {
    if (!kickTarget) return;
    kickDialogRef.current?.close();
    getSocket().emit("player:kick", { targetPlayerId: kickTarget.id }, (ack) => {
      if (!ack.ok) setError(ack.error.message);
      setKickTarget(null);
    });
  };

  const handleToggleMainMute = () => {
    if (!snapshot || !isHost) return;
    getSocket().emit("audio:set_mute", { muted: !snapshot.mutedMainAudio }, () => {});
  };

  const handleToggleTestArena = () => {
    if (!snapshot || !isHost) return;
    getSocket().emit("test:set_mode", { active: !snapshot.controllerTestActive }, () => {});
  };

  if (snapshot && me && controllerOpen) {
    return (
      <MobileControllerScreen
        snapshot={snapshot}
        me={me}
        socketConnected={socketConnected}
        onBackToLobby={() => setControllerOpen(false)}
        onToggleMainMute={handleToggleMainMute}
        onToggleTestArena={handleToggleTestArena}
        onKickPlayer={(player) => {
          getSocket().emit("player:kick", { targetPlayerId: player.id }, (ack) => {
            if (!ack.ok) setError(ack.error.message);
          });
        }}
        onLeaveRoom={() => {
          getSocket().emit("player:leave", () => {
            clearPlayerSession(code);
            onExit(isHost ? "Kamu keluar dan room ditutup." : "Kamu telah keluar dari room.");
          });
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <main className="mobile-main" style={{ justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {loading && !snapshot && (
            <div className="card" style={{ padding: 28, textAlign: "center" }}>
              <p style={{ fontWeight: 600 }}>Menghubungkan ke room {code}...</p>
            </div>
          )}

          {!loading && error && !snapshot && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="alert-error" role="alert">{error}</div>
              <Button variant="surface" fullWidth onClick={() => onExit()}>
                Kembali ke Beranda
              </Button>
            </div>
          )}

          {snapshot && me && (
            <>
              <div className="card" style={{ padding: 20, display: "flex", alignItems: "center", gap: 16 }}>
                <AvatarCircle avatarId={me.avatarId} initial={me.nickname} size={56} />
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h1 style={{ fontSize: "1.35rem", overflowWrap: "anywhere" }}>{me.nickname}</h1>
                    <Badge tone={isHost ? "host" : "mint"}>{isHost ? "Host" : "Pemain"}</Badge>
                  </div>
                  <span style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)" }}>
                    Room {snapshot.code}
                  </span>
                </div>
              </div>

              {!socketConnected && (
                <div className="alert-notice" role="status">
                  Koneksi terputus sementara. Mencoba menyambungkan kembali (grace period 60 detik).
                </div>
              )}
              {notice && <div className="alert-notice" role="status">{notice}</div>}
              {error && <div className="alert-error" role="alert">{error}</div>}

              <Button variant="navy" fullWidth onClick={() => setControllerOpen(true)}>
                Buka Controller Analog
              </Button>

              {!isHost && (
                <div className="card" style={{ padding: 20, background: "var(--color-accent-tint)", borderColor: "var(--color-accent)" }}>
                  <p style={{ fontWeight: 600, color: "var(--color-accent-tint-ink)" }}>
                    Kamu sudah masuk lobby!
                  </p>
                  <p style={{ fontSize: "0.9rem", color: "var(--color-accent-tint-ink)", marginTop: 4 }}>
                    Tekan Buka Controller Analog untuk mencoba joystick 360 derajat bersama layar laptop.
                  </p>
                </div>
              )}

              {isHost && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      getSocket().emit("catalog:open", (ack) => {
                        if (!ack.ok) setError(ack.error.message);
                        else setControllerOpen(true);
                      });
                    }}
                  >
                    Buka Katalog Game
                  </Button>
                  <Button variant={snapshot.controllerTestActive ? "secondary" : "surface"} fullWidth onClick={handleToggleTestArena}>
                    {snapshot.controllerTestActive ? "Tutup Arena Uji di Laptop" : "Buka Arena Uji di Laptop"}
                  </Button>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <h2 style={{ fontSize: "1.15rem" }}>Kelola Pemain</h2>
                    <Badge tone="info">{snapshot.players.length} / 10</Badge>
                  </div>
                  <div className="player-list">
                    {snapshot.players.map((p) => (
                      <PlayerRow
                        key={p.id}
                        player={p}
                        avatarSize={46}
                        onKick={p.id !== me.id ? openKickDialog : undefined}
                      />
                    ))}
                  </div>
                  <Button variant="surface" fullWidth onClick={handleToggleMainMute}>
                    {snapshot.mutedMainAudio ? "Aktifkan Audio Laptop" : "Bisukan Audio Laptop"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {snapshot && me && (
          <Button variant="danger" fullWidth onClick={() => leaveDialogRef.current?.showModal()}>
            {isHost ? "Keluar & Tutup Room" : "Keluar dari Room"}
          </Button>
        )}
      </main>

      <dialog ref={leaveDialogRef} className="confirm-dialog" aria-labelledby="leave-title">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 id="leave-title" style={{ fontSize: "1.25rem" }}>
            {isHost ? "Keluar dan tutup room?" : "Keluar dari room ini?"}
          </h2>
          <p style={{ color: "var(--color-ink-muted)", fontSize: "0.95rem" }}>
            {isHost
              ? "Karena kamu Host, keluar sekarang akan menutup room untuk semua pemain."
              : "Kamu bisa bergabung lagi nanti dengan mengetik kode room."}
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <Button variant="surface" onClick={() => leaveDialogRef.current?.close()}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmLeave}>
              Ya, Keluar
            </Button>
          </div>
        </div>
      </dialog>

      <dialog ref={kickDialogRef} className="confirm-dialog" aria-labelledby="kick-title">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 id="kick-title" style={{ fontSize: "1.25rem" }}>
            Keluarkan {kickTarget?.nickname}?
          </h2>
          <p style={{ color: "var(--color-ink-muted)", fontSize: "0.95rem" }}>
            HP {kickTarget?.nickname} akan kembali ke halaman awal.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
            <Button variant="surface" onClick={() => kickDialogRef.current?.close()}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmKick}>
              Keluarkan
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
