import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { UserModel } from "../models/User";

const router = Router();

router.get("/top", requireAuth, async (_req, res, next) => {
  try {
    const users = await UserModel.find({}, { fullName: 1, walletBalance: 1, badges: 1 }).sort({ walletBalance: -1 }).limit(50);
    res.json(users);
  } catch (err) { next(err); }
});

export default router;