import { SoundIcon } from "./Icons";
import type { HarvestHUDState } from "../games/types";

interface HarvestHudOverlayProps {
  hud: HarvestHUDState;
  durationSec: number;
  roomLabel: string;
  roomValue: string;
  muted: boolean;
  exitLabel: string;
  exitAriaLabel: string;
  onToggleMute: () => void;
  onExit: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function HarvestHudOverlay({
  hud,
  durationSec,
  roomLabel,
  roomValue,
  muted,
  exitLabel,
  exitAriaLabel,
  onToggleMute,
  onExit,
}: HarvestHudOverlayProps) {
  const timePct = Math.max(0, Math.min(1, hud.timeRemainingSec / Math.max(1, durationSec)));
  const r = 32;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - timePct);
  const stroke = hud.isGoldenRush ? "#E04A38" : hud.timeRemainingSec <= 30 ? "#E09A1B" : "#2E9E5B";

  return (
    <header className="kitchen-hud-overlay" aria-label="Papan skor dan waktu Rebut Panen!">
      {/* Left: Compact wooden-and-ribbon live leaderboard tags */}
      <div className="harvest-board-wrap" aria-live="polite">
        <div className="harvest-board-list">
          {hud.players.map((p, idx) => (
            <div
              key={p.id}
              className={`harvest-rank-tag ${p.isLeader ? "is-leader" : ""} ${!p.connected ? "is-offline" : ""}`}
            >
              <span className="harvest-rank-pos tabular-nums">#{idx + 1}</span>
              <span className="harvest-rank-dot" style={{ backgroundColor: p.colorHex }} aria-hidden="true" />
              <span className="harvest-rank-name">{p.nickname}</span>
              <strong className="harvest-rank-score tabular-nums">{p.score}</strong>
            </div>
          ))}
        </div>
        {hud.isGoldenRush && (
          <div className="harvest-rush-ribbon" role="status">
            PANEN RAYA! Bintang Emas 2x
          </div>
        )}
      </div>

      {/* Right: Matching round Sun-Timer dial + enamel controls */}
      <div className="hud-right-cluster">
        <div
          className={`egg-timer-dial ${hud.isGoldenRush ? "is-urgent" : ""}`}
          aria-label={`Sisa waktu ${formatClock(hud.timeRemainingSec)}`}
        >
          <span className="egg-timer-knob" aria-hidden="true" />
          <svg className="egg-timer-svg" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle cx="40" cy="40" r={r} fill="none" stroke="#DFCEB4" strokeWidth="7" />
            <circle
              cx="40"
              cy="40"
              r={r}
              fill="none"
              stroke={stroke}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              transform="rotate(-90 40 40)"
            />
          </svg>
          <div className="egg-timer-face">
            <small>WAKTU</small>
            <strong className="tabular-nums">{formatClock(hud.timeRemainingSec)}</strong>
          </div>
        </div>

        <div className="enamel-tools">
          <div className="brass-room-tag" title={roomLabel}>
            <small>{roomLabel}</small>
            <strong className="tabular-nums">{roomValue}</strong>
          </div>
          <div className="enamel-btn-row">
            <button
              type="button"
              className="enamel-btn"
              onClick={onToggleMute}
              aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              aria-pressed={muted}
            >
              <SoundIcon muted={muted} />
            </button>
            <button
              type="button"
              className="enamel-btn danger"
              onClick={onExit}
              aria-label={exitAriaLabel}
            >
              {exitLabel}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
