"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const User_1 = require("../models/User");
const router = (0, express_1.Router)();
router.get("/top", auth_1.requireAuth, async (_req, res, next) => {
    try {
        const users = await User_1.UserModel.find({}, { fullName: 1, walletBalance: 1, badges: 1 }).sort({ walletBalance: -1 }).limit(50);
        res.json(users);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=leaderboard.js.map