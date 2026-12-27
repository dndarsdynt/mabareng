import type { PublicPlayer } from "@party/shared";
import { AvatarCircle } from "./AvatarCircle";
import { Badge } from "./Badge";
import { Button } from "./Button";

interface PlayerRowProps {
  player: PublicPlayer;
  avatarSize?: number;
  onKick?: (player: PublicPlayer) => void;
}

export function PlayerRow({ player, avatarSize = 60, onKick }: PlayerRowProps) {
  return (
    <div className="player-row">
      <AvatarCircle avatarId={player.avatarId} initial={player.nickname} size={avatarSize} />
      <div className="player-row-meta">
        <span className="player-row-name">{player.nickname}</span>
        <span className={`player-row-status ${player.connected ? "online" : "offline"}`}>
          {player.connected ? "Terhubung" : "Terputus (menunggu 60 detik)"}
        </span>
      </div>
      {player.role === "host" && <Badge tone="host">Host</Badge>}
      {onKick && player.role !== "host" && (
        <Button
          variant="surface"
          onClick={() => onKick(player)}
          aria-label={`Keluarkan ${player.nickname}`}
          style={{ minHeight: 44, padding: "8px 14px", fontSize: "0.875rem" }}
        >
          Keluarkan
        </Button>
      )}
    </div>
  );
}
