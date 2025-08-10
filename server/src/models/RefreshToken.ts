import mongoose, { Schema, Types } from "mongoose";

export interface RefreshTokenDocument extends mongoose.Document {
  user: Types.ObjectId;
  tokenId: string; // uuid
  tokenHash: string; // hashed token string
  isRevoked: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<RefreshTokenDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenId: { type: String, required: true, unique: true },
  tokenHash: { type: String, required: true },
  isRevoked: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: true }
}, { timestamps: true });

export const RefreshTokenModel = mongoose.model<RefreshTokenDocument>("RefreshToken", refreshTokenSchema);