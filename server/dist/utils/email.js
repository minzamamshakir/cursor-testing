"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
const transporter = nodemailer_1.default.createTransport({
    host: env_1.env.SMTP_HOST,
    port: env_1.env.SMTP_PORT_NUMBER || 587,
    secure: false,
    auth: env_1.env.SMTP_USER && env_1.env.SMTP_PASS ? { user: env_1.env.SMTP_USER, pass: env_1.env.SMTP_PASS } : undefined
});
async function sendEmail(to, subject, html) {
    if (!env_1.env.SMTP_HOST) {
        console.log(`[DEV EMAIL] To: ${to} | Subject: ${subject}`);
        return;
    }
    await transporter.sendMail({ from: env_1.env.SMTP_FROM || env_1.env.SMTP_USER, to, subject, html });
}
//# sourceMappingURL=email.js.map