"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const User_1 = require("../models/User");
const Transaction_1 = require("../models/Transaction");
const zod_1 = require("zod");
const Withdrawal_1 = require("../models/Withdrawal");
const env_1 = require("../config/env");
const router = (0, express_1.Router)();
router.get("/balance", auth_1.requireAuth, async (req, res, next) => {
    try {
        const user = await User_1.UserModel.findById(req.authUser.userId);
        res.json({ balance: user?.walletBalance || 0, symbol: env_1.env.TOKEN_SYMBOL });
    }
    catch (err) {
        next(err);
    }
});
router.get("/transactions", auth_1.requireAuth, async (req, res, next) => {
    try {
        const txs = await Transaction_1.TransactionModel.find({ user: req.authUser.userId }).sort({ createdAt: -1 });
        res.json(txs);
    }
    catch (err) {
        next(err);
    }
});
router.post("/withdraw", auth_1.requireAuth, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ amount: zod_1.z.number().positive(), address: zod_1.z.string(), network: zod_1.z.string().optional() });
        const { amount, address, network } = schema.parse(req.body);
        const user = await User_1.UserModel.findById(req.authUser.userId);
        if (!user)
            throw new Error("User not found");
        if (amount < env_1.env.MIN_WITHDRAWAL_NUMBER)
            return res.status(400).json({ message: `Minimum withdrawal is ${env_1.env.MIN_WITHDRAWAL_NUMBER} ${env_1.env.TOKEN_SYMBOL}` });
        if (user.walletBalance < amount)
            return res.status(400).json({ message: "Insufficient balance" });
        const w = await Withdrawal_1.WithdrawalModel.create({ user: user._id, amountTokens: amount, address, network });
        res.json(w);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=wallet.js.map