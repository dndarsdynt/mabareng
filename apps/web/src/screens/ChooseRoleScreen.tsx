import { useState } from "react";
import { Button } from "../components/Button";
import { HeaderBar } from "../components/HeaderBar";
import { LaptopRoleIcon, PhoneRoleIcon } from "../components/Icons";
import { saveScreenToken } from "../realtime/session";
import { getSocket } from "../realtime/socketClient";

interface ChooseRoleScreenProps {
  onGoHome: () => void;
  onRoomCreated: (code: string) => void;
  onGoJoin: () => void;
}

export function ChooseRoleScreen({ onGoHome, onRoomCreated, onGoJoin }: ChooseRoleScreenProps) {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateRoom = () => {
    setError(null);
    setCreating(true);
    const socket = getSocket();

    if (!socket.connected) {
      socket.connect();
    }

    socket.timeout(10_000).emit("room:create", (err, ack) => {
      setCreating(false);
      if (err) {
        setError("Tidak dapat terhubung ke server. Pastikan server berjalan lalu coba lagi.");
        return;
      }
      if (!ack.ok) {
        setError(ack.error.message);
        return;
      }
      saveScreenToken(ack.data.code, ack.data.screenToken);
      onRoomCreated(ack.data.code);
    });
  };

  return (
    <div className="app-shell">
      <HeaderBar onNavigateHome={onGoHome} />
      <main className="page-main" style={{ justifyContent: "center", gap: 28 }}>
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 8 }}>
          <h1 style={{ fontSize: "clamp(1.75rem, 3vw, 2.25rem)", fontWeight: 800 }}>
            Mau ngapain hari ini?
          </h1>
          <p style={{ color: "var(--color-ink-muted)", fontSize: "1.05rem" }}>
            Laptop umumnya membuat room sebagai layar utama. Smartphone bergabung sebagai controller.
          </p>
        </div>

        {error && (
          <div className="alert-error" role="alert" style={{ maxWidth: 860, width: "100%", margin: "0 auto" }}>
            {error}
          </div>
        )}

        <div className="role-grid">
          <section className="card card-active role-card">
            <LaptopRoleIcon />
            <h2 style={{ fontSize: "1.45rem" }}>Buat Room</h2>
            <p style={{ color: "var(--color-ink-muted)" }}>
              Tampilkan QR code dan kode room unik di layar ini agar teman bisa langsung bergabung.
            </p>
            <Button variant="primary" onClick={handleCreateRoom} disabled={creating}>
              {creating ? "Membuat room..." : "Buat Room"}
            </Button>
          </section>

          <section className="card role-card">
            <PhoneRoleIcon />
            <h2 style={{ fontSize: "1.45rem" }}>Gabung Room</h2>
            <p style={{ color: "var(--color-ink-muted)" }}>
              Masukkan kode room dari layar lain untuk ikut bermain. Paling nyaman dibuka dari smartphone.
            </p>
            <Button variant="navy" onClick={onGoJoin}>
              Gabung Room
            </Button>
          </section>
        </div>
      </main>
    </div>
  );
}
