"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const stripe_1 = __importDefault(require("stripe"));
const env_1 = require("../config/env");
const auth_1 = require("../middlewares/auth");
const Package_1 = require("../models/Package");
const User_1 = require("../models/User");
const Transaction_1 = require("../models/Transaction");
const zod_1 = require("zod");
const router = (0, express_1.Router)();
const stripe = env_1.env.STRIPE_SECRET_KEY ? new stripe_1.default(env_1.env.STRIPE_SECRET_KEY) : null;
router.get("/packages", async (_req, res, next) => {
    try {
        const items = await Package_1.PackageModel.find().sort({ priceUsd: 1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/create-checkout-session", auth_1.requireAuth, async (req, res, next) => {
    try {
        if (!stripe)
            return res.status(400).json({ message: "Stripe not configured" });
        const schema = zod_1.z.object({ packageId: zod_1.z.string() });
        const { packageId } = schema.parse(req.body);
        const pkg = await Package_1.PackageModel.findById(packageId);
        if (!pkg)
            return res.status(404).json({ message: "Package not found" });
        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            payment_method_types: ["card"],
            line_items: [{
                    price_data: {
                        currency: "usd",
                        unit_amount: Math.round(pkg.priceUsd * 100),
                        product_data: { name: pkg.name, description: pkg.description || undefined }
                    },
                    quantity: 1
                }],
            success_url: `${env_1.env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env_1.env.CLIENT_URL}/payment/cancel`,
            metadata: { packageId: String(pkg._id), userId: req.authUser.userId }
        });
        res.json({ id: session.id, url: session.url });
    }
    catch (err) {
        next(err);
    }
});
router.post("/stripe/webhook", async (req, res) => {
    // Note: For production, use raw body parser and signature verification
    const event = req.body; // Simplified for demo; secure with stripe.webhooks.constructEvent
    if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        const pkgId = session.metadata?.packageId;
        const userId = session.metadata?.userId;
        if (pkgId && userId) {
            const pkg = await Package_1.PackageModel.findById(pkgId);
            const user = await User_1.UserModel.findById(userId);
            if (pkg && user) {
                const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                user.package = pkg._id;
                user.packageExpiresAt = expiresAt;
                await user.save();
                await Transaction_1.TransactionModel.create({ user: user._id, type: "deposit_fiat", amountTokens: 0, currency: "usd", externalId: session.id, status: "completed", metadata: { package: pkg.name } });
            }
        }
    }
    res.json({ received: true });
});
router.post("/crypto/manual-intent", auth_1.requireAuth, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ packageId: zod_1.z.string(), txId: zod_1.z.string(), amountUsd: zod_1.z.number() });
        const { packageId, txId, amountUsd } = schema.parse(req.body);
        const pkg = await Package_1.PackageModel.findById(packageId);
        if (!pkg)
            return res.status(404).json({ message: "Package not found" });
        await Transaction_1.TransactionModel.create({ user: req.authUser.userId, type: "deposit_crypto", amountTokens: 0, currency: "usd", externalId: txId, status: "pending", metadata: { package: pkg.name, amountUsd } });
        res.json({ message: "Recorded. Awaiting admin confirmation." });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=payment.js.map