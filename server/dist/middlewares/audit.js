"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogger = auditLogger;
const AuditLog_1 = require("../models/AuditLog");
function auditLogger(req, res, next) {
    const start = Date.now();
    const userId = req.authUser?.userId;
    res.on("finish", () => {
        void AuditLog_1.AuditLogModel.create({
            user: userId,
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            ip: req.ip,
            userAgent: req.headers["user-agent"],
            action: `${req.method} ${req.path}`,
            createdAt: new Date()
        }).catch(() => { });
    });
    next();
}
//# sourceMappingURL=audit.js.map