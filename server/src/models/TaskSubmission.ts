import mongoose, { Schema, Types } from "mongoose";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface TaskSubmissionDocument extends mongoose.Document {
  user: Types.ObjectId;
  task: Types.ObjectId;
  proofText?: string;
  proofFiles: string[];
  status: SubmissionStatus;
  rejectionReason?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const taskSubmissionSchema = new Schema<TaskSubmissionDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  task: { type: Schema.Types.ObjectId, ref: "Task", required: true, index: true },
  proofText: String,
  proofFiles: [{ type: String }],
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  rejectionReason: String,
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date
}, { timestamps: true });

export const TaskSubmissionModel = mongoose.model<TaskSubmissionDocument>("TaskSubmission", taskSubmissionSchema);