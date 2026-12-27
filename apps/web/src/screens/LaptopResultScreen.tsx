import { useEffect, useMemo, useState } from "react";
import { getCatalogGame, type RoomSnapshot } from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";
import { playCelebrationFanfare } from "../games/cooking/sound";

interface LaptopResultScreenProps {
  snapshot: RoomSnapshot;
}

const CONFETTI_COLORS = ["#FFD136", "#FF5E6B", "#34D19E", "#4D7BFF", "#FF9A3C", "#FFF6DC"];

export function LaptopResultScreen({ snapshot }: LaptopResultScreenProps) {
  const result = snapshot.lastResult;
  const game = getCatalogGame(result?.gameId ?? snapshot.selectedGameId);
  const isComp = result?.mode === "competitive";
  const winnerIds = new Set(result?.winnerPlayerIds ?? []);
  const targetScore = result?.score ?? 0;
  const stars = targetScore >= 800 ? 3 : targetScore >= 480 ? 2 : targetScore >= 200 ? 1 : 0;

  const [displayScore, setDisplayScore] = useState(0);
  const [burstKey, setBurstKey] = useState(1);

  const confetti = useMemo(
    () =>
      Array.from({ length: 38 }, (_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 98}%`,
        delay: `${((i * 13) % 14) * 0.08}s`,
        dur: `${2.8 + (i % 5) * 0.45}s`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rot: `${(i * 47) % 360}deg`,
        w: i % 3 === 0 ? 12 : 9,
        h: i % 3 === 0 ? 6 : 14,
      })),
    []
  );

  // Celebratory sound fanfare + animated score count-up
  useEffect(() => {
    if (!snapshot.mutedMainAudio) {
      playCelebrationFanfare(stars, isComp);
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || targetScore <= 0) {
      setDisplayScore(targetScore);
      return;
    }

    let raf = 0;
    const duration = 1100;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(targetScore * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetScore, stars, isComp, snapshot.mutedMainAudio, burstKey]);

  const participants = snapshot.players.filter((p) => snapshot.participantIds.includes(p.id));
  const titleText = isComp ? "Juara Kebun!" : stars === 3 ? "Luar Biasa!" : "Ronde Selesai!";

  return (
    <section
      className={`result-stage ${isComp ? "theme-harvest" : "theme-cook"}`}
      aria-labelledby="result-heading"
    >
      {/* Celebratory confetti burst layer */}
      <div className="result-confetti-layer" key={burstKey} aria-hidden="true">
        {confetti.map((c) => (
          <span
            key={c.id}
            className="result-confetti-piece"
            style={{
              left: c.left,
              width: c.w,
              height: c.h,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.dur,
              transform: `rotate(${c.rot})`,
            }}
          />
        ))}
      </div>

      {/* Subtle warm radial stage spotlight */}
      <div className="result-sunburst" aria-hidden="true" />

      <div className="result-plaque">
        <div className="result-ribbon-top">
          <span>{game?.title ?? "Mabareng"}</span>
          <span className="result-ribbon-sep" aria-hidden="true">•</span>
          <span>{isComp ? "KOMPETITIF" : "CO-OP"}</span>
        </div>

        <h1 id="result-heading" className="result-title">
          {titleText}
        </h1>

        {!isComp ? (
          <div className="result-stars-row" aria-label={`Peringkat ${stars} dari 3 bintang`}>
            {[1, 2, 3].map((idx) => {
              const lit = idx <= stars;
              return (
                <svg
                  key={`${burstKey}-${idx}`}
                  className={`result-star-svg ${lit ? "is-lit" : ""}`}
                  style={{ animationDelay: `${0.18 + idx * 0.16}s` }}
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.4l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4z"
                    fill={lit ? "#FFD23F" : "#3E4A56"}
                    stroke={lit ? "#5C3504" : "#242D36"}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  {lit && (
                    <path
                      d="M12 5.2l1.8 3.6 3.9.5-2.8 2.8.6 3.8L12 14"
                      fill="#FFF6B8"
                      fillOpacity="0.65"
                    />
                  )}
                </svg>
              );
            })}
          </div>
        ) : (
          <div className="result-crown-wrap" aria-hidden="true">
            <svg width="70" height="50" viewBox="0 0 70 50">
              <path
                d="M8 40L4 12L22 24L35 4L48 24L66 12L62 40C62 43.3 59.3 46 56 46H14C10.7 46 8 43.3 8 40Z"
                fill="#FFD23F"
                stroke="#4F2D06"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <circle cx="35" cy="33" r="4.5" fill="#E04A38" />
              <circle cx="20" cy="34" r="3.2" fill="#32B27A" />
              <circle cx="50" cy="34" r="3.2" fill="#3D6DEB" />
            </svg>
          </div>
        )}

        <div className="result-score-box">
          <span className="result-score-label">
            {isComp ? "SKOR TERTINGGI" : "SKOR RONDE"}
          </span>
          <strong className="result-score-num tabular-nums">{displayScore}</strong>
        </div>

        {result?.summaryText && (
          <p className="result-summary">{result.summaryText}</p>
        )}

        <div className="result-players-grid">
          {participants.map((p, idx) => {
            const isWinner = isComp && winnerIds.has(p.id);
            return (
              <div
                key={p.id}
                className={`result-player-card ${isWinner ? "is-winner" : ""}`}
                style={{ animationDelay: `${0.35 + idx * 0.1}s` }}
              >
                {isWinner && <span className="result-winner-tag">JUARA</span>}
                <AvatarCircle avatarId={p.avatarId} initial={p.nickname} size={50} />
                <div className="result-player-meta">
                  <strong>{p.nickname}</strong>
                  <span>Sesi: {snapshot.sessionScores[p.id] ?? 0} poin</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="result-actions-row">
          <button
            type="button"
            className="result-fx-btn"
            onClick={() => setBurstKey((k) => k + 1)}
          >
            Rayakan Lagi!
          </button>
          <div className="result-host-note">
            <Badge tone="host">Host</Badge>
            <span>Tekan Main Ulang atau Kembali ke Katalog dari layar HP Host.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
