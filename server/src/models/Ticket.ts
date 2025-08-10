import mongoose, { Schema, Types } from "mongoose";

export type TicketStatus = "open" | "closed" | "pending";

interface TicketMessage {
  sender: Types.ObjectId; // user or admin
  message: string;
  createdAt: Date;
}

export interface TicketDocument extends mongoose.Document {
  user: Types.ObjectId;
  subject: string;
  messages: TicketMessage[];
  status: TicketStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ticketMessageSchema = new Schema<TicketMessage>({
  sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const ticketSchema = new Schema<TicketDocument>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: String, required: true },
  messages: [ticketMessageSchema],
  status: { type: String, enum: ["open", "closed", "pending"], default: "open" }
}, { timestamps: true });

export const TicketModel = mongoose.model<TicketDocument>("Ticket", ticketSchema);