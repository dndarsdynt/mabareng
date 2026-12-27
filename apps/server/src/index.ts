import { createServer } from "node:http";
import { Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "@party/shared";
import { config } from "./config.js";
import { RoomStore } from "./roomStore.js";
import { registerRoomHandlers } from "./roomHandlers.js";

const httpServer = createServer((req, res) => {
  const path = req.url?.split("?")[0];
  if (path === "/" || path === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "party-server" }));
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: config.corsOrigins,
    methods: ["GET", "POST"],
  },
});

const store = new RoomStore();
registerRoomHandlers(io, store);

httpServer.listen(config.port, () => {
  console.log(`[party-server] listening on http://localhost:${config.port}`);
});
