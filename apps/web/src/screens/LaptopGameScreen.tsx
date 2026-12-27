import { useEffect, useRef, useState } from "react";
import type { ForwardedInput, RoomSnapshot } from "@party/shared";
import { GameHudOverlay } from "../components/GameHudOverlay";
import { HarvestHudOverlay } from "../components/HarvestHudOverlay";
import { loadGameModule } from "../games/registry";
import type { CookingHUDState, GameInstance, HarvestHUDState } from "../games/types";
import { getSocket } from "../realtime/socketClient";

interface LaptopGameScreenProps {
  snapshot: RoomSnapshot;
  onToggleMute: () => void;
  onRequestClose: () => void;
}

export function LaptopGameScreen({ snapshot, onToggleMute, onRequestClose }: LaptopGameScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<GameInstance | null>(null);
  const connectedRef = useRef<Set<string>>(new Set());
  const [hud, setHud] = useState<CookingHUDState>({
    timeRemainingSec: 180,
    durationSec: 180,
    score: 0,
    ordersServed: 0,
    orders: [],
    feedbackText: null,
  });
  const [harvestHud, setHarvestHud] = useState<HarvestHUDState>({
    timeRemainingSec: 90,
    durationSec: 90,
    isGoldenRush: false,
    players: [],
    feedbackText: null,
  });
  const [loadError, setLoadError] = useState<string | null>(null);

  const gameId = snapshot.selectedGameId ?? "dapur-santai";
  const isHarvest = gameId === "rebut-panen";

  // Mount Phaser module sekali per sesi ronde (tidak remount saat countdown -> playing!)
  useEffect(() => {
    let cancelled = false;
    const mount = async () => {
      if (!containerRef.current) return;
      const mod = await loadGameModule(gameId);
      if (cancelled || !containerRef.current) return;
      if (!mod) {
        setLoadError("Modul game tidak ditemukan.");
        return;
      }
      const participants = snapshot.players.filter((p) => snapshot.participantIds.includes(p.id));
      const inst = mod.mount(containerRef.current, participants, snapshot.mutedMainAudio, {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onHarvestHudUpdate: (nextHud) => setHarvestHud(nextHud),
        onFinish: (result) => {
          getSocket().emit("game:finished", result, () => {});
        },
      });
      instanceRef.current = inst;
      connectedRef.current = new Set(participants.filter((p) => p.connected).map((p) => p.id));
      if (snapshot.status !== "playing") {
        inst.pause();
      }
    };

    void mount();

    const socket = getSocket();
    const onInput = (event: ForwardedInput) => {
      instanceRef.current?.handleInput(event.playerId, event);
    };
    const onDiscGame = (payload: { playerId: string }) => {
      instanceRef.current?.handlePlayerDisconnected(payload.playerId);
    };
    socket.on("input:forward", onInput);
    socket.on("player:disconnected_game", onDiscGame);

    return () => {
      cancelled = true;
      socket.off("input:forward", onInput);
      socket.off("player:disconnected_game", onDiscGame);
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]);

  // Pause / resume & mute & reconnect sync
  useEffect(() => {
    const inst = instanceRef.current;
    if (!inst) return;
    inst.setMuted(snapshot.mutedMainAudio);
    if (snapshot.status === "playing") {
      inst.resume();
    } else {
      inst.pause();
    }
    for (const p of snapshot.players) {
      if (!snapshot.participantIds.includes(p.id)) continue;
      const wasConnected = connectedRef.current.has(p.id);
      if (p.connected && !wasConnected) {
        connectedRef.current.add(p.id);
        inst.handlePlayerReconnected(p.id);
      } else if (!p.connected && wasConnected) {
        connectedRef.current.delete(p.id);
        inst.handlePlayerDisconnected(p.id);
      }
    }
  }, [snapshot]);

  return (
    <section className="game-frame" aria-label={isHarvest ? "Arena permainan Rebut Panen!" : "Arena permainan Cookmate!"}>
      {/* Full-bleed Three.js 3D Canvas filling 100% viewport */}
      <div className="game-canvas-wrap">
        {loadError && <div className="alert-error" role="alert">{loadError}</div>}
        <div ref={containerRef} className="game-canvas-host" />

        {isHarvest ? (
          <HarvestHudOverlay
            hud={harvestHud}
            durationSec={harvestHud.durationSec || 90}
            roomLabel="ROOM"
            roomValue={snapshot.code}
            muted={snapshot.mutedMainAudio}
            exitLabel="Tutup"
            exitAriaLabel="Tutup room"
            onToggleMute={onToggleMute}
            onExit={onRequestClose}
          />
        ) : (
          <GameHudOverlay
            hud={hud}
            durationSec={hud.durationSec || 180}
            roomLabel="ROOM"
            roomValue={snapshot.code}
            muted={snapshot.mutedMainAudio}
            exitLabel="Tutup"
            exitAriaLabel="Tutup room"
            onToggleMute={onToggleMute}
            onExit={onRequestClose}
          />
        )}

        {(isHarvest ? harvestHud.feedbackText : hud.feedbackText) && snapshot.status === "playing" && (
          <div className="game-feedback-toast" role="status">
            {isHarvest ? harvestHud.feedbackText : hud.feedbackText}
          </div>
        )}

        {snapshot.status === "countdown" && (
          <div className="game-overlay">
            <span className="countdown-label">{isHarvest ? "Bersiap memanen!" : "Bersiap memasak!"}</span>
            <span className="countdown-number tabular-nums">{snapshot.countdownSeconds ?? 3}</span>
          </div>
        )}

        {snapshot.status === "paused" && (
          <div className="game-overlay">
            <h2 style={{ fontSize: "2rem", color: "#FFFFFF" }}>Permainan Dijeda</h2>
            <p style={{ color: "var(--color-navy-muted)", fontSize: "1.05rem" }}>
              {snapshot.pauseReason === "host_disconnected"
                ? "Host terputus. Menunggu hingga 60 detik untuk kembali..."
                : "Koneksi sedang dipulihkan..."}
            </p>
          </div>
        )}

        {/* Tactile floating bottom legend matching each game's theme */}
        {isHarvest ? (
          <div className="harvest-keycap-plank" aria-label="Petunjuk kontrol">
            <span className="harvest-rivet left" aria-hidden="true" />
            <span className="harvest-rivet right" aria-hidden="true" />
            <span className="keycap-group"><kbd className="harvest-keycap">Analog</kbd> Lari</span>
            <span className="harvest-plank-sep" aria-hidden="true" />
            <span className="keycap-group"><kbd className="harvest-keycap accent-a">A</kbd> Ambil, Lempar ke Keranjang</span>
            <span className="harvest-plank-sep" aria-hidden="true" />
            <span className="keycap-group"><kbd className="harvest-keycap accent-b">B</kbd> Dash, Senggol!</span>
          </div>
        ) : (
          <div className="floating-keycap-bar" aria-label="Petunjuk kontrol">
            <span className="keycap-group"><kbd className="keycap">Analog</kbd> Gerak</span>
            <span className="keycap-group"><kbd className="keycap accent-a">A</kbd> Ambil, Potong, Rakit, Antar</span>
            <span className="keycap-group"><kbd className="keycap accent-b">B</kbd> Taruh cepat, Dash</span>
          </div>
        )}
      </div>
    </section>
  );
}
