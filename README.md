# Mabareng

Browser-based multiplayer party game platform. A laptop serves as the shared main screen, and each player uses their smartphone as a landscape analog controller. Players join with a QR code or a 4-character room code without creating an account or installing an app.

## Features (MVP)

- **Room and lobby sync:** Create a room, join by QR code or 4-character code, pick a nickname and avatar (12 pastel unisex options), atomic host assignment, and real-time lobby sync for up to 10 smartphones.
- **Mobile controller:** 60-second reconnect window, landscape 360-degree analog joystick, multi-touch A/B buttons, draggable floating menu, landscape prompt, and a 2D test arena on the host screen.
- **Game catalog:** Carousel catalog (`All Games`), game detail view, min/max player validation, player selection when lobby size exceeds game limits, and host controller navigation.
- **Cookmate! 3D:** First cooperative 3D game built with Three.js, procedural cafe diorama, contextual action labels, ticket rail HUD, and analog timer.
- **Results and recovery:** 1 to 3 star result screen, replay, return to catalog, and disconnect handling during active rounds.

## Repository Structure

```text
mabareng/
├── PRD.md                  # Product requirements and acceptance criteria (Indonesian)
├── design.md               # Visual direction and CSS design tokens (Indonesian)
├── architecture.md         # Monorepo layout, Socket.IO contracts, hosting notes (Indonesian)
├── packages/
│   └── shared/             # Shared TypeScript types, events, avatars, catalog, validation
└── apps/
    ├── server/             # Node.js + Socket.IO server (in-memory store, role checks)
    └── web/                # React + Vite + TypeScript + Three.js (host UI & phone controller)
```

## Tech Stack

- TypeScript 5.7, npm workspaces monorepo
- Server: Node.js 20.12+, Socket.IO 4.8, tsx
- Web: React 18, Vite 6, Socket.IO Client, Three.js, `qrcode.react`
- Deployment configs: `vercel.json`, `render.yaml`, `Dockerfile`

## Local Setup

Prerequisite: Node.js 20.12 or newer.

```bash
npm install
npm run dev
```

- Real-time server: `http://localhost:3001` (health endpoint: `/health`)
- Web app: `http://localhost:5173` (Vite proxies `/socket.io` to the server)
- Solo 3D preview for Cookmate! (dev mode only): `http://localhost:5173/preview/dapur-santai` (WASD/Arrow keys to move, Space/E for A, Shift/Q for B)

### Testing with a Phone on the Same Wi-Fi

1. Check your laptop's LAN IP address (for example `192.168.1.6`).
2. Open `http://<laptop-lan-ip>:5173` on the laptop instead of `localhost`, so the QR code points to your LAN IP.
3. Create a room and scan the QR code with your phone camera.
4. Make sure port `5173` is allowed through the laptop firewall.

### Build and Typecheck

```bash
npm run build
npm run typecheck
```

## Environment Variables

See [.env.example](./.env.example). Do not commit `.env` files or secrets to the repository.

## Project Documentation

The detailed product and engineering specs are written in Indonesian:

- [PRD.md](./PRD.md)
- [design.md](./design.md)
- [architecture.md](./architecture.md)
- [game-design.md](./game-design.md)
- [game-design-rebut-panen.md](./game-design-rebut-panen.md)

## License

MIT. See [LICENSE](./LICENSE).
