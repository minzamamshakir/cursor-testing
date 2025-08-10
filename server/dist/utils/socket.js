"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setSocketServer = setSocketServer;
exports.getSocketServer = getSocketServer;
exports.emitUserNotification = emitUserNotification;
let ioInstance = null;
function setSocketServer(io) {
    ioInstance = io;
}
function getSocketServer() {
    if (!ioInstance)
        throw new Error("Socket server not initialized");
    return ioInstance;
}
function emitUserNotification(userId, payload) {
    const io = getSocketServer();
    io.to(`user:${userId}`).emit("notification", payload);
}
//# sourceMappingURL=socket.js.map