import { GAME_CATALOG, getCatalogGame, type RoomSnapshot } from "@party/shared";
import { AvatarCircle } from "../components/AvatarCircle";
import { Badge } from "../components/Badge";
import { GameCard } from "../components/GameCard";

interface LaptopCatalogScreenProps {
  snapshot: RoomSnapshot;
  notice: string | null;
}

export function LaptopCatalogScreen({ snapshot, notice }: LaptopCatalogScreenProps) {
  const connectedCount = snapshot.players.filter((p) => p.connected).length;
  const selectedGame = getCatalogGame(snapshot.selectedGameId);

  // View C: Pemilihan Peserta (FR-023)
  if (snapshot.status === "selecting_players" && selectedGame) {
    const pickedCount = snapshot.participantIds.length;
    return (
      <section className="catalog-view" aria-labelledby="select-players-heading">
        <div className="catalog-header">
          <div>
            <h1 id="select-players-heading" style={{ fontSize: "clamp(1.6rem, 2.6vw, 2.1rem)" }}>
              Pilih Peserta untuk {selectedGame.title}
            </h1>
            <p style={{ color: "var(--color-ink-muted)", marginTop: 4 }}>
              Pemain melebihi batas game. Host memilih siapa yang bermain ronde ini.
            </p>
          </div>
          <Badge tone={pickedCount >= selectedGame.minPlayers ? "mint" : "host"}>
            {pickedCount} / {selectedGame.maxPlayers} dipilih
          </Badge>
        </div>

        {notice && <div className="alert-notice" role="status">{notice}</div>}

        <div className="participant-grid">
          {snapshot.players.map((p) => {
            const isPicked = snapshot.participantIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`participant-card ${isPicked ? "picked" : ""}`}
              >
                <AvatarCircle avatarId={p.avatarId} initial={p.nickname} size={52} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: "1.05rem", overflowWrap: "anywhere" }}>
                    {p.nickname}
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "var(--color-ink-muted)" }}>
                    {!p.connected ? "Terputus" : isPicked ? "Ikut bermain" : "Menunggu giliran"}
                  </div>
                </div>
                <Badge tone={isPicked ? "mint" : "info"}>
                  {isPicked ? "Ikut" : "Tunggu"}
                </Badge>
              </div>
            );
          })}
        </div>

        <div className="hint-bar">
          <Badge tone="host">Host</Badge>
          <span>Pilih atau lepas pemain langsung dari layar HP Host, lalu tekan Mulai.</span>
        </div>
      </section>
    );
  }

  // View B: Detail Game (FR-021)
  if (selectedGame) {
    const canStart = connectedCount >= selectedGame.minPlayers;
    const needsSelection = connectedCount > selectedGame.maxPlayers;

    return (
      <section className="catalog-view" aria-labelledby="detail-game-heading">
        {notice && <div className="alert-notice" role="status">{notice}</div>}

        <div className="card detail-card">
          {selectedGame.thumbnailUrl ? (
            <div className="detail-preview has-image">
              <img
                src={selectedGame.thumbnailUrl}
                alt={`Preview ${selectedGame.title}`}
                width={640}
                height={360}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>
          ) : (
            <div
              className="detail-preview"
              style={{ backgroundColor: "var(--color-core-navy)", color: "var(--color-navy-muted)" }}
            >
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", fontWeight: 700 }}>
                [PREVIEW: {selectedGame.title.toUpperCase()}]
              </span>
              <span style={{ fontSize: "0.875rem" }}>
                {selectedGame.status === "ready" ? "Siap dimainkan" : "Modul game rencana berikutnya"}
              </span>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Badge tone="info">{selectedGame.modeLabel}</Badge>
              <Badge tone={canStart ? "mint" : "error"}>
                {selectedGame.minPlayers}-{selectedGame.maxPlayers} Pemain
              </Badge>
            </div>

            <h1 id="detail-game-heading" style={{ fontSize: "clamp(1.85rem, 3vw, 2.5rem)" }}>
              {selectedGame.title}
            </h1>

            <p style={{ color: "var(--color-ink-muted)", fontSize: "1.05rem" }}>
              {selectedGame.shortDesc}
            </p>

            <div className="detail-rules">
              <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.06em" }}>
                ATURAN DASAR
              </span>
              <ul>
                {selectedGame.rulesSummary.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </div>

            {!canStart && (
              <div className="alert-error" role="status">
                Butuh minimal {selectedGame.minPlayers} pemain terhubung (saat ini {connectedCount}).
              </div>
            )}
            {canStart && needsSelection && (
              <div className="alert-notice" role="status">
                Pemain berlebih ({connectedCount}). Host akan diminta memilih {selectedGame.maxPlayers} peserta.
              </div>
            )}

            <div className="hint-bar">
              <Badge tone="host">Host</Badge>
              <span>Tekan A (Mulai) untuk lanjut atau B (Kembali) ke daftar game.</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // View A: Katalog Carousel Horizontal (L4, FR-016 - FR-020)
  return (
    <section className="catalog-view" aria-labelledby="catalog-heading">
      <div className="catalog-header">
        <div>
          <h1 id="catalog-heading" style={{ fontSize: "clamp(1.75rem, 2.8vw, 2.25rem)" }}>
            All Games
          </h1>
          <p style={{ color: "var(--color-ink-muted)", marginTop: 4 }}>
            Geser pilihan dengan analog HP Host.
          </p>
        </div>
        <Badge tone="mint">
          {connectedCount} Pemain Terhubung
        </Badge>
      </div>

      {notice && <div className="alert-notice" role="status">{notice}</div>}

      <div className="carousel-row">
        {GAME_CATALOG.map((game, idx) => (
          <GameCard
            key={game.id}
            game={game}
            selected={idx === snapshot.catalogIndex}
            playerCount={connectedCount}
          />
        ))}
      </div>

      <div className="hint-bar">
        <Badge tone="host">Host</Badge>
        <span>Geser analog kiri/kanan untuk memilih game · Tekan A (Pilih) · Tekan B (Kembali ke Lobby)</span>
      </div>
    </section>
  );
}
