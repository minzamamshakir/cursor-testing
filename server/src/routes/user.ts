import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";
import { UserModel } from "../models/User";
import { upload } from "../middlewares/upload";

const router = Router();

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.authUser!.userId).select("-passwordHash -twoFactorSecret");
    res.json(user);
  } catch (err) { next(err); }
});

router.put("/me", requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ fullName: z.string().optional(), phone: z.string().optional(), avatarUrl: z.string().optional() });
    const data = schema.parse(req.body);
    const user = await UserModel.findByIdAndUpdate(req.authUser!.userId, data, { new: true }).select("-passwordHash -twoFactorSecret");
    res.json(user);
  } catch (err) { next(err); }
});

router.post("/me/kyc", requireAuth, upload.array("docs", 3), async (req, res, next) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    const paths = files.map((f) => `/uploads/${f.filename}`);
    const user = await UserModel.findByIdAndUpdate(req.authUser!.userId, { $set: { kycStatus: "pending" }, $push: { kycDocs: { $each: paths } } }, { new: true }).select("-passwordHash -twoFactorSecret");
    res.json(user);
  } catch (err) { next(err); }
});

export default router;