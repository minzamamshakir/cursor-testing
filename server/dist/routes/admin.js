"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const User_1 = require("../models/User");
const Package_1 = require("../models/Package");
const Task_1 = require("../models/Task");
const TaskSubmission_1 = require("../models/TaskSubmission");
const Withdrawal_1 = require("../models/Withdrawal");
const Transaction_1 = require("../models/Transaction");
const Notification_1 = require("../models/Notification");
const zod_1 = require("zod");
const socket_1 = require("../utils/socket");
const dayjs_1 = __importDefault(require("dayjs"));
const router = (0, express_1.Router)();
const adminGuard = [auth_1.requireAuth, (0, auth_1.requireRoles)(["admin", "superadmin"])];
// Users & KYC
router.get("/users", ...adminGuard, async (_req, res, next) => {
    try {
        const users = await User_1.UserModel.find().select("-passwordHash -twoFactorSecret").sort({ createdAt: -1 });
        res.json(users);
    }
    catch (err) {
        next(err);
    }
});
router.post("/kyc/:userId/verify", ...adminGuard, async (req, res, next) => {
    try {
        const user = await User_1.UserModel.findByIdAndUpdate(req.params.userId, { kycStatus: "verified", kycRejectionReason: undefined }, { new: true });
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
router.post("/kyc/:userId/reject", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ reason: zod_1.z.string().min(3) });
        const { reason } = schema.parse(req.body);
        const user = await User_1.UserModel.findByIdAndUpdate(req.params.userId, { kycStatus: "rejected", kycRejectionReason: reason }, { new: true });
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
// Packages
router.get("/packages", ...adminGuard, async (_req, res, next) => {
    try {
        const items = await Package_1.PackageModel.find().sort({ createdAt: -1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/packages", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ name: zod_1.z.string(), priceUsd: zod_1.z.number(), isPremium: zod_1.z.boolean().optional(), dailyTaskLimit: zod_1.z.number(), rewardMultiplier: zod_1.z.number(), description: zod_1.z.string().optional() });
        const data = schema.parse(req.body);
        const doc = await Package_1.PackageModel.create(data);
        res.json(doc);
    }
    catch (err) {
        next(err);
    }
});
router.put("/packages/:id", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ name: zod_1.z.string().optional(), priceUsd: zod_1.z.number().optional(), isPremium: zod_1.z.boolean().optional(), dailyTaskLimit: zod_1.z.number().optional(), rewardMultiplier: zod_1.z.number().optional(), description: zod_1.z.string().optional() });
        const data = schema.parse(req.body);
        const doc = await Package_1.PackageModel.findByIdAndUpdate(req.params.id, data, { new: true });
        res.json(doc);
    }
    catch (err) {
        next(err);
    }
});
// Tasks
router.post("/tasks", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ title: zod_1.z.string(), description: zod_1.z.string().optional(), type: zod_1.z.enum(["watch_video", "subscribe_channel", "like_post", "fill_form", "upload_proof"]), rewardTokens: zod_1.z.number(), proofRequired: zod_1.z.boolean().optional(), deadline: zod_1.z.string().datetime().optional(), maxUsers: zod_1.z.number().optional() });
        const data = schema.parse(req.body);
        const doc = await Task_1.TaskModel.create({ ...data, deadline: data.deadline ? new Date(data.deadline) : undefined, createdBy: req.authUser.userId });
        res.json(doc);
    }
    catch (err) {
        next(err);
    }
});
router.get("/tasks/submissions", ...adminGuard, async (_req, res, next) => {
    try {
        const items = await TaskSubmission_1.TaskSubmissionModel.find({ status: "pending" }).populate("user task").sort({ createdAt: 1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/tasks/submissions/:id/approve", ...adminGuard, async (req, res, next) => {
    try {
        const sub = await TaskSubmission_1.TaskSubmissionModel.findById(req.params.id);
        if (!sub)
            return res.status(404).json({ message: "Not found" });
        sub.status = "approved";
        sub.reviewedBy = req.authUser.userId;
        sub.reviewedAt = new Date();
        await sub.save();
        const [task, user] = await Promise.all([
            Task_1.TaskModel.findById(sub.task),
            User_1.UserModel.findById(sub.user).populate("package")
        ]);
        if (task && user) {
            const multiplier = user.package?.rewardMultiplier || 1;
            const reward = task.rewardTokens * multiplier;
            await User_1.UserModel.updateOne({ _id: user._id }, { $inc: { walletBalance: reward } });
            await Transaction_1.TransactionModel.create({ user: user._id, type: "reward", amountTokens: reward, status: "completed" });
            await Notification_1.NotificationModel.create({ user: user._id, title: "Task Approved", body: `You earned ${reward} tokens` });
            // streak and badges
            const today = (0, dayjs_1.default)();
            const lastDay = (0, dayjs_1.default)(user.updatedAt);
            let inc = 1;
            if (lastDay.isSame(today.subtract(1, "day"), "day"))
                inc = 1; // continue
            else if (!lastDay.isSame(today, "day"))
                user.dailyStreak = 0;
            user.dailyStreak = (user.dailyStreak || 0) + inc;
            const badges = user.badges || [];
            if (user.dailyStreak === 1 && !badges.includes("First Task"))
                badges.push("First Task");
            if (user.dailyStreak === 7 && !badges.includes("7-Day Streak"))
                badges.push("7-Day Streak");
            if (reward >= 100 && !badges.includes("Big Earner"))
                badges.push("Big Earner");
            user.badges = badges;
            await user.save();
        }
        (0, socket_1.emitUserNotification)(String(sub.user), { title: "Task Approved", body: "Your submission was approved" });
        res.json(sub);
    }
    catch (err) {
        next(err);
    }
});
router.post("/tasks/submissions/:id/reject", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ reason: zod_1.z.string().min(3) });
        const { reason } = schema.parse(req.body);
        const sub = await TaskSubmission_1.TaskSubmissionModel.findById(req.params.id);
        if (!sub)
            return res.status(404).json({ message: "Not found" });
        sub.status = "rejected";
        sub.rejectionReason = reason;
        sub.reviewedBy = req.authUser.userId;
        sub.reviewedAt = new Date();
        await sub.save();
        await Notification_1.NotificationModel.create({ user: sub.user, title: "Task Rejected", body: reason });
        (0, socket_1.emitUserNotification)(String(sub.user), { title: "Task Rejected", body: reason });
        res.json(sub);
    }
    catch (err) {
        next(err);
    }
});
// Withdrawals
router.get("/withdrawals", ...adminGuard, async (_req, res, next) => {
    try {
        const items = await Withdrawal_1.WithdrawalModel.find({}).populate("user").sort({ createdAt: 1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/withdrawals/:id/approve", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ txId: zod_1.z.string().optional() });
        const { txId } = schema.parse(req.body);
        const w = await Withdrawal_1.WithdrawalModel.findById(req.params.id);
        if (!w)
            return res.status(404).json({ message: "Not found" });
        w.status = "paid";
        if (txId)
            w.txId = txId;
        w.reviewedBy = req.authUser.userId;
        w.reviewedAt = new Date();
        await w.save();
        await User_1.UserModel.updateOne({ _id: w.user }, { $inc: { walletBalance: -w.amountTokens } });
        await Transaction_1.TransactionModel.create({ user: w.user, type: "withdrawal", amountTokens: -w.amountTokens, status: "completed" });
        await Notification_1.NotificationModel.create({ user: w.user, title: "Withdrawal Paid", body: `Your withdrawal of ${w.amountTokens} tokens was processed.` });
        (0, socket_1.emitUserNotification)(String(w.user), { title: "Withdrawal Paid", body: "Your withdrawal was processed" });
        res.json(w);
    }
    catch (err) {
        next(err);
    }
});
router.post("/withdrawals/:id/reject", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ reason: zod_1.z.string().min(3) });
        const { reason } = schema.parse(req.body);
        const w = await Withdrawal_1.WithdrawalModel.findByIdAndUpdate(req.params.id, { status: "rejected" }, { new: true });
        if (w) {
            await Notification_1.NotificationModel.create({ user: w.user, title: "Withdrawal Rejected", body: reason });
            (0, socket_1.emitUserNotification)(String(w.user), { title: "Withdrawal Rejected", body: reason });
        }
        res.json(w);
    }
    catch (err) {
        next(err);
    }
});
// Analytics
router.get("/analytics/summary", ...adminGuard, async (_req, res, next) => {
    try {
        const [users, tasks, submissions, rewards, withdrawals] = await Promise.all([
            User_1.UserModel.countDocuments(),
            Task_1.TaskModel.countDocuments(),
            TaskSubmission_1.TaskSubmissionModel.countDocuments(),
            Transaction_1.TransactionModel.aggregate([{ $match: { type: "reward" } }, { $group: { _id: null, total: { $sum: "$amountTokens" } } }]),
            Withdrawal_1.WithdrawalModel.countDocuments({ status: { $in: ["pending"] } })
        ]);
        res.json({ users, tasks, submissions, totalRewards: rewards[0]?.total || 0, pendingWithdrawals: withdrawals });
    }
    catch (err) {
        next(err);
    }
});
// Notification broadcast
router.post("/broadcast", ...adminGuard, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ title: zod_1.z.string(), body: zod_1.z.string() });
        const { title, body } = schema.parse(req.body);
        const users = await User_1.UserModel.find({}, { _id: 1 });
        const inserts = users.map((u) => ({ user: u._id, title, body }));
        await Notification_1.NotificationModel.insertMany(inserts);
        users.forEach((u) => (0, socket_1.emitUserNotification)(String(u._id), { title, body }));
        res.json({ ok: true, count: users.length });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=admin.js.map