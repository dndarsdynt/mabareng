import { useEffect, useRef, useState } from "react";
import { AVATAR_MAP, type ForwardedInput, type PublicPlayer } from "@party/shared";
import { getSocket } from "../realtime/socketClient";

interface TokenState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  pressedA: boolean;
  pressedB: boolean;
}

interface ControllerTestArenaProps {
  players: PublicPlayer[];
  onClose: () => void;
}

const ARENA_W = 680;
const ARENA_H = 380;
const TOKEN_SIZE = 52;
const SPEED = 260;

export function ControllerTestArena({ players, onClose }: ControllerTestArenaProps) {
  const statesRef = useRef<Map<string, TokenState>>(new Map());
  const [, forceRender] = useState(0);
  const [readout, setReadout] = useState<Array<{ id: string; name: string; vx: number; vy: number; a: boolean; b: boolean }>>([]);

  // Pastikan setiap pemain yang baru masuk punya posisi awal terpisah rapi.
  useEffect(() => {
    const map = statesRef.current;
    players.forEach((p, idx) => {
      if (!map.has(p.id)) {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        map.set(p.id, {
          x: 110 + col * 115,
          y: 120 + row * 120,
          vx: 0,
          vy: 0,
          pressedA: false,
          pressedB: false,
        });
      }
    });
    for (const key of [...map.keys()]) {
      if (!players.some((p) => p.id === key)) {
        map.delete(key);
      }
    }
  }, [players]);

  useEffect(() => {
    const socket = getSocket();
    const onInput = (evt: ForwardedInput) => {
      const st = statesRef.current.get(evt.playerId);
      if (!st) return;
      if (evt.type === "joystick") {
        st.vx = evt.payload.x;
        st.vy = evt.payload.y;
      } else if (evt.type === "button") {
        if (evt.payload.buttonId === "action_a") st.pressedA = evt.payload.pressed;
        if (evt.payload.buttonId === "action_b") st.pressedB = evt.payload.pressed;
      }
    };
    socket.on("input:forward", onInput);
    return () => {
      socket.off("input:forward", onInput);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let lastReadoutAt = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const pad = TOKEN_SIZE / 2 + 8;
      for (const st of statesRef.current.values()) {
        st.x = Math.max(pad, Math.min(ARENA_W - pad, st.x + st.vx * SPEED * dt));
        st.y = Math.max(pad, Math.min(ARENA_H - pad, st.y + st.vy * SPEED * dt));
      }

      forceRender((v) => v + 1);

      if (now - lastReadoutAt > 120) {
        lastReadoutAt = now;
        setReadout(
          players.map((p) => {
            const st = statesRef.current.get(p.id);
            return {
              id: p.id,
              name: p.nickname,
              vx: st?.vx ?? 0,
              vy: st?.vy ?? 0,
              a: st?.pressedA ?? false,
              b: st?.pressedB ?? false,
            };
          })
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [players]);

  return (
    <section className="card test-arena-card" aria-labelledby="arena-heading">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 id="arena-heading" style={{ fontSize: "1.35rem" }}>
            Arena Uji Controller Analog
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--color-ink-muted)" }}>
            Gerakkan analog di HP untuk memindahkan avatar. Tekan tombol A atau B untuk uji multi-touch.
          </p>
        </div>
        <button type="button" className="header-icon-btn" onClick={onClose}>
          Tutup Arena Uji
        </button>
      </div>

      <div className="test-arena-stage" role="img" aria-label="Area simulasi pergerakan avatar dari analog smartphone">
        {players.length === 0 ? (
          <p style={{ color: "var(--color-navy-muted)", fontSize: "0.95rem" }}>
            Menunggu smartphone bergabung ke room.
          </p>
        ) : (
          players.map((p) => {
            const st = statesRef.current.get(p.id);
            if (!st) return null;
            const av = AVATAR_MAP.get(p.avatarId);
            const leftPct = (st.x / ARENA_W) * 100;
            const topPct = (st.y / ARENA_H) * 100;
            return (
              <div
                key={p.id}
                className="arena-token"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                }}
              >
                <span
                  className={`arena-token-circle ${st.pressedA ? "pulse-a" : ""} ${st.pressedB ? "pulse-b" : ""}`}
                  style={{
                    width: TOKEN_SIZE,
                    height: TOKEN_SIZE,
                    backgroundColor: av?.bgHex ?? "#E1E7FE",
                    borderColor: st.pressedA ? "#FFFFFF" : av?.borderHex ?? "#3D52B8",
                    color: av?.inkHex ?? "#2F4199",
                    opacity: p.connected ? 1 : 0.45,
                  }}
                >
                  {p.nickname.slice(0, 1).toUpperCase()}
                </span>
                <span className="arena-token-label">{p.nickname}</span>
              </div>
            );
          })
        )}
      </div>

      {readout.length > 0 && (
        <div className="arena-readout">
          {readout.map((r) => (
            <div key={r.id} className="arena-readout-item tabular-nums">
              <strong>{r.name}</strong>
              <span>x: {r.vx.toFixed(2)}</span>
              <span>y: {r.vy.toFixed(2)}</span>
              <span className={r.a ? "pill-on-a" : ""}>A</span>
              <span className={r.b ? "pill-on-b" : ""}>B</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
