import type { Server as SocketIOServer } from "socket.io";

declare global {
  var __io: SocketIOServer | undefined;
}

export function setSocketServer(io: SocketIOServer) {
  globalThis.__io = io;
}

export function getSocketServer(): SocketIOServer | undefined {
  return globalThis.__io;
}
