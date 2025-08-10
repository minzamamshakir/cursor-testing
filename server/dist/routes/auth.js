"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const http_status_codes_1 = require("http-status-codes");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const User_1 = require("../models/User");
const error_1 = require("../middlewares/error");
const jwt_1 = require("../utils/jwt");
const RefreshToken_1 = require("../models/RefreshToken");
const uuid_1 = require("uuid");
const email_1 = require("../utils/email");
const Otp_1 = require("../models/Otp");
const otp_1 = require("../utils/otp");
const speakeasy_1 = __importDefault(require("speakeasy"));
const qrcode_1 = __importDefault(require("qrcode"));
const env_1 = require("../config/env");
const router = (0, express_1.Router)();
router.post("/signup", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string().min(8), fullName: zod_1.z.string().optional() });
        const { email, password, fullName } = schema.parse(req.body);
        const existing = await User_1.UserModel.findOne({ email });
        if (existing)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.CONFLICT, "Email already registered");
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const user = await User_1.UserModel.create({ email, passwordHash, fullName });
        res.status(http_status_codes_1.StatusCodes.CREATED).json({ id: user._id });
    }
    catch (err) {
        next(err);
    }
});
router.post("/signin", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email(), password: zod_1.z.string().min(6) });
        const { email, password } = schema.parse(req.body);
        const user = await User_1.UserModel.findOne({ email });
        if (!user || !user.passwordHash)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Invalid credentials");
        const ok = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!ok)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Invalid credentials");
        const tokenId = (0, uuid_1.v4)();
        const access = (0, jwt_1.signAccessToken)({ userId: String(user._id), role: user.role, twoFactorVerified: !user.twoFactorEnabled });
        const refresh = (0, jwt_1.signRefreshToken)({ userId: String(user._id), role: user.role, tokenId, twoFactorVerified: !user.twoFactorEnabled });
        const hash = await bcryptjs_1.default.hash(refresh, 10);
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
        await RefreshToken_1.RefreshTokenModel.create({ user: user._id, tokenId, tokenHash: hash, expiresAt });
        res.json({ accessToken: access, refreshToken: refresh, requires2FA: user.twoFactorEnabled });
    }
    catch (err) {
        next(err);
    }
});
router.post("/request-otp", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email(), purpose: zod_1.z.enum(["signin", "signup", "password_reset"]) });
        const { email, purpose } = schema.parse(req.body);
        const otp = (0, otp_1.generateNumericOtp)();
        const otpHash = await (0, otp_1.hashOtp)(otp);
        const expiresAt = new Date(Date.now() + 1000 * 60 * 10);
        await Otp_1.OtpModel.create({ email, purpose, otpHash, expiresAt });
        await (0, email_1.sendEmail)(email, `Your OTP Code`, `<p>Your OTP is <b>${otp}</b>. It expires in 10 minutes.</p>`);
        res.json({ message: "OTP sent" });
    }
    catch (err) {
        next(err);
    }
});
router.post("/verify-otp", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email(), otp: zod_1.z.string().min(4), purpose: zod_1.z.enum(["signin", "signup", "password_reset"]) });
        const { email, otp, purpose } = schema.parse(req.body);
        const record = await Otp_1.OtpModel.findOne({ email, purpose }).sort({ createdAt: -1 });
        if (!record || record.expiresAt < new Date())
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "OTP expired");
        const ok = await (0, otp_1.verifyOtp)(otp, record.otpHash);
        if (!ok)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "Invalid OTP");
        let user = await User_1.UserModel.findOne({ email });
        if (!user && purpose !== "password_reset") {
            user = await User_1.UserModel.create({ email, isEmailVerified: true });
        }
        if (!user)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.NOT_FOUND, "User not found");
        const tokenId = (0, uuid_1.v4)();
        const access = (0, jwt_1.signAccessToken)({ userId: String(user._id), role: user.role, twoFactorVerified: true });
        const refresh = (0, jwt_1.signRefreshToken)({ userId: String(user._id), role: user.role, tokenId, twoFactorVerified: true });
        const hash = await bcryptjs_1.default.hash(refresh, 10);
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
        await RefreshToken_1.RefreshTokenModel.create({ user: user._id, tokenId, tokenHash: hash, expiresAt });
        res.json({ accessToken: access, refreshToken: refresh });
    }
    catch (err) {
        next(err);
    }
});
router.post("/enable-2fa", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ userId: zod_1.z.string() });
        const { userId } = schema.parse(req.body);
        const secret = speakeasy_1.default.generateSecret({ length: 20, name: `${env_1.env.TWOFA_ISSUER}` });
        const otpauthUrl = secret.otpauth_url || '';
        const qrDataUrl = await qrcode_1.default.toDataURL(otpauthUrl);
        await User_1.UserModel.findByIdAndUpdate(userId, { twoFactorSecret: secret.base32, twoFactorEnabled: true });
        res.json({ qrDataUrl });
    }
    catch (err) {
        next(err);
    }
});
router.post("/verify-2fa", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ token: zod_1.z.string(), userId: zod_1.z.string() });
        const { token, userId } = schema.parse(req.body);
        const user = await User_1.UserModel.findById(userId);
        if (!user || !user.twoFactorSecret)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "2FA not enabled");
        const verified = speakeasy_1.default.totp.verify({ secret: user.twoFactorSecret, encoding: "base32", token });
        if (!verified)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "Invalid 2FA code");
        const access = (0, jwt_1.signAccessToken)({ userId: String(user._id), role: user.role, twoFactorVerified: true });
        res.json({ accessToken: access });
    }
    catch (err) {
        next(err);
    }
});
router.post("/refresh", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ refreshToken: zod_1.z.string() });
        const { refreshToken } = schema.parse(req.body);
        const decoded = (0, jwt_1.verifyRefreshToken)(refreshToken);
        const record = await RefreshToken_1.RefreshTokenModel.findOne({ tokenId: decoded.tokenId, user: decoded.userId });
        if (!record || record.isRevoked || record.expiresAt < new Date())
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Refresh token invalid");
        const valid = await bcryptjs_1.default.compare(refreshToken, record.tokenHash);
        if (!valid)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.UNAUTHORIZED, "Refresh token invalid");
        // rotate
        record.isRevoked = true;
        await record.save();
        const newTokenId = (0, uuid_1.v4)();
        const access = (0, jwt_1.signAccessToken)({ userId: decoded.userId, role: decoded.role, twoFactorVerified: decoded.twoFactorVerified });
        const newRefresh = (0, jwt_1.signRefreshToken)({ userId: decoded.userId, role: decoded.role, tokenId: newTokenId, twoFactorVerified: decoded.twoFactorVerified });
        const hash = await bcryptjs_1.default.hash(newRefresh, 10);
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
        await RefreshToken_1.RefreshTokenModel.create({ user: decoded.userId, tokenId: newTokenId, tokenHash: hash, expiresAt });
        res.json({ accessToken: access, refreshToken: newRefresh });
    }
    catch (err) {
        next(err);
    }
});
router.post("/forgot-password", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email() });
        const { email } = schema.parse(req.body);
        const user = await User_1.UserModel.findOne({ email });
        if (!user)
            return res.json({ message: "If account exists, email sent" });
        const otp = (0, otp_1.generateNumericOtp)();
        const otpHash = await (0, otp_1.hashOtp)(otp);
        const expiresAt = new Date(Date.now() + 1000 * 60 * 10);
        await Otp_1.OtpModel.create({ email, purpose: "password_reset", otpHash, expiresAt });
        await (0, email_1.sendEmail)(email, "Password Reset OTP", `<p>Your OTP is <b>${otp}</b></p>`);
        res.json({ message: "OTP sent" });
    }
    catch (err) {
        next(err);
    }
});
router.post("/reset-password", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ email: zod_1.z.string().email(), otp: zod_1.z.string(), newPassword: zod_1.z.string().min(8) });
        const { email, otp, newPassword } = schema.parse(req.body);
        const record = await Otp_1.OtpModel.findOne({ email, purpose: "password_reset" }).sort({ createdAt: -1 });
        if (!record || record.expiresAt < new Date())
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "OTP expired");
        const ok = await (0, otp_1.verifyOtp)(otp, record.otpHash);
        if (!ok)
            throw new error_1.ApiError(http_status_codes_1.StatusCodes.BAD_REQUEST, "Invalid OTP");
        const passwordHash = await bcryptjs_1.default.hash(newPassword, 10);
        await User_1.UserModel.updateOne({ email }, { $set: { passwordHash } });
        res.json({ message: "Password reset successful" });
    }
    catch (err) {
        next(err);
    }
});
router.post("/logout", async (req, res, next) => {
    try {
        const schema = zod_1.z.object({ refreshToken: zod_1.z.string().optional() });
        const { refreshToken } = schema.parse(req.body);
        if (refreshToken) {
            try {
                const decoded = (0, jwt_1.verifyRefreshToken)(refreshToken);
                await RefreshToken_1.RefreshTokenModel.updateOne({ tokenId: decoded.tokenId }, { $set: { isRevoked: true } });
            }
            catch { /* ignore */ }
        }
        res.status(http_status_codes_1.StatusCodes.OK).json({ message: "Logged out" });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map