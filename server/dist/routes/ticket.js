"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middlewares/auth");
const zod_1 = require("zod");
const Ticket_1 = require("../models/Ticket");
const router = (0, express_1.Router)();
router.get("/", auth_1.requireAuth, async (req, res, next) => {
    try {
        const items = await Ticket_1.TicketModel.find({ user: req.authUser.userId }).sort({ createdAt: -1 });
        res.json(items);
    }
    catch (err) {
        next(err);
    }
});
router.post("/", auth_1.requireAuth, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ subject: zod_1.z.string().min(3), message: zod_1.z.string().min(1) });
        const { subject, message } = schema.parse(req.body);
        const ticket = await Ticket_1.TicketModel.create({ user: req.authUser.userId, subject, messages: [{ sender: req.authUser.userId, message }] });
        res.json(ticket);
    }
    catch (err) {
        next(err);
    }
});
router.post("/:id/message", auth_1.requireAuth, async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ message: zod_1.z.string().min(1) });
        const { message } = schema.parse(req.body);
        const ticket = await Ticket_1.TicketModel.findOneAndUpdate({ _id: req.params.id, user: req.authUser.userId }, { $push: { messages: { sender: req.authUser.userId, message, createdAt: new Date() } } }, { new: true });
        res.json(ticket);
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=ticket.js.map