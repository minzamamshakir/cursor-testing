"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const zod_1 = require("zod");
const User_1 = require("../models/User");
const upload_1 = require("../middlewares/upload");
const router = (0, express_1.Router)();
router.get("/me", auth_1.requireAuth, async (req, res, next) => {
    try {
        const user = await User_1.UserModel.findById(req.authUser.userId).select("-passwordHash -twoFactorSecret");
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
router.put("/me", auth_1.requireAuth, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ fullName: zod_1.z.string().optional(), phone: zod_1.z.string().optional(), avatarUrl: zod_1.z.string().optional() });
        const data = schema.parse(req.body);
        const user = await User_1.UserModel.findByIdAndUpdate(req.authUser.userId, data, { new: true }).select("-passwordHash -twoFactorSecret");
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
router.post("/me/kyc", auth_1.requireAuth, upload_1.upload.array("docs", 3), async (req, res, next) => {
    try {
        const files = req.files || [];
        const paths = files.map((f) => `/uploads/${f.filename}`);
        const user = await User_1.UserModel.findByIdAndUpdate(req.authUser.userId, { $set: { kycStatus: "pending" }, $push: { kycDocs: { $each: paths } } }, { new: true }).select("-passwordHash -twoFactorSecret");
        res.json(user);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=user.js.map