import mongoose, { Schema, Types } from "mongoose";

export interface AuditLogDocument extends mongoose.Document {
  user?: Types.ObjectId;
  method: string;
  path: string;
  statusCode: number;
  ip?: string;
  userAgent?: string;
  action?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User" },
  method: String,
  path: String,
  statusCode: Number,
  ip: String,
  userAgent: String,
  action: String,
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false });

export const AuditLogModel = mongoose.model<AuditLogDocument>("AuditLog", auditLogSchema);