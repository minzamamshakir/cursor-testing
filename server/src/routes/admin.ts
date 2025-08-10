import { Router } from "express";
import { requireAuth, requireRoles } from "../middlewares/auth";
import { UserModel } from "../models/User";
import { PackageModel } from "../models/Package";
import { TaskModel } from "../models/Task";
import { TaskSubmissionModel } from "../models/TaskSubmission";
import { WithdrawalModel } from "../models/Withdrawal";
import { TransactionModel } from "../models/Transaction";
import { NotificationModel } from "../models/Notification";
import { z } from "zod";
import { emitUserNotification } from "../utils/socket";
import dayjs from "dayjs";

const router = Router();
const adminGuard = [requireAuth, requireRoles(["admin", "superadmin"])];

// Users & KYC
router.get("/users", ...adminGuard, async (_req, res, next) => {
  try {
    const users = await UserModel.find().select("-passwordHash -twoFactorSecret").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) { next(err); }
});

router.post("/kyc/:userId/verify", ...adminGuard, async (req, res, next) => {
  try {
    const user = await UserModel.findByIdAndUpdate(req.params.userId, { kycStatus: "verified", kycRejectionReason: undefined }, { new: true });
    res.json(user);
  } catch (err) { next(err); }
});

router.post("/kyc/:userId/reject", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().min(3) });
    const { reason } = schema.parse(req.body);
    const user = await UserModel.findByIdAndUpdate(req.params.userId, { kycStatus: "rejected", kycRejectionReason: reason }, { new: true });
    res.json(user);
  } catch (err) { next(err); }
});

// Packages
router.get("/packages", ...adminGuard, async (_req, res, next) => {
  try {
    const items = await PackageModel.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/packages", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ name: z.string(), priceUsd: z.number(), isPremium: z.boolean().optional(), dailyTaskLimit: z.number(), rewardMultiplier: z.number(), description: z.string().optional() });
    const data = schema.parse(req.body);
    const doc = await PackageModel.create(data);
    res.json(doc);
  } catch (err) { next(err); }
});

router.put("/packages/:id", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ name: z.string().optional(), priceUsd: z.number().optional(), isPremium: z.boolean().optional(), dailyTaskLimit: z.number().optional(), rewardMultiplier: z.number().optional(), description: z.string().optional() });
    const data = schema.parse(req.body);
    const doc = await PackageModel.findByIdAndUpdate(req.params.id, data, { new: true });
    res.json(doc);
  } catch (err) { next(err); }
});

// Tasks
router.post("/tasks", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ title: z.string(), description: z.string().optional(), type: z.enum(["watch_video", "subscribe_channel", "like_post", "fill_form", "upload_proof"]), rewardTokens: z.number(), proofRequired: z.boolean().optional(), deadline: z.string().datetime().optional(), maxUsers: z.number().optional() });
    const data = schema.parse(req.body);
    const doc = await TaskModel.create({ ...data, deadline: data.deadline ? new Date(data.deadline) : undefined, createdBy: req.authUser!.userId });
    res.json(doc);
  } catch (err) { next(err); }
});

