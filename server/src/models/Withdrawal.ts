import mongoose, { Schema, Types } from "mongoose";

export type WithdrawalStatus = "pending" | "approved" | "rejected" | "paid";

export interface WithdrawalDocument extends mongoose.Document {
  user: Types.ObjectId;
  amountTokens: number;
  address: string;
  network?: string;
  status: WithdrawalStatus;
  txId?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const withdrawalSchema = new Schema<WithdrawalDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  amountTokens: { type: Number, required: true },
  address: { type: String, required: true },
  network: String,
  status: { type: String, enum: ["pending", "approved", "rejected", "paid"], default: "pending" },
  txId: String,
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date
}, { timestamps: true });

export const WithdrawalModel = mongoose.model<WithdrawalDocument>("Withdrawal", withdrawalSchema);