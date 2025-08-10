import mongoose from "mongoose";
import { env } from "../config/env";

export async function connectToDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.MONGO_URI, {
    autoIndex: env.NODE_ENV !== "production"
  });
  // Index error listener
  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err);
  });
}