import { Server } from "socket.io";

let ioInstance: Server | null = null;

export function setSocketServer(io: Server) {
  ioInstance = io;
}

export function getSocketServer(): Server {
  if (!ioInstance) throw new Error("Socket server not initialized");
  return ioInstance;
}

export function emitUserNotification(userId: string, payload: { title: string; body: string }) {
  const io = getSocketServer();
  io.to(`user:${userId}`).emit("notification", payload);
}