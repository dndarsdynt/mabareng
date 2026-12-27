import type { CSSProperties } from "react";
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

function CrownBadge() {
  return (
    <svg className="harvest-crown-svg" viewBox="0 0 28 20" width="24" height="17" aria-hidden="true">
      <path
        d="M3 16L2 6L9 10L14 2L19 10L26 6L25 16C25 17.1 24.1 18 23 18H5C3.9 18 3 17.1 3 16Z"
        fill="#FFD54A"
        stroke="#4A2A06"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="13" r="1.8" fill="#E04A38" />
      <circle cx="7.5" cy="13.5" r="1.2" fill="#329F6E" />
      <circle cx="20.5" cy="13.5" r="1.2" fill="#3D6DEB" />
    </svg>
  );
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
      {/* Left: Hanging orchard bunting pennants strung along a hemp twine rope */}
      <div className="harvest-board-wrap" aria-live="polite">
        <div className="harvest-rope-row">
          <span className="harvest-rope-line" aria-hidden="true" />
          <div className="harvest-board-list">
            {hud.players.map((p, idx) => {
              const carry = Math.max(0, Math.min(3, p.carryingCount ?? 0));
              const tiltClass = idx % 2 === 0 ? "tilt-left" : "tilt-right";
              return (
                <article
                  key={p.id}
                  className={`harvest-pennant ${tiltClass} ${p.isLeader ? "is-leader" : ""} ${!p.connected ? "is-offline" : ""}`}
                  style={{ "--team-color": p.colorHex } as CSSProperties}
                >
                  {p.isLeader && <CrownBadge />}
                  <span className="harvest-pennant-pin" aria-hidden="true" />
                  <div className="harvest-pennant-ribbon" aria-hidden="true" />
                  <div className="harvest-pennant-body">
                    <span className="harvest-pennant-rank tabular-nums">{idx + 1}</span>
                    <div className="harvest-pennant-info">
                      <span className="harvest-pennant-name" title={p.nickname}>{p.nickname}</span>
                      <div
                        className="harvest-carry-pips"
                        aria-label={`Membawa ${carry} dari 3 buah`}
                        title={`Membawa ${carry}/3 buah`}
                      >
                        {[0, 1, 2].map((slot) => (
                          <span
                            key={slot}
                            className={`harvest-carry-pip ${slot < carry ? "is-filled" : ""}`}
                            style={slot < carry ? { backgroundColor: p.colorHex } : undefined}
                          />
                        ))}
                      </div>
                    </div>
                    <strong className="harvest-pennant-score tabular-nums">{p.score}</strong>
                  </div>
                </article>
              );
            })}
          </div>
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
