import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { HeaderBar } from "../components/HeaderBar";
import { HeroControllerIllustration } from "../components/Icons";

interface LandingScreenProps {
  onStart: () => void;
  onGoHome: () => void;
}

export function LandingScreen({ onStart, onGoHome }: LandingScreenProps) {
  return (
    <div className="app-shell">
      <HeaderBar onNavigateHome={onGoHome} />
      <main className="page-main">
        <section className="hero-split" aria-labelledby="hero-heading">
          <div className="hero-copy">
            <Badge tone="info">Konsol Pesta di Browser</Badge>
            <h1 id="hero-heading" className="hero-title">
              Kumpul, pindai, lalu main bareng.
            </h1>
            <p className="hero-desc">
              Laptop menjadi layar utama, smartphone tiap pemain menjadi controller.
              Tanpa instalasi, tanpa akun, dan mudah dipahami siapa saja.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 4 }}>
              <Button variant="primary" onClick={onStart}>
                Mulai
              </Button>
            </div>
          </div>

          <div className="hero-art">
            <HeroControllerIllustration />
            <p style={{ fontSize: "0.9375rem", fontWeight: 500 }}>
              1 Laptop + hingga 10 Smartphone
            </p>
          </div>
        </section>

        <footer
          style={{
            paddingTop: 16,
            textAlign: "center",
            fontSize: "0.875rem",
            color: "var(--color-ink-muted)",
          }}
        >
          Tahap 1 MVP: Sistem Room, QR, Kode Unik, Nickname, Avatar, dan Host
        </footer>
      </main>
    </div>
  );
}
