import { useEffect, useRef, useState } from "react";
import type { PublicPlayer } from "@party/shared";
import { HarvestHudOverlay } from "../components/HarvestHudOverlay";
import type { GameInstance, HarvestHUDState } from "../games/types";

const PREVIEW_HARVEST_PLAYERS: PublicPlayer[] = [
  { id: "p1", nickname: "Kamu", avatarId: "avatar_1", role: "host", connected: true, joinedAt: 1 },
  { id: "bot1", nickname: "Bot Pipi", avatarId: "avatar_2", role: "player", connected: true, joinedAt: 2 },
  { id: "bot2", nickname: "Bot Koko", avatarId: "avatar_3", role: "player", connected: true, joinedAt: 3 },
  { id: "bot3", nickname: "Bot Lala", avatarId: "avatar_4", role: "player", connected: true, joinedAt: 4 },
];

export function HarvestPreviewScreen({ onExit }: { onExit: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<GameInstance | null>(null);
  const [muted, setMuted] = useState(true);
  const [hud, setHud] = useState<HarvestHUDState>({
    timeRemainingSec: 90,
    durationSec: 90,
    isGoldenRush: false,
    players: [],
    feedbackText: null,
  });

  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    let cleanup: (() => void) | null = null;

    import("../games/harvest3d/Harvest3DScene").then(({ mountHarvest3DGame }) => {
      if (cancelled || !containerRef.current) return;
      const inst = mountHarvest3DGame(
        containerRef.current,
        PREVIEW_HARVEST_PLAYERS,
        true,
        {
          onHarvestHudUpdate: (nextHud) => setHud(nextHud),
          onFinish: (res) => {
            setHud((prev) => ({ ...prev, feedbackText: res.summaryText }));
          },
        },
        { botIds: ["bot1", "bot2", "bot3"] }
      );
      instanceRef.current = inst;

      const keys = new Set<string>();
      const pushJoystick = () => {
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
          inst.handleInput("p1", { playerId: "p1", type: "button", payload: { buttonId: "action_a", pressed: true } });
        } else if (k === "Shift" || k === "q") {
          inst.handleInput("p1", { playerId: "p1", type: "button", payload: { buttonId: "action_b", pressed: true } });
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(k)) {
          keys.delete(k);
          pushJoystick();
        }
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      cleanup = () => {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        inst.destroy();
        instanceRef.current = null;
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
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
    <section className="game-frame" aria-label="Pratinjau 3D Rebut Panen!">
      <div className="game-canvas-wrap">
        <div ref={containerRef} className="game-canvas-host" />

        <HarvestHudOverlay
          hud={hud}
          durationSec={hud.durationSec || 90}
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

        <div className="harvest-keycap-plank" aria-label="Petunjuk kontrol keyboard preview">
          <span className="harvest-rivet left" aria-hidden="true" />
          <span className="harvest-rivet right" aria-hidden="true" />
          <span className="keycap-group"><kbd className="harvest-keycap">WASD</kbd> / <kbd className="harvest-keycap">Panah</kbd> Lari</span>
          <span className="harvest-plank-sep" aria-hidden="true" />
          <span className="keycap-group"><kbd className="harvest-keycap accent-a">Spasi</kbd> Tombol A (Ambil, Lempar ke Keranjang)</span>
          <span className="harvest-plank-sep" aria-hidden="true" />
          <span className="keycap-group"><kbd className="harvest-keycap accent-b">Shift</kbd> Tombol B (Dash, Senggol!)</span>
        </div>
      </div>
    </section>
  );
}
