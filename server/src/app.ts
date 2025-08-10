import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middlewares/error";
import { auditLogger } from "./middlewares/audit";

import authRouter from "./routes/auth";
import userRouter from "./routes/user";
import taskRouter from "./routes/task";
import adminRouter from "./routes/admin";
import walletRouter from "./routes/wallet";
import notificationRouter from "./routes/notification";
import ticketRouter from "./routes/ticket";
import paymentRouter from "./routes/payment";
import leaderboardRouter from "./routes/leaderboard";

const app = express();

app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(helmet());
app.use(morgan("dev"));
app.use(cookieParser());

// Stripe webhooks may need raw body, but for most routes JSON is fine
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.resolve(env.FILE_UPLOAD_DIR)));

// Rate limiting basic
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 300 });
app.use(limiter);

app.use(auditLogger);

// Routes
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/wallet", walletRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/tickets", ticketRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/leaderboard", leaderboardRouter);
app.use("/api/payments/stripe/webhook", express.raw({ type: "application/json" }));
app.use("/api/admin", adminRouter);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use(notFoundHandler);
app.use(errorHandler);

export default app;