"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const app_1 = __importDefault(require("./app"));
const mongoose_1 = require("./db/mongoose");
const env_1 = require("./config/env");
const socket_1 = require("./utils/socket");
async function start() {
    await (0, mongoose_1.connectToDatabase)();
    const server = http_1.default.createServer(app_1.default);
    const io = new socket_io_1.Server(server, {
        cors: { origin: env_1.env.CLIENT_URL, credentials: true }
    });
    (0, socket_1.setSocketServer)(io);
    io.on("connection", (socket) => {
        const { userId } = socket.handshake.auth;
        if (userId) {
            socket.join(`user:${userId}`);
        }
    });
    server.listen(env_1.env.PORT_NUMBER, () => {
        console.log(`Server listening on http://localhost:${env_1.env.PORT_NUMBER}`);
    });
}
start().catch((err) => {
    console.error("Failed to start server", err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map