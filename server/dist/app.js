"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const path_1 = __importDefault(require("path"));
const env_1 = require("./config/env");
const error_1 = require("./middlewares/error");
const audit_1 = require("./middlewares/audit");
const auth_1 = __importDefault(require("./routes/auth"));
const user_1 = __importDefault(require("./routes/user"));
const task_1 = __importDefault(require("./routes/task"));
const admin_1 = __importDefault(require("./routes/admin"));
const wallet_1 = __importDefault(require("./routes/wallet"));
const notification_1 = __importDefault(require("./routes/notification"));
const ticket_1 = __importDefault(require("./routes/ticket"));
const payment_1 = __importDefault(require("./routes/payment"));
const leaderboard_1 = __importDefault(require("./routes/leaderboard"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: env_1.env.CLIENT_URL, credentials: true }));
app.use((0, helmet_1.default)());
app.use((0, morgan_1.default)("dev"));
app.use((0, cookie_parser_1.default)());
// Stripe webhooks may need raw body, but for most routes JSON is fine
app.use(express_1.default.json({ limit: "2mb" }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use("/uploads", express_1.default.static(path_1.default.resolve(env_1.env.FILE_UPLOAD_DIR)));
// Rate limiting basic
const limiter = (0, express_rate_limit_1.default)({ windowMs: 15 * 60 * 1000, max: 300 });
app.use(limiter);
app.use(audit_1.auditLogger);
// Routes
app.use("/api/auth", auth_1.default);
app.use("/api/users", user_1.default);
app.use("/api/tasks", task_1.default);
app.use("/api/wallet", wallet_1.default);
app.use("/api/notifications", notification_1.default);
app.use("/api/tickets", ticket_1.default);
app.use("/api/payments", payment_1.default);
app.use("/api/leaderboard", leaderboard_1.default);
app.use("/api/payments/stripe/webhook", express_1.default.raw({ type: "application/json" }));
app.use("/api/admin", admin_1.default);
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use(error_1.notFoundHandler);
app.use(error_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map