router.get("/tasks/submissions", ...adminGuard, async (_req, res, next) => {
  try {
    const items = await TaskSubmissionModel.find({ status: "pending" }).populate("user task").sort({ createdAt: 1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/tasks/submissions/:id/approve", ...adminGuard, async (req, res, next) => {
  try {
    const sub = await TaskSubmissionModel.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "Not found" });
    sub.status = "approved";
    sub.reviewedBy = req.authUser!.userId as any;
    sub.reviewedAt = new Date();
    await sub.save();

    const [task, user] = await Promise.all([
      TaskModel.findById(sub.task),
      UserModel.findById(sub.user).populate("package")
    ]);

    if (task && user) {
      const multiplier = (user.package as any)?.rewardMultiplier || 1;
      const reward = task.rewardTokens * multiplier;
      await UserModel.updateOne({ _id: user._id }, { $inc: { walletBalance: reward } });
      await TransactionModel.create({ user: user._id as any, type: "reward", amountTokens: reward, status: "completed" });
      await NotificationModel.create({ user: user._id as any, title: "Task Approved", body: `You earned ${reward} tokens` });

      // streak and badges
      const today = dayjs();
      const lastDay = dayjs(user.updatedAt);
      let inc = 1;
      if (lastDay.isSame(today.subtract(1, "day"), "day")) inc = 1; // continue
      else if (!lastDay.isSame(today, "day")) user.dailyStreak = 0;
      user.dailyStreak = (user.dailyStreak || 0) + inc;
      const badges: string[] = user.badges || [];
      if (user.dailyStreak === 1 && !badges.includes("First Task")) badges.push("First Task");
      if (user.dailyStreak === 7 && !badges.includes("7-Day Streak")) badges.push("7-Day Streak");
      if (reward >= 100 && !badges.includes("Big Earner")) badges.push("Big Earner");
      user.badges = badges;
      await user.save();
    }

    emitUserNotification(String(sub.user), { title: "Task Approved", body: "Your submission was approved" });

    res.json(sub);
  } catch (err) { next(err); }
});

router.post("/tasks/submissions/:id/reject", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().min(3) });
    const { reason } = schema.parse(req.body);

    const sub = await TaskSubmissionModel.findById(req.params.id);
    if (!sub) return res.status(404).json({ message: "Not found" });
    sub.status = "rejected";
    sub.rejectionReason = reason;
    sub.reviewedBy = req.authUser!.userId as any;
    sub.reviewedAt = new Date();
    await sub.save();

    await NotificationModel.create({ user: sub.user as any, title: "Task Rejected", body: reason });
    emitUserNotification(String(sub.user), { title: "Task Rejected", body: reason });

    res.json(sub);
  } catch (err) { next(err); }
});

// Withdrawals
router.get("/withdrawals", ...adminGuard, async (_req, res, next) => {
  try {
    const items = await WithdrawalModel.find({}).populate("user").sort({ createdAt: 1 });
    res.json(items);
  } catch (err) { next(err); }
});

router.post("/withdrawals/:id/approve", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ txId: z.string().optional() });
    const { txId } = schema.parse(req.body);
    const w = await WithdrawalModel.findById(req.params.id);
    if (!w) return res.status(404).json({ message: "Not found" });

    w.status = "paid";
    if (txId) w.txId = txId;
    w.reviewedBy = req.authUser!.userId as any;
    w.reviewedAt = new Date();
    await w.save();

    await UserModel.updateOne({ _id: w.user }, { $inc: { walletBalance: -w.amountTokens } });
    await TransactionModel.create({ user: w.user as any, type: "withdrawal", amountTokens: -w.amountTokens, status: "completed" });

    await NotificationModel.create({ user: w.user as any, title: "Withdrawal Paid", body: `Your withdrawal of ${w.amountTokens} tokens was processed.` });
    emitUserNotification(String(w.user), { title: "Withdrawal Paid", body: "Your withdrawal was processed" });

    res.json(w);
  } catch (err) { next(err); }
});

router.post("/withdrawals/:id/reject", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().min(3) });
    const { reason } = schema.parse(req.body);
    const w = await WithdrawalModel.findByIdAndUpdate(req.params.id, { status: "rejected" }, { new: true });
    if (w) {
      await NotificationModel.create({ user: w.user as any, title: "Withdrawal Rejected", body: reason });
      emitUserNotification(String(w.user), { title: "Withdrawal Rejected", body: reason });
    }
    res.json(w);
  } catch (err) { next(err); }
});

// Analytics
router.get("/analytics/summary", ...adminGuard, async (_req, res, next) => {
  try {
    const [users, tasks, submissions, rewards, withdrawals] = await Promise.all([
      UserModel.countDocuments(),
      TaskModel.countDocuments(),
      TaskSubmissionModel.countDocuments(),
      TransactionModel.aggregate([{ $match: { type: "reward" } }, { $group: { _id: null, total: { $sum: "$amountTokens" } } }]),
      WithdrawalModel.countDocuments({ status: { $in: ["pending"] } })
    ]);
    res.json({ users, tasks, submissions, totalRewards: rewards[0]?.total || 0, pendingWithdrawals: withdrawals });
  } catch (err) { next(err); }
});

// Notification broadcast
router.post("/broadcast", ...adminGuard, async (req, res, next) => {
  try {
    const schema = z.object({ title: z.string(), body: z.string() });
    const { title, body } = schema.parse(req.body);
    const users = await UserModel.find({}, { _id: 1 });
    const inserts = users.map((u) => ({ user: u._id as any, title, body }));
    await NotificationModel.insertMany(inserts);
    users.forEach((u) => emitUserNotification(String(u._id), { title, body }));
    res.json({ ok: true, count: users.length });
  } catch (err) { next(err); }
});

export default router;