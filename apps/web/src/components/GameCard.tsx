import type { GameCatalogMeta } from "@party/shared";
import { Badge } from "./Badge";

interface GameCardProps {
  game: GameCatalogMeta;
  selected: boolean;
  playerCount: number;
}

export function GameCard({ game, selected, playerCount }: GameCardProps) {
  const matchesCount = playerCount >= game.minPlayers && playerCount <= game.maxPlayers;

  return (
    <article
      className={`game-card ${selected ? "selected" : ""}`}
      aria-current={selected ? "true" : undefined}
    >
      <div
        className="game-card-preview"
        style={{
          backgroundColor: selected ? "var(--color-core-navy)" : game.accentTintHex,
          color: selected ? "var(--color-navy-muted)" : game.accentInkHex,
        }}
      >
        <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.06em" }}>
          {game.status === "ready" ? "[PREVIEW GAME]" : `[${game.id === "dapur-santai" ? "TAHAP 4" : "RENCANA MODUL"}]`}
        </span>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Badge tone="info">
          {game.minPlayers === game.maxPlayers
            ? `${game.minPlayers} PEMAIN`
            : `${game.minPlayers}-${game.maxPlayers} PEMAIN`}
        </Badge>
        {matchesCount && <Badge tone="mint">Cocok</Badge>}
      </div>

      <h2 style={{ fontSize: "1.35rem" }}>{game.title}</h2>
      <p style={{ fontSize: "0.9375rem", color: "var(--color-ink-muted)" }}>{game.shortDesc}</p>
    </article>
  );
}
