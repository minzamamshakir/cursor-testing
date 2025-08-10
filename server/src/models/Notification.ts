import mongoose, { Schema, Types } from "mongoose";

export interface NotificationDocument extends mongoose.Document {
  user: Types.ObjectId;
  title: string;
  body: string;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<NotificationDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  read: { type: Boolean, default: false, index: true }
}, { timestamps: true });

export const NotificationModel = mongoose.model<NotificationDocument>("Notification", notificationSchema);