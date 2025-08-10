import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";
import { TicketModel } from "../models/Ticket";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const items = await TicketModel.find({ user: req.authUser!.userId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ subject: z.string().min(3), message: z.string().min(1) });
    const { subject, message } = schema.parse(req.body);
    const ticket = await TicketModel.create({ user: req.authUser!.userId, subject, messages: [{ sender: req.authUser!.userId as any, message }] });
    res.json(ticket);
  } catch (err) { next(err); }
});

router.post("/:id/message", requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ message: z.string().min(1) });
    const { message } = schema.parse(req.body);
    const ticket = await TicketModel.findOneAndUpdate({ _id: req.params.id, user: req.authUser!.userId }, { $push: { messages: { sender: req.authUser!.userId as any, message, createdAt: new Date() } } }, { new: true });
    res.json(ticket);
  } catch (err) { next(err); }
});

export default router;