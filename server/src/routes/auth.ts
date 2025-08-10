import { Router } from "express";
import { StatusCodes } from "http-status-codes";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { UserModel } from "../models/User";
import { ApiError } from "../middlewares/error";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { RefreshTokenModel } from "../models/RefreshToken";
import { v4 as uuidv4 } from "uuid";
import { sendEmail } from "../utils/email";
import { OtpModel } from "../models/Otp";
import { generateNumericOtp, hashOtp, verifyOtp } from "../utils/otp";
import speakeasy from "speakeasy";
import QRCode from "qrcode";
import { env } from "../config/env";

const router = Router();

router.post("/signup", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), password: z.string().min(8), fullName: z.string().optional() });
    const { email, password, fullName } = schema.parse(req.body);
    const existing = await UserModel.findOne({ email });
    if (existing) throw new ApiError(StatusCodes.CONFLICT, "Email already registered");
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await UserModel.create({ email, passwordHash, fullName });
    res.status(StatusCodes.CREATED).json({ id: user._id });
  } catch (err) { next(err); }
});

router.post("/signin", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), password: z.string().min(6) });
    const { email, password } = schema.parse(req.body);
    const user = await UserModel.findOne({ email });
    if (!user || !user.passwordHash) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");

    const tokenId = uuidv4();
    const access = signAccessToken({ userId: String(user._id), role: user.role, twoFactorVerified: !user.twoFactorEnabled });
    const refresh = signRefreshToken({ userId: String(user._id), role: user.role, tokenId, twoFactorVerified: !user.twoFactorEnabled });

    const hash = await bcrypt.hash(refresh, 10);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await RefreshTokenModel.create({ user: user._id, tokenId, tokenHash: hash, expiresAt });

    res.json({ accessToken: access, refreshToken: refresh, requires2FA: user.twoFactorEnabled });
  } catch (err) { next(err); }
});

router.post("/request-otp", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), purpose: z.enum(["signin", "signup", "password_reset"]) });
    const { email, purpose } = schema.parse(req.body);

    const otp = generateNumericOtp();
    const otpHash = await hashOtp(otp);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 10);
    await OtpModel.create({ email, purpose, otpHash, expiresAt });

    await sendEmail(email, `Your OTP Code`, `<p>Your OTP is <b>${otp}</b>. It expires in 10 minutes.</p>`);
    res.json({ message: "OTP sent" });
  } catch (err) { next(err); }
});

router.post("/verify-otp", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), otp: z.string().min(4), purpose: z.enum(["signin", "signup", "password_reset"]) });
    const { email, otp, purpose } = schema.parse(req.body);

    const record = await OtpModel.findOne({ email, purpose }).sort({ createdAt: -1 });
    if (!record || record.expiresAt < new Date()) throw new ApiError(StatusCodes.BAD_REQUEST, "OTP expired");
    const ok = await verifyOtp(otp, record.otpHash);
    if (!ok) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid OTP");

    let user = await UserModel.findOne({ email });
    if (!user && purpose !== "password_reset") {
      user = await UserModel.create({ email, isEmailVerified: true });
    }

    if (!user) throw new ApiError(StatusCodes.NOT_FOUND, "User not found");

    const tokenId = uuidv4();
    const access = signAccessToken({ userId: String(user._id), role: user.role, twoFactorVerified: true });
    const refresh = signRefreshToken({ userId: String(user._id), role: user.role, tokenId, twoFactorVerified: true });
    const hash = await bcrypt.hash(refresh, 10);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await RefreshTokenModel.create({ user: user._id, tokenId, tokenHash: hash, expiresAt });

    res.json({ accessToken: access, refreshToken: refresh });
  } catch (err) { next(err); }
});

router.post("/enable-2fa", async (req, res, next) => {
  try {
    const schema = z.object({ userId: z.string() });
    const { userId } = schema.parse(req.body);

    const secret = speakeasy.generateSecret({ length: 20, name: `${env.TWOFA_ISSUER}` });
    const otpauthUrl = secret.otpauth_url || '';
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl);

    await UserModel.findByIdAndUpdate(userId, { twoFactorSecret: secret.base32, twoFactorEnabled: true });

    res.json({ qrDataUrl });
  } catch (err) { next(err); }
});

