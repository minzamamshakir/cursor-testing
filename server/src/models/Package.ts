import mongoose, { Schema } from "mongoose";

export interface PackageDocument extends mongoose.Document {
  name: string;
  priceUsd: number;
  isPremium: boolean;
  dailyTaskLimit: number;
  rewardMultiplier: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const packageSchema = new Schema<PackageDocument>({
  name: { type: String, required: true },
  priceUsd: { type: Number, required: true },
  isPremium: { type: Boolean, default: false },
  dailyTaskLimit: { type: Number, default: 5 },
  rewardMultiplier: { type: Number, default: 1 },
  description: String
}, { timestamps: true });

export const PackageModel = mongoose.model<PackageDocument>("Package", packageSchema);