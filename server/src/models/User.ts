import mongoose, { Schema, Types } from "mongoose";

export type UserRole = "user" | "admin" | "superadmin";
export type KycStatus = "unverified" | "pending" | "verified" | "rejected";

export interface UserDocument extends mongoose.Document {
  email: string;
  passwordHash?: string;
  isEmailVerified: boolean;
  role: UserRole;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;

  kycStatus: KycStatus;
  kycDocs: string[];
  kycRejectionReason?: string;

  twoFactorEnabled: boolean;
  twoFactorSecret?: string;

  walletBalance: number; // in tokens
  badges: string[];
  dailyStreak: number;

  package?: Types.ObjectId;
  packageExpiresAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>({
  email: { type: String, required: true, lowercase: true, unique: true, index: true },
  passwordHash: { type: String },
  isEmailVerified: { type: Boolean, default: false },
  role: { type: String, enum: ["user", "admin", "superadmin"], default: "user" },
  fullName: String,
  avatarUrl: String,
  phone: String,

  kycStatus: { type: String, enum: ["unverified", "pending", "verified", "rejected"], default: "unverified" },
  kycDocs: [{ type: String }],
  kycRejectionReason: String,

  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: String,

  walletBalance: { type: Number, default: 0 },
  badges: [{ type: String }],
  dailyStreak: { type: Number, default: 0 },

  package: { type: Schema.Types.ObjectId, ref: "Package" },
  packageExpiresAt: Date
}, { timestamps: true });

export const UserModel = mongoose.model<UserDocument>("User", userSchema);