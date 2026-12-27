import { SoundIcon } from "./Icons";
import { getItemIconPath, getItemLabel, type ItemKind } from "../games/cooking/recipes";
import type { CookingHUDState } from "../games/types";

interface GameHudOverlayProps {
  hud: CookingHUDState;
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

function IngredientChip({ item }: { item: string }) {
  const label = getItemLabel(item as ItemKind);
  return (
    <img
      src={getItemIconPath(item)}
      alt={label}
      title={label}
      width={36}
      height={36}
      style={{ objectFit: "contain" }}
    />
  );
}

function getRecipeTheme(title: string, ingredientCount: number): "salad" | "egg" | "combo" {
  const t = title.toLowerCase();
  if (t.includes("salad") || (t.includes("selada") && ingredientCount === 2)) return "salad";
  if (t.includes("croissant") || (t.includes("telur") && ingredientCount <= 3)) return "egg";
  return "combo";
}

export function GameHudOverlay({
  hud,
  durationSec,
  roomLabel,
  roomValue,
  muted,
  exitLabel,
  exitAriaLabel,
  onToggleMute,
  onExit,
}: GameHudOverlayProps) {
  const timePct = Math.max(0, Math.min(1, hud.timeRemainingSec / Math.max(1, durationSec)));
  const clockRadius = 32;
  const clockCirc = 2 * Math.PI * clockRadius;
  const dashOffset = clockCirc * (1 - timePct);
  const clockUrgent = hud.timeRemainingSec <= 30;
  const clockStroke = clockUrgent ? "#D9433B" : hud.timeRemainingSec <= 60 ? "#E09A1B" : "#28996B";

  return (
    <header className="kitchen-hud-overlay" aria-label="Status dapur dan pesanan">
      {/* Left: Physical brushed-brass ticket rail with hanging torn paper orders */}
      <div className="ticket-rail-wrap" aria-live="polite">
        <div className="ticket-rail-bar" aria-hidden="true">
          <span className="rail-screw left" />
          <span className="rail-screw right" />
        </div>

        <div className="ticket-rail-list">
          {hud.orders.length === 0 ? (
            <div className="ticket-empty">Menunggu pesanan baru...</div>
          ) : (
            hud.orders.map((ord, idx) => {
              const pct = Math.max(0, Math.min(100, (ord.remainingSec / Math.max(1, ord.durationSec)) * 100));
              const urgent = pct < 30;
              const barColor = urgent ? "#C93832" : pct < 55 ? "#D18613" : "#268A62";
              const theme = getRecipeTheme(ord.title, ord.ingredients.length);
              const tiltClass = idx % 2 === 0 ? "tilt-a" : "tilt-b";
              const numLabel = `#${ord.uid.replace(/\D/g, "").padStart(2, "0")}`;

              return (
                <article
                  key={ord.uid}
                  className={`kitchen-ticket theme-${theme} ${tiltClass} ${ord.ingredients.length >= 4 ? "is-wide" : ""} ${urgent ? "is-urgent" : ""}`}
                  aria-label={`Pesanan ${ord.title}, bonus ${ord.points} poin, sisa ${formatClock(ord.remainingSec)}`}
                >
                  <span className="ticket-clip" aria-hidden="true" />
                  <div className="ticket-stamp">
                    <span className="ticket-num tabular-nums">{numLabel}</span>
                    <strong className="ticket-title">{ord.title}</strong>
                    <span className="ticket-pts tabular-nums">+{ord.points}</span>
                  </div>

                  <div className="ticket-paper-body">
                    <div
                      className={`ticket-ingredients ${
                        ord.ingredients.length >= 5
                          ? "is-mega"
                          : ord.ingredients.length === 4
                          ? "is-dense"
                          : ""
                      }`}
                    >
                      {ord.ingredients.map((it, i) => (
                        <span key={it} className="ticket-ing-item">
                          {i > 0 && ord.ingredients.length < 5 && (
                            <span className="ticket-plus" aria-hidden="true">+</span>
                          )}
                          <IngredientChip item={it} />
                        </span>
                      ))}
                    </div>

                    <div className="ticket-timer-row">
                      <div className="ticket-timer-track">
                        <div
                          className="ticket-timer-fill"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                      <span className="ticket-time-text tabular-nums">{formatClock(ord.remainingSec)}</span>
                      {urgent && <span className="ticket-urgent-flag">SEGERA</span>}
                    </div>
                  </div>
                  <div className="ticket-torn-edge" aria-hidden="true" />
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Analog egg-timer dial + miniature chalkboard score placard + compact enamel tabs */}
      <div className="hud-right-cluster">
        <div
          className={`egg-timer-dial ${clockUrgent ? "is-urgent" : ""}`}
          aria-label={`Sisa waktu ${formatClock(hud.timeRemainingSec)}`}
        >
          <span className="egg-timer-knob" aria-hidden="true" />
          <svg className="egg-timer-svg" viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
            <circle cx="40" cy="40" r={clockRadius} fill="none" stroke="#DFCEB4" strokeWidth="7" />
            <circle
              cx="40"
              cy="40"
              r={clockRadius}
              fill="none"
              stroke={clockStroke}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={clockCirc}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 40 40)"
            />
          </svg>
          <div className="egg-timer-face">
            <small>WAKTU</small>
            <strong className="tabular-nums">{formatClock(hud.timeRemainingSec)}</strong>
          </div>
        </div>

        <div className="score-chalk-placard" aria-label={`Skor ${hud.score}, ${hud.ordersServed} pesanan diantar`}>
          <small>SKOR</small>
          <strong className="tabular-nums">{hud.score}</strong>
          <span className="score-served tabular-nums">{hud.ordersServed} diantar</span>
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
