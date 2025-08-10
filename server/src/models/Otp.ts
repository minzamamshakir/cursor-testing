import mongoose, { Schema } from "mongoose";

export interface OtpDocument extends mongoose.Document {
  email: string;
  otpHash: string;
  purpose: "signin" | "signup" | "password_reset";
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const otpSchema = new Schema<OtpDocument>({
  email: { type: String, required: true, index: true },
  otpHash: { type: String, required: true },
  purpose: { type: String, enum: ["signin", "signup", "password_reset"], required: true },
  expiresAt: { type: Date, required: true, index: true }
}, { timestamps: true });

export const OtpModel = mongoose.model<OtpDocument>("Otp", otpSchema);