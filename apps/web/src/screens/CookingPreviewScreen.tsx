import { useEffect, useRef, useState } from "react";
import type { PublicPlayer } from "@party/shared";
import { GameHudOverlay } from "../components/GameHudOverlay";
import { loadGameModule } from "../games/registry";
import type { CookingHUDState, GameInstance } from "../games/types";

const PREVIEW_PLAYERS: PublicPlayer[] = [
  { id: "p1", nickname: "Dina", avatarId: "avatar_1", role: "host", connected: true, joinedAt: 1 },
  { id: "p2", nickname: "Bima", avatarId: "avatar_2", role: "player", connected: true, joinedAt: 2 },
  { id: "p3", nickname: "Sari", avatarId: "avatar_3", role: "player", connected: true, joinedAt: 3 },
  { id: "p4", nickname: "Raka", avatarId: "avatar_4", role: "player", connected: true, joinedAt: 4 },
];

export function CookingPreviewScreen({ onExit }: { onExit: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<GameInstance | null>(null);
  const [muted, setMuted] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hud, setHud] = useState<CookingHUDState>({
    timeRemainingSec: 180,
    durationSec: 180,
    score: 0,
    ordersServed: 0,
    orders: [],
    feedbackText: null,
  });

  useEffect(() => {
    let cancelled = false;
    const keys = new Set<string>();
    const pushJoystick = () => {
      const inst = instanceRef.current;
      if (!inst) return;
      const x = (keys.has("ArrowRight") || keys.has("d") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("a") ? 1 : 0);
      const y = (keys.has("ArrowDown") || keys.has("s") ? 1 : 0) - (keys.has("ArrowUp") || keys.has("w") ? 1 : 0);
      const mag = Math.hypot(x, y) || 1;
      inst.handleInput("p1", {
        playerId: "p1",
        type: "joystick",
        payload: { x: x ? x / mag : 0, y: y ? y / mag : 0 },
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(k)) {
        e.preventDefault();
        if (!keys.has(k)) {
          keys.add(k);
          pushJoystick();
        }
      } else if (k === " " || k === "e") {
        e.preventDefault();
        instanceRef.current?.handleInput("p1", {
          playerId: "p1",
          type: "button",
          payload: { buttonId: "action_a", pressed: true },
        });
      } else if (k === "Shift" || k === "q") {
        instanceRef.current?.handleInput("p1", {
          playerId: "p1",
          type: "button",
          payload: { buttonId: "action_b", pressed: true },
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(k)) {
        keys.delete(k);
        pushJoystick();
      } else if (k === " " || k === "e") {
        instanceRef.current?.handleInput("p1", {
          playerId: "p1",
          type: "button",
          payload: { buttonId: "action_a", pressed: false },
        });
      } else if (k === "Shift" || k === "q") {
        instanceRef.current?.handleInput("p1", {
          playerId: "p1",
          type: "button",
          payload: { buttonId: "action_b", pressed: false },
        });
      }
    };

    const mount = async () => {
      if (!containerRef.current) return;
      const mod = await loadGameModule("dapur-santai");
      if (cancelled || !containerRef.current) return;
      if (!mod) {
        setLoadError("Modul game tidak ditemukan.");
        return;
      }
      instanceRef.current = mod.mount(containerRef.current, PREVIEW_PLAYERS, true, {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onFinish: () => {},
      });
    };
    void mount();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      instanceRef.current?.setMuted(next);
      return next;
    });
  };

  return (
    <section className="game-frame" aria-label="Pratinjau 3D Dapur Santai">
      <div className="game-canvas-wrap">
        {loadError && <div className="alert-error" role="alert">{loadError}</div>}
        <div ref={containerRef} className="game-canvas-host" />

        <GameHudOverlay
          hud={hud}
          durationSec={hud.durationSec || 180}
          roomLabel="MODE"
          roomValue="PREVIEW"
          muted={muted}
          exitLabel="Keluar"
          exitAriaLabel="Keluar dari preview"
          onToggleMute={toggleMute}
          onExit={onExit}
        />

        {hud.feedbackText && (
          <div className="game-feedback-toast" role="status">{hud.feedbackText}</div>
        )}

        <div className="floating-keycap-bar" aria-label="Petunjuk kontrol keyboard preview">
          <span className="keycap-group"><kbd className="keycap">WASD</kbd> / <kbd className="keycap">Panah</kbd> Gerak (Dina)</span>
          <span className="keycap-group"><kbd className="keycap accent-a">Spasi</kbd> Tombol A (Ambil, Potong, Antar)</span>
          <span className="keycap-group"><kbd className="keycap accent-b">Shift</kbd> Tombol B (Taruh, Dash)</span>
        </div>
      </div>
    </section>
  );
}
