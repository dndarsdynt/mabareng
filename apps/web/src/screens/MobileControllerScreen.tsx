import { useRef, useState, type PointerEvent } from "react";
import { GAME_CATALOG, getCatalogGame, type JoystickPayload, type PublicPlayer, type RoomSnapshot } from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { AnalogJoystick } from "../controller/AnalogJoystick";
import { FloatingMenu } from "../controller/FloatingMenu";
import { useIsPortrait } from "../controller/useOrientation";
import { useWakeLock } from "../controller/useWakeLock";
import { getSocket } from "../realtime/socketClient";

interface MobileControllerScreenProps {
  snapshot: RoomSnapshot;
  me: PublicPlayer;
  socketConnected: boolean;
  onBackToLobby: () => void;
  onToggleMainMute: () => void;
  onToggleTestArena: () => void;
  onKickPlayer: (player: PublicPlayer) => void;
  onLeaveRoom: () => void;
}

export function MobileControllerScreen({
  snapshot,
  me,
  socketConnected,
  onBackToLobby,
  onToggleMainMute,
  onToggleTestArena,
  onKickPlayer,
  onLeaveRoom,
}: MobileControllerScreenProps) {
  const isPortrait = useIsPortrait();
  const [localMuted, setLocalMuted] = useState(false);
  const [pressedA, setPressedA] = useState(false);
  const [pressedB, setPressedB] = useState(false);
  const [vec, setVec] = useState<JoystickPayload>({ x: 0, y: 0 });
  const [actionError, setActionError] = useState<string | null>(null);
  const navLockRef = useRef<{ dir: -1 | 0 | 1; lastAt: number }>({ dir: 0, lastAt: 0 });

  useWakeLock(true);

  const isHost = me.role === "host";
  const inCatalog = snapshot.status === "catalog";
  const inSelecting = snapshot.status === "selecting_players";
  const inResults = snapshot.status === "results";
  const inRound = snapshot.status === "countdown" || snapshot.status === "playing" || snapshot.status === "paused";
  const isParticipant = snapshot.participantIds.includes(me.id);
  const highlightedGame = GAME_CATALOG[snapshot.catalogIndex] ?? GAME_CATALOG[0];
  const detailGame = getCatalogGame(snapshot.selectedGameId);

  const handleJoystickMove = (vector: JoystickPayload, forceReliable = false) => {
    setVec(vector);

    // Di mode Katalog (carousel), analog kiri/kanan menggeser pilihan Host dengan debounce (FR-017).
    if (inCatalog && !detailGame && isHost) {
      const now = performance.now();
      const dir: -1 | 0 | 1 = vector.x < -0.55 ? -1 : vector.x > 0.55 ? 1 : 0;
      if (dir === 0) {
        navLockRef.current = { dir: 0, lastAt: 0 };
      } else if (dir !== navLockRef.current.dir || now - navLockRef.current.lastAt > 420) {
        navLockRef.current = { dir, lastAt: now };
        setActionError(null);
        getSocket().emit("catalog:move", { dir }, (ack) => {
          if (!ack.ok) setActionError(ack.error.message);
        });
      }
      return;
    }

    const socket = getSocket();
    if (forceReliable) {
      socket.emit("input:joystick", vector);
    } else {
      socket.volatile.emit("input:joystick", vector);
    }
  };

  const handleButtonAction = (buttonId: "action_a" | "action_b", pressed: boolean) => {
    if (buttonId === "action_a") setPressedA(pressed);
    if (buttonId === "action_b") setPressedB(pressed);

    if (inCatalog && isHost) {
      if (!pressed) return; // aksi menu cukup saat tombol ditekan turun
      setActionError(null);
      if (buttonId === "action_a") {
        if (detailGame) {
          getSocket().emit("round:prepare", (ack) => {
            if (!ack.ok) setActionError(ack.error.message);
          });
        } else {
          getSocket().emit("catalog:select", { gameId: highlightedGame.id }, (ack) => {
            if (!ack.ok) setActionError(ack.error.message);
          });
        }
      } else {
        getSocket().emit("catalog:back", (ack) => {
          if (!ack.ok) setActionError(ack.error.message);
          else if (ack.data.status === "lobby") onBackToLobby();
        });
      }
      return;
    }

    getSocket().emit("input:button", { buttonId, pressed });
  };

  const makeButtonHandlers = (buttonId: "action_a" | "action_b") => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      handleButtonAction(buttonId, true);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      handleButtonAction(buttonId, false);
    },
    onPointerCancel: () => handleButtonAction(buttonId, false),
  });

  // Layar pemilihan peserta di HP Host (portrait/landscape ramah tap).
  if (inSelecting && isHost && detailGame) {
    return (
      <div className="app-shell">
        <main className="mobile-main" style={{ justifyContent: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Badge tone="host">Host · Pilih Peserta</Badge>
            <Badge tone="mint">
              {snapshot.participantIds.length} / {detailGame.maxPlayers}
            </Badge>
          </div>
          <h1 style={{ fontSize: "1.45rem" }}>{detailGame.title}</h1>
          {actionError && <div className="alert-error" role="alert">{actionError}</div>}
          <div className="player-list">
            {snapshot.players.map((p) => {
              const picked = snapshot.participantIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`participant-card ${picked ? "picked" : ""}`}
                  style={{ width: "100%", textAlign: "left" }}
                  disabled={!p.connected}
                  onClick={() => {
                    setActionError(null);
                    getSocket().emit("round:toggle_participant", { playerId: p.id }, (ack) => {
                      if (!ack.ok) setActionError(ack.error.message);
                    });
                  }}
                >
                  <AvatarCircle avatarId={p.avatarId} initial={p.nickname} size={44} />
                  <span style={{ flex: 1, fontWeight: 700 }}>{p.nickname}</span>
                  <Badge tone={picked ? "mint" : "info"}>{picked ? "Ikut" : "Tunggu"}</Badge>
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Button
              variant="surface"
              onClick={() => getSocket().emit("catalog:back", () => {})}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setActionError(null);
                getSocket().emit("round:confirm_participants", (ack) => {
                  if (!ack.ok) setActionError(ack.error.message);
                });
              }}
            >
              Konfirmasi Peserta
            </Button>
          </div>
        </main>
      </div>
    );
  }

  // Layar Hasil di HP (Host: Main Ulang / Kembali ke Katalog; Pemain: Menunggu)
  if (inResults) {
    return (
      <div className="rotate-overlay surface-navy">
        <AvatarCircle avatarId={me.avatarId} initial={me.nickname} size={64} />
        <Badge tone={isHost ? "host" : "mint"}>{isHost ? "Host · Hasil Ronde" : "Ronde Selesai"}</Badge>
        <h1 style={{ fontSize: "1.65rem", color: "#FFFFFF" }}>
          Skor: {snapshot.lastResult?.score ?? 0}
        </h1>
        {actionError && <div className="alert-error" role="alert">{actionError}</div>}
        {isHost ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 320 }}>
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setActionError(null);
                getSocket().emit("round:replay", (ack) => {
                  if (!ack.ok) setActionError(ack.error.message);
                });
              }}
            >
              Main Ulang
            </Button>
            <Button
              variant="surface"
              fullWidth
              onClick={() => getSocket().emit("round:return_catalog", () => {})}
            >
              Kembali ke Katalog
            </Button>
          </div>
        ) : (
          <p style={{ color: "var(--color-navy-muted)", maxWidth: "32ch" }}>
            Lihat skor di layar laptop. Menunggu Host memilih ronde berikutnya.
          </p>
        )}
      </div>
    );
  }

  // Penunggu saat ronde aktif (FR-025)
  if (inRound && !isParticipant) {
    return (
      <div className="rotate-overlay surface-navy">
        <AvatarCircle avatarId={me.avatarId} initial={me.nickname} size={64} />
        <Badge tone="info">Penunggu</Badge>
        <h1 style={{ fontSize: "1.5rem", color: "#FFFFFF" }}>Ronde sedang berlangsung</h1>
        <p style={{ color: "var(--color-navy-muted)", maxWidth: "32ch" }}>
          Kamu akan ikut di ronde berikutnya setelah permainan ini selesai.
        </p>
        {isHost && (
          <Button
            variant="danger"
            onClick={() => getSocket().emit("round:end_early", () => {})}
          >
            Akhiri Ronde
          </Button>
        )}
      </div>
    );
  }

  // Non-host menunggu saat katalog / pemilihan peserta (PRD Bagian 17).
  if ((inCatalog || inSelecting) && !isHost) {
    return (
      <div className="rotate-overlay surface-navy">
        <AvatarCircle avatarId={me.avatarId} initial={me.nickname} size={64} />
        <Badge tone="mint">{me.nickname}</Badge>
        <h1 style={{ fontSize: "1.5rem", color: "#FFFFFF" }}>Menunggu Host memilih game</h1>
        <p style={{ color: "var(--color-navy-muted)", maxWidth: "34ch" }}>
          Lihat layar laptop sementara Host memilih game untuk ronde berikutnya.
        </p>
        <button type="button" className="btn btn-surface" onClick={onBackToLobby}>
          Kembali ke Lobby HP
        </button>
      </div>
    );
  }

  if (isPortrait) {
    return (
      <div className="rotate-overlay surface-navy">
        <svg width="88" height="88" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <rect x="18" y="34" width="60" height="36" rx="9" stroke="#FFFFFF" strokeWidth="3.5" />
          <circle cx="68" cy="52" r="2.5" fill="#FCEFC7" />
          <path d="M26 24c8-10 26-12 38-4" stroke="#FCEFC7" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M58 14l7 7-9 3" stroke="#FCEFC7" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h1 style={{ fontSize: "1.6rem", color: "#FFFFFF" }}>Putar HP ke posisi mendatar</h1>
        <p style={{ color: "var(--color-navy-muted)", maxWidth: "30ch" }}>
          Supaya joystick analog dan tombol aksi nyaman dipakai dengan dua tangan.
        </p>
        <button
          type="button"
          className="btn btn-surface"
          onClick={onBackToLobby}
          style={{ marginTop: 8 }}
        >
          Kembali ke Lobby HP
        </button>
      </div>
    );
  }

  return (
    <div className="controller-shell surface-navy">
      <div className="controller-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Badge tone={isHost ? "host" : "mint"}>{isHost ? "Host" : "Pemain"}</Badge>
          {!socketConnected && <Badge tone="error">Menghubungkan...</Badge>}
        </div>

        <FloatingMenu
          isHost={isHost}
          mutedMainAudio={snapshot.mutedMainAudio}
          localMuted={localMuted}
          players={snapshot.players}
          myPlayerId={me.id}
          controllerTestActive={snapshot.controllerTestActive}
          inActiveRound={inRound}
          onToggleMainMute={onToggleMainMute}
          onToggleLocalMute={() => setLocalMuted((m) => !m)}
          onToggleTestArena={onToggleTestArena}
          onEndRound={() => getSocket().emit("round:end_early", () => {})}
          onReturnCatalog={() => getSocket().emit("round:return_catalog", () => {})}
          onKickPlayer={onKickPlayer}
          onLeaveRoom={onLeaveRoom}
          onBackToLobby={onBackToLobby}
        />

        <span className="tabular-nums" style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-navy-muted)", letterSpacing: "0.08em" }}>
          ROOM {snapshot.code}
        </span>
      </div>

      <div className="controller-body">
        <div className="controller-left">
          <AnalogJoystick size={184} onMove={handleJoystickMove} />
        </div>

        <div className="controller-center">
          <p style={{ fontWeight: 700, fontSize: "1.05rem", color: "#FFFFFF" }}>
            {inCatalog && isHost
              ? (detailGame ? detailGame.title : highlightedGame.title)
              : me.nickname}
          </p>
          <p className="tabular-nums" style={{ fontSize: "0.8125rem", color: "var(--color-navy-muted)" }}>
            {inCatalog && isHost
              ? (detailGame ? "A: Mulai  ·  B: Kembali" : "Geser kiri/kanan  ·  A: Pilih")
              : `Analog ${vec.x.toFixed(1)}, ${vec.y.toFixed(1)}`}
          </p>
          {actionError && (
            <p role="alert" style={{ fontSize: "0.75rem", color: "#FCEFC7", maxWidth: "24ch" }}>
              {actionError}
            </p>
          )}
        </div>

        <div className="controller-right">
          <button
            type="button"
            className={`action-btn action-b ${pressedB ? "pressed" : ""}`}
            aria-label={inCatalog && isHost ? "Tombol B (Kembali)" : "Tombol B (Taruh atau Dash)"}
            aria-pressed={pressedB}
            {...makeButtonHandlers("action_b")}
          >
            <span>B</span>
            <small>{inCatalog && isHost ? "Kembali" : "Dash"}</small>
          </button>
          <button
            type="button"
            className={`action-btn action-a ${pressedA ? "pressed" : ""}`}
            aria-label={inCatalog && isHost ? (detailGame ? "Tombol A (Mulai)" : "Tombol A (Pilih)") : "Tombol A (Aksi utama)"}
            aria-pressed={pressedA}
            {...makeButtonHandlers("action_a")}
          >
            <span>A</span>
            <small>{inCatalog && isHost ? (detailGame ? "Mulai" : "Pilih") : "Aksi"}</small>
          </button>
        </div>
      </div>
    </div>
  );
}
