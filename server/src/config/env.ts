import { z } from "zod";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.string().default("4000"),
  MONGO_URI: z.string(),
  CLIENT_URL: z.string().default("http://localhost:5173"),

  JWT_ACCESS_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  COINBASE_API_KEY: z.string().optional(),
  COINBASE_WEBHOOK_SECRET: z.string().optional(),

  FILE_UPLOAD_DIR: z.string().default(path.resolve(process.cwd(), "uploads")),
  TWOFA_ISSUER: z.string().default("MERNApp"),
  MIN_WITHDRAWAL: z.string().default("50"),
  TOKEN_SYMBOL: z.string().default("TOK")
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  // Throwing gives a clearer failure at startup
  throw new Error("Invalid environment configuration");
}

export const env = {
  ...parsed.data,
  PORT_NUMBER: Number(parsed.data.PORT),
  SMTP_PORT_NUMBER: parsed.data.SMTP_PORT ? Number(parsed.data.SMTP_PORT) : undefined,
  MIN_WITHDRAWAL_NUMBER: Number(parsed.data.MIN_WITHDRAWAL)
};