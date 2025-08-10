import { Router } from "express";
import Stripe from "stripe";
import { env } from "../config/env";
import { requireAuth } from "../middlewares/auth";
import { PackageModel } from "../models/Package";
import { UserModel } from "../models/User";
import { TransactionModel } from "../models/Transaction";
import { z } from "zod";

const router = Router();
const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;

router.get("/packages", async (_req, res, next) => {
  try {
    const items = await PackageModel.find().sort({ priceUsd: 1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/create-checkout-session", requireAuth, async (req, res, next) => {
  try {
    if (!stripe) return res.status(400).json({ message: "Stripe not configured" });
    const schema = z.object({ packageId: z.string() });
    const { packageId } = schema.parse(req.body);
    const pkg = await PackageModel.findById(packageId);
    if (!pkg) return res.status(404).json({ message: "Package not found" });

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
      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel`,
      metadata: { packageId: String(pkg._id), userId: req.authUser!.userId }
    });

    res.json({ id: session.id, url: session.url });
  } catch (err) { next(err); }
});

router.post("/stripe/webhook", async (req, res) => {
  // Note: For production, use raw body parser and signature verification
  const event = req.body; // Simplified for demo; secure with stripe.webhooks.constructEvent
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const pkgId = session.metadata?.packageId;
    const userId = session.metadata?.userId;
    if (pkgId && userId) {
      const pkg = await PackageModel.findById(pkgId);
      const user = await UserModel.findById(userId);
      if (pkg && user) {
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        (user as any).package = pkg._id as any;
        user.packageExpiresAt = expiresAt;
        await user.save();
        await TransactionModel.create({ user: user._id, type: "deposit_fiat", amountTokens: 0, currency: "usd", externalId: session.id, status: "completed", metadata: { package: pkg.name } });
      }
    }
  }
  res.json({ received: true });
});

router.post("/crypto/manual-intent", requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ packageId: z.string(), txId: z.string(), amountUsd: z.number() });
    const { packageId, txId, amountUsd } = schema.parse(req.body);
    const pkg = await PackageModel.findById(packageId);
    if (!pkg) return res.status(404).json({ message: "Package not found" });
    await TransactionModel.create({ user: req.authUser!.userId as any, type: "deposit_crypto", amountTokens: 0, currency: "usd", externalId: txId, status: "pending", metadata: { package: pkg.name, amountUsd } });
    res.json({ message: "Recorded. Awaiting admin confirmation." });
  } catch (err) { next(err); }
});

export default router;