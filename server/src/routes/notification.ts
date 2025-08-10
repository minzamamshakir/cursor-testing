import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { NotificationModel } from "../models/Notification";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const items = await NotificationModel.find({ user: req.authUser!.userId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/mark-read", requireAuth, async (req, res, next) => {
  try {
    await NotificationModel.updateMany({ user: req.authUser!.userId, read: false }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;