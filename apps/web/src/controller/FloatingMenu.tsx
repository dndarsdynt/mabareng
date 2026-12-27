import { useRef, useState, type PointerEvent } from "react";
import type { PublicPlayer } from "@party/shared";
import { Button } from "../components/Button";

interface FloatingMenuProps {
  isHost: boolean;
  mutedMainAudio: boolean;
  localMuted: boolean;
  players: PublicPlayer[];
  myPlayerId: string;
  controllerTestActive: boolean;
  inActiveRound?: boolean;
  onToggleMainMute: () => void;
  onToggleLocalMute: () => void;
  onToggleTestArena: () => void;
  onEndRound?: () => void;
  onReturnCatalog?: () => void;
  onKickPlayer: (player: PublicPlayer) => void;
  onLeaveRoom: () => void;
  onBackToLobby: () => void;
}

export function FloatingMenu({
  isHost,
  mutedMainAudio,
  localMuted,
  players,
  myPlayerId,
  controllerTestActive,
  inActiveRound = false,
  onToggleMainMute,
  onToggleLocalMute,
  onToggleTestArena,
  onEndRound,
  onReturnCatalog,
  onKickPlayer,
  onLeaveRoom,
  onBackToLobby,
}: FloatingMenuProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [showKickList, setShowKickList] = useState(false);

  // Tombol menu mengambang yang dapat digeser agar tidak menutupi joystick/tombol aksi (FR-031).
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragState = useRef<{
    id: number;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
    moved: boolean;
  } | null>(null);

  const openMenu = () => {
    setConfirmLeave(false);
    setShowKickList(false);
    dialogRef.current?.showModal();
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    dragState.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const st = dragState.current;
    if (!st || st.id !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.hypot(dx, dy) > 6) st.moved = true;
    const clampedX = Math.max(-180, Math.min(180, st.baseX + dx));
    const clampedY = Math.max(0, Math.min(200, st.baseY + dy));
    setOffset({ x: clampedX, y: clampedY });
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const st = dragState.current;
    if (!st || st.id !== e.pointerId) return;
    dragState.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!st.moved) {
      openMenu();
    }
  };

  const kickable = players.filter((p) => p.id !== myPlayerId && p.role !== "host");

  return (
    <>
      <button
        type="button"
        className="floating-menu-btn"
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
        aria-label="Buka menu controller (dapat digeser)"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span>Menu</span>
      </button>

      <dialog ref={dialogRef} className="confirm-dialog" aria-labelledby="ctrl-menu-title">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <h2 id="ctrl-menu-title" style={{ fontSize: "1.25rem" }}>
              {isHost ? "Menu Host" : "Menu Pemain"}
            </h2>
            <button
              type="button"
              className="header-icon-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label="Tutup menu"
            >
              Tutup
            </button>
          </div>

          {!confirmLeave && !showKickList && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Button variant="surface" fullWidth onClick={onToggleLocalMute}>
                {localMuted ? "Aktifkan Suara HP" : "Bisukan Suara HP"}
              </Button>

              {isHost && (
                <>
                  <Button variant="surface" fullWidth onClick={onToggleMainMute}>
                    {mutedMainAudio ? "Aktifkan Audio Laptop" : "Bisukan Audio Laptop"}
                  </Button>
                  {inActiveRound && onEndRound && (
                    <Button
                      variant="surface"
                      fullWidth
                      onClick={() => {
                        onEndRound();
                        dialogRef.current?.close();
                      }}
                    >
                      Akhiri Ronde & ke Katalog
                    </Button>
                  )}
                  {!inActiveRound && onReturnCatalog && (
                    <Button
                      variant="surface"
                      fullWidth
                      onClick={() => {
                        onReturnCatalog();
                        dialogRef.current?.close();
                      }}
                    >
                      Kembali ke Katalog
                    </Button>
                  )}
                  {!inActiveRound && (
                    <Button
                      variant="surface"
                      fullWidth
                      onClick={() => {
                        onToggleTestArena();
                        dialogRef.current?.close();
                      }}
                    >
                      {controllerTestActive ? "Tutup Arena Uji di Laptop" : "Buka Arena Uji di Laptop"}
                    </Button>
                  )}
                  <Button
                    variant="surface"
                    fullWidth
                    onClick={() => setShowKickList(true)}
                    disabled={kickable.length === 0}
                  >
                    Keluarkan Pemain ({kickable.length})
                  </Button>
                </>
              )}

              <Button
                variant="surface"
                fullWidth
                onClick={() => {
                  dialogRef.current?.close();
                  onBackToLobby();
                }}
              >
                Kembali ke Lobby HP
              </Button>

              <Button variant="danger" fullWidth onClick={() => setConfirmLeave(true)}>
                {isHost ? "Keluar & Tutup Room" : "Keluar dari Room"}
              </Button>
            </div>
          )}

          {showKickList && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <p style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)" }}>
                Pilih pemain yang ingin dikeluarkan:
              </p>
              {kickable.map((p) => (
                <Button
                  key={p.id}
                  variant="danger"
                  fullWidth
                  onClick={() => {
                    onKickPlayer(p);
                    setShowKickList(false);
                    dialogRef.current?.close();
                  }}
                >
                  Keluarkan {p.nickname}
                </Button>
              ))}
              <Button variant="surface" fullWidth onClick={() => setShowKickList(false)}>
                Kembali
              </Button>
            </div>
          )}

          {confirmLeave && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ fontSize: "0.95rem", color: "var(--color-ink-muted)" }}>
                {isHost
                  ? "Keluar sebagai Host akan langsung menutup room untuk semua pemain."
                  : "Yakin ingin keluar dari room ini?"}
              </p>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <Button variant="surface" onClick={() => setConfirmLeave(false)}>
                  Batal
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    dialogRef.current?.close();
                    onLeaveRoom();
                  }}
                >
                  Ya, Keluar
                </Button>
              </div>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
