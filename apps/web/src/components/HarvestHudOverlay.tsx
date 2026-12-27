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

function LeafSprig() {
  return (
    <svg className="harvest-dial-leaf" viewBox="0 0 32 24" width="26" height="20" aria-hidden="true">
      <path
        d="M5 20C3 9 14 2 28 4C26 15 17 22 5 20Z"
        fill="#49C968"
        stroke="#274217"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M7 19C13 13 19 9 25 6"
        stroke="#C5FFA0"
        strokeWidth="2"
        strokeLinecap="round"
      />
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
  const stroke = hud.isGoldenRush ? "#D93D32" : hud.timeRemainingSec <= 30 ? "#E09A1B" : "#2D9B5B";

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

      {/* Right: Harvest Sun-Dial Timer + riveted orchard wood controls */}
      <div className="harvest-right-cluster">
        <div
          className={`harvest-sun-dial ${hud.isGoldenRush ? "is-urgent" : ""}`}
          aria-label={`Sisa waktu ${formatClock(hud.timeRemainingSec)}`}
        >
          <LeafSprig />
          <span className="harvest-dial-ring" aria-hidden="true" />
          <svg className="harvest-dial-svg" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle cx="40" cy="40" r={r} fill="none" stroke="#E8D8B8" strokeWidth="7" />
            <circle cx="40" cy="8" r="2.2" fill="#9E7B48" />
            <circle cx="72" cy="40" r="2.2" fill="#9E7B48" />
            <circle cx="40" cy="72" r="2.2" fill="#9E7B48" />
            <circle cx="8" cy="40" r="2.2" fill="#9E7B48" />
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
          <div className="harvest-dial-face">
            <small>WAKTU</small>
            <strong className="tabular-nums">{formatClock(hud.timeRemainingSec)}</strong>
          </div>
        </div>

        <div className="harvest-tools-board">
          <div className="harvest-wood-tag" title={roomLabel}>
            <span className="harvest-rivet left" aria-hidden="true" />
            <span className="harvest-rivet right" aria-hidden="true" />
            <small>{roomLabel}</small>
            <strong className="tabular-nums">{roomValue}</strong>
          </div>
          <div className="harvest-btn-row">
            <button
              type="button"
              className="harvest-wood-btn"
              onClick={onToggleMute}
              aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
              aria-pressed={muted}
            >
              <SoundIcon muted={muted} />
            </button>
            <button
              type="button"
              className="harvest-wood-btn danger"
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
