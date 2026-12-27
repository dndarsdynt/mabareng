import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@party/shared";

export type PartySocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const serverUrl = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim() || undefined;

let socketInstance: PartySocket | null = null;

export function getSocket(): PartySocket {
  if (!socketInstance) {
    socketInstance = io(serverUrl, {
      autoConnect: true,
      transports: ["websocket", "polling"],
    });
  }
  return socketInstance;
}
