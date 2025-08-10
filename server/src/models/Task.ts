import mongoose, { Schema, Types } from "mongoose";

export type TaskType = "watch_video" | "subscribe_channel" | "like_post" | "fill_form" | "upload_proof";
export type TaskStatus = "active" | "closed";

export interface TaskDocument extends mongoose.Document {
  title: string;
  description?: string;
  type: TaskType;
  rewardTokens: number;
  proofRequired: boolean;
  deadline?: Date;
  maxUsers?: number;
  createdBy: Types.ObjectId; // admin
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<TaskDocument>({
  title: { type: String, required: true },
  description: String,
  type: { type: String, enum: ["watch_video", "subscribe_channel", "like_post", "fill_form", "upload_proof"], required: true },
  rewardTokens: { type: Number, required: true },
  proofRequired: { type: Boolean, default: true },
  deadline: Date,
  maxUsers: Number,
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["active", "closed"], default: "active" }
}, { timestamps: true });

export const TaskModel = mongoose.model<TaskDocument>("Task", taskSchema);