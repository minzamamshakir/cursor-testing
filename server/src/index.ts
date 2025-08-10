import http from "http";
import { Server } from "socket.io";
import app from "./app";
import { connectToDatabase } from "./db/mongoose";
import { env } from "./config/env";
import { setSocketServer } from "./utils/socket";

async function start() {
  await connectToDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: env.CLIENT_URL, credentials: true }
  });

  setSocketServer(io);

  io.on("connection", (socket) => {
    const { userId } = socket.handshake.auth as { userId?: string };
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  server.listen(env.PORT_NUMBER, () => {
    console.log(`Server listening on http://localhost:${env.PORT_NUMBER}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});