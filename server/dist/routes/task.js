"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const Task_1 = require("../models/Task");
const TaskSubmission_1 = require("../models/TaskSubmission");
const upload_1 = require("../middlewares/upload");
const zod_1 = require("zod");
const User_1 = require("../models/User");
const dayjs_1 = __importDefault(require("dayjs"));
const router = (0, express_1.Router)();
router.get("/", auth_1.requireAuth, async (req, res, next) => {
    try {
        const tasks = await Task_1.TaskModel.find({ status: "active" }).sort({ createdAt: -1 });
        res.json(tasks);
    }
    catch (err) {
        next(err);
    }
});
router.post("/:taskId/submit", auth_1.requireAuth, upload_1.upload.array("proofs", 5), async (req, res, next) => {
    try {
        const { taskId } = req.params;
        const schema = zod_1.z.object({ proofText: zod_1.z.string().optional() });
        const { proofText } = schema.parse(req.body);
        const user = await User_1.UserModel.findById(req.authUser.userId).populate("package");
        const pkg = user?.package;
        const dailyLimit = pkg?.dailyTaskLimit || 5;
        const start = (0, dayjs_1.default)().startOf("day").toDate();
        const end = (0, dayjs_1.default)().endOf("day").toDate();
        const todayCount = await TaskSubmission_1.TaskSubmissionModel.countDocuments({ user: req.authUser.userId, createdAt: { $gte: start, $lte: end } });
        if (todayCount >= dailyLimit) {
            return res.status(400).json({ message: "Daily task limit reached" });
        }
        const files = req.files || [];
        const paths = files.map((f) => `/uploads/${f.filename}`);
        const submission = await TaskSubmission_1.TaskSubmissionModel.create({ user: req.authUser.userId, task: taskId, proofText, proofFiles: paths });
        res.json(submission);
    }
    catch (err) {
        next(err);
    }
});
router.get("/submissions/me", auth_1.requireAuth, async (req, res, next) => {
    try {
        const items = await TaskSubmission_1.TaskSubmissionModel.find({ user: req.authUser.userId }).populate("task").sort({ createdAt: -1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=task.js.map