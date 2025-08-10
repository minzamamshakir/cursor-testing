"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), ".env") });
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    PORT: zod_1.z.string().default("4000"),
    MONGO_URI: zod_1.z.string(),
    CLIENT_URL: zod_1.z.string().default("http://localhost:5173"),
    JWT_ACCESS_SECRET: zod_1.z.string(),
    JWT_REFRESH_SECRET: zod_1.z.string(),
    JWT_ACCESS_EXPIRES_IN: zod_1.z.string().default("15m"),
    JWT_REFRESH_EXPIRES_IN: zod_1.z.string().default("30d"),
    SMTP_HOST: zod_1.z.string().optional(),
    SMTP_PORT: zod_1.z.string().optional(),
    SMTP_USER: zod_1.z.string().optional(),
    SMTP_PASS: zod_1.z.string().optional(),
    SMTP_FROM: zod_1.z.string().optional(),
    STRIPE_SECRET_KEY: zod_1.z.string().optional(),
    STRIPE_WEBHOOK_SECRET: zod_1.z.string().optional(),
    COINBASE_API_KEY: zod_1.z.string().optional(),
    COINBASE_WEBHOOK_SECRET: zod_1.z.string().optional(),
    FILE_UPLOAD_DIR: zod_1.z.string().default(path_1.default.resolve(process.cwd(), "uploads")),
    TWOFA_ISSUER: zod_1.z.string().default("MERNApp"),
    MIN_WITHDRAWAL: zod_1.z.string().default("50"),
    TOKEN_SYMBOL: zod_1.z.string().default("TOK")
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
    // Throwing gives a clearer failure at startup
    throw new Error("Invalid environment configuration");
}
exports.env = {
    ...parsed.data,
    PORT_NUMBER: Number(parsed.data.PORT),
    SMTP_PORT_NUMBER: parsed.data.SMTP_PORT ? Number(parsed.data.SMTP_PORT) : undefined,
    MIN_WITHDRAWAL_NUMBER: Number(parsed.data.MIN_WITHDRAWAL)
};
//# sourceMappingURL=env.js.map