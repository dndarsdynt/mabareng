import { useEffect, useState } from "react";
import type { RoomSnapshot } from "@party/shared";
import { getSocket } from "./socketClient";

export function useSocketConnection() {
  const socket = getSocket();
  const [connected, setConnected] = useState(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  return { socket, connected };
}

export function useRoomEvents(handlers: {
  onSnapshot?: (snapshot: RoomSnapshot) => void;
  onClosed?: (payload: { reason: string; message: string }) => void;
  onKicked?: (payload: { message: string }) => void;
  onNotice?: (payload: { message: string }) => void;
}) {
  useEffect(() => {
    const socket = getSocket();
    const s = (snap: RoomSnapshot) => handlers.onSnapshot?.(snap);
    const c = (payload: { reason: string; message: string }) => handlers.onClosed?.(payload);
    const k = (payload: { message: string }) => handlers.onKicked?.(payload);
    const n = (payload: { message: string }) => handlers.onNotice?.(payload);

    socket.on("room:snapshot", s);
    socket.on("room:closed", c);
    socket.on("player:kicked", k);
    socket.on("room:notice", n);

    return () => {
      socket.off("room:snapshot", s);
      socket.off("room:closed", c);
      socket.off("player:kicked", k);
      socket.off("room:notice", n);
    };
  }, [handlers]);
}