router.post("/verify-2fa", async (req, res, next) => {
  try {
    const schema = z.object({ token: z.string(), userId: z.string() });
    const { token, userId } = schema.parse(req.body);

    const user = await UserModel.findById(userId);
    if (!user || !user.twoFactorSecret) throw new ApiError(StatusCodes.BAD_REQUEST, "2FA not enabled");

    const verified = speakeasy.totp.verify({ secret: user.twoFactorSecret, encoding: "base32", token });
    if (!verified) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid 2FA code");

    const access = signAccessToken({ userId: String(user._id), role: user.role, twoFactorVerified: true });
    res.json({ accessToken: access });
  } catch (err) { next(err); }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const schema = z.object({ refreshToken: z.string() });
    const { refreshToken } = schema.parse(req.body);

    const decoded = verifyRefreshToken<{ userId: string; role: string; tokenId: string; twoFactorVerified?: boolean }>(refreshToken);
    const record = await RefreshTokenModel.findOne({ tokenId: decoded.tokenId, user: decoded.userId });
    if (!record || record.isRevoked || record.expiresAt < new Date()) throw new ApiError(StatusCodes.UNAUTHORIZED, "Refresh token invalid");

    const valid = await bcrypt.compare(refreshToken, record.tokenHash);
    if (!valid) throw new ApiError(StatusCodes.UNAUTHORIZED, "Refresh token invalid");

    // rotate
    record.isRevoked = true;
    await record.save();

    const newTokenId = uuidv4();
    const access = signAccessToken({ userId: decoded.userId, role: decoded.role as any, twoFactorVerified: decoded.twoFactorVerified });
    const newRefresh = signRefreshToken({ userId: decoded.userId, role: decoded.role as any, tokenId: newTokenId, twoFactorVerified: decoded.twoFactorVerified });
    const hash = await bcrypt.hash(newRefresh, 10);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await RefreshTokenModel.create({ user: decoded.userId, tokenId: newTokenId, tokenHash: hash, expiresAt });

    res.json({ accessToken: access, refreshToken: newRefresh });
  } catch (err) { next(err); }
});

router.post("/forgot-password", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email() });
    const { email } = schema.parse(req.body);
    const user = await UserModel.findOne({ email });
    if (!user) return res.json({ message: "If account exists, email sent" });

    const otp = generateNumericOtp();
    const otpHash = await hashOtp(otp);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 10);
    await OtpModel.create({ email, purpose: "password_reset", otpHash, expiresAt });
    await sendEmail(email, "Password Reset OTP", `<p>Your OTP is <b>${otp}</b></p>`);
    res.json({ message: "OTP sent" });
  } catch (err) { next(err); }
});

router.post("/reset-password", async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), otp: z.string(), newPassword: z.string().min(8) });
    const { email, otp, newPassword } = schema.parse(req.body);

    const record = await OtpModel.findOne({ email, purpose: "password_reset" }).sort({ createdAt: -1 });
    if (!record || record.expiresAt < new Date()) throw new ApiError(StatusCodes.BAD_REQUEST, "OTP expired");
    const ok = await verifyOtp(otp, record.otpHash);
    if (!ok) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid OTP");

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await UserModel.updateOne({ email }, { $set: { passwordHash } });
    res.json({ message: "Password reset successful" });
  } catch (err) { next(err); }
});

router.post("/logout", async (req, res, next) => {
  try {
    const schema = z.object({ refreshToken: z.string().optional() });
    const { refreshToken } = schema.parse(req.body);
    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken<{ tokenId: string }>(refreshToken);
        await RefreshTokenModel.updateOne({ tokenId: decoded.tokenId }, { $set: { isRevoked: true } });
      } catch { /* ignore */ }
    }
    res.status(StatusCodes.OK).json({ message: "Logged out" });
  } catch (err) { next(err); }
});

export default router;