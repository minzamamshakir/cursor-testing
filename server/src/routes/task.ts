import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { TaskModel } from "../models/Task";
import { TaskSubmissionModel } from "../models/TaskSubmission";
import { upload } from "../middlewares/upload";
import { z } from "zod";
import { UserModel } from "../models/User";
import { NotificationModel } from "../models/Notification";
import { emitUserNotification } from "../utils/socket";
import { env } from "../config/env";
import dayjs from "dayjs";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const tasks = await TaskModel.find({ status: "active" }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) { next(err); }
});

router.post("/:taskId/submit", requireAuth, upload.array("proofs", 5), async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const schema = z.object({ proofText: z.string().optional() });
    const { proofText } = schema.parse(req.body);

    const user = await UserModel.findById(req.authUser!.userId).populate("package");
    const pkg: any = user?.package;
    const dailyLimit = pkg?.dailyTaskLimit || 5;

    const start = dayjs().startOf("day").toDate();
    const end = dayjs().endOf("day").toDate();
    const todayCount = await TaskSubmissionModel.countDocuments({ user: req.authUser!.userId, createdAt: { $gte: start, $lte: end } });
    if (todayCount >= dailyLimit) {
      return res.status(400).json({ message: "Daily task limit reached" });
    }

    const files = (req.files as Express.Multer.File[]) || [];
    const paths = files.map((f) => `/uploads/${f.filename}`);

    const submission = await TaskSubmissionModel.create({ user: req.authUser!.userId, task: taskId, proofText, proofFiles: paths });

    res.json(submission);
  } catch (err) { next(err); }
});

router.get("/submissions/me", requireAuth, async (req, res, next) => {
  try {
    const items = await TaskSubmissionModel.find({ user: req.authUser!.userId }).populate("task").sort({ createdAt: -1 });
    res.json(items);
  } catch (err) { next(err); }
});

export default router;