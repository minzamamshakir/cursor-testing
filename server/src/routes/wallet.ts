import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { UserModel } from "../models/User";
import { TransactionModel } from "../models/Transaction";
import { z } from "zod";
import { WithdrawalModel } from "../models/Withdrawal";
import { env } from "../config/env";

const router = Router();

router.get("/balance", requireAuth, async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.authUser!.userId);
    res.json({ balance: user?.walletBalance || 0, symbol: env.TOKEN_SYMBOL });
  } catch (err) { next(err); }
});

router.get("/transactions", requireAuth, async (req, res, next) => {
  try {
    const txs = await TransactionModel.find({ user: req.authUser!.userId }).sort({ createdAt: -1 });
    res.json(txs);
  } catch (err) { next(err); }
});

router.post("/withdraw", requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ amount: z.number().positive(), address: z.string(), network: z.string().optional() });
    const { amount, address, network } = schema.parse(req.body);

    const user = await UserModel.findById(req.authUser!.userId);
    if (!user) throw new Error("User not found");
    if (amount < env.MIN_WITHDRAWAL_NUMBER) return res.status(400).json({ message: `Minimum withdrawal is ${env.MIN_WITHDRAWAL_NUMBER} ${env.TOKEN_SYMBOL}` });
    if (user.walletBalance < amount) return res.status(400).json({ message: "Insufficient balance" });

    const w = await WithdrawalModel.create({ user: user._id, amountTokens: amount, address, network });
    res.json(w);
  } catch (err) { next(err); }
});

export default router;