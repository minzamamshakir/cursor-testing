import mongoose, { Schema, Types } from "mongoose";

export type TransactionType = "reward" | "deposit_fiat" | "deposit_crypto" | "withdrawal";
export type TransactionStatus = "pending" | "completed" | "failed" | "cancelled";

export interface TransactionDocument extends mongoose.Document {
  user: Types.ObjectId;
  type: TransactionType;
  amountTokens: number;
  currency?: string; // for fiat/crypto display
  externalId?: string; // stripe/coinbase id
  status: TransactionStatus;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<TransactionDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["reward", "deposit_fiat", "deposit_crypto", "withdrawal"], required: true },
  amountTokens: { type: Number, required: true },
  currency: String,
  externalId: String,
  status: { type: String, enum: ["pending", "completed", "failed", "cancelled"], default: "pending" },
  metadata: {}
}, { timestamps: true });

export const TransactionModel = mongoose.model<TransactionDocument>("Transaction", transactionSchema);