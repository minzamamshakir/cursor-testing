"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const Notification_1 = require("../models/Notification");
const router = (0, express_1.Router)();
router.get("/", auth_1.requireAuth, async (req, res, next) => {
    try {
        const items = await Notification_1.NotificationModel.find({ user: req.authUser.userId }).sort({ createdAt: -1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/mark-read", auth_1.requireAuth, async (req, res, next) => {
    try {
        await Notification_1.NotificationModel.updateMany({ user: req.authUser.userId, read: false }, { $set: { read: true } });
        res.json({ ok: true });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=notification.js.map