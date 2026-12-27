import { getCatalogGame, type RoomSnapshot } from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";

interface LaptopResultScreenProps {
  snapshot: RoomSnapshot;
}

export function LaptopResultScreen({ snapshot }: LaptopResultScreenProps) {
  const result = snapshot.lastResult;
  const game = getCatalogGame(result?.gameId ?? snapshot.selectedGameId);
  const isComp = result?.mode === "competitive";
  const winnerIds = new Set(result?.winnerPlayerIds ?? []);
  const score = result?.score ?? 0;
  const stars = score >= 750 ? 3 : score >= 450 ? 2 : score >= 200 ? 1 : 0;

  return (
    <section className="result-wrap" aria-labelledby="result-heading">
      <div className="card result-card">
        <Badge tone="info">
          {game?.title ?? "Game"} · {isComp ? "Competitive" : "Cooperative"}
        </Badge>
        <h1 id="result-heading" style={{ fontSize: "clamp(2rem, 4vw, 2.9rem)" }}>
          {isComp ? "Juara Kebun!" : "Ronde Selesai!"}
        </h1>

        {!isComp && (
          <div className="stars-row" aria-label={`Peringkat ${stars} dari 3 bintang`}>
            {[1, 2, 3].map((idx) => (
              <svg
                key={idx}
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill={idx <= stars ? "#F6B93B" : "#ECECE6"}
                stroke={idx <= stars ? "#9A6B00" : "#757F8A"}
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5-4.7-4.6 6.5-.9L12 2.6z" />
              </svg>
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", color: "var(--color-ink-muted)" }}>
            {isComp ? "SKOR TERTINGGI" : "SKOR RONDE"}
          </span>
          <span className="room-code-display tabular-nums">{score}</span>
        </div>

        {result?.summaryText && (
          <p style={{ color: "var(--color-ink-muted)", fontSize: "1.05rem" }}>
            {result.summaryText}
          </p>
        )}

        <div className="result-participants">
          {snapshot.players
            .filter((p) => snapshot.participantIds.includes(p.id))
            .map((p) => {
              const isWinner = isComp && winnerIds.has(p.id);
              return (
                <div
                  key={p.id}
                  className="result-chip"
                  style={isWinner ? { borderColor: "#B8842A", background: "#FCEFC7" } : undefined}
                >
                  <AvatarCircle avatarId={p.avatarId} initial={p.nickname} size={40} />
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
                    <strong style={{ fontSize: "0.95rem" }}>
                      {p.nickname} {isWinner ? "· Pemenang" : ""}
                    </strong>
                    <span style={{ fontSize: "0.75rem", color: "var(--color-ink-muted)" }}>
                      Sesi: {snapshot.sessionScores[p.id] ?? 0}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>

        <div className="hint-bar">
          <Badge tone="host">Host</Badge>
          <span>Tekan Main Ulang atau Kembali ke Katalog dari layar HP Host.</span>
        </div>
      </div>
    </section>
  );
}
