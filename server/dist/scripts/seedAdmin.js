"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("../db/mongoose");
const User_1 = require("../models/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
async function run() {
    await (0, mongoose_1.connectToDatabase)();
    const email = process.env.ADMIN_EMAIL || "admin@example.com";
    const password = process.env.ADMIN_PASSWORD || "Admin@1234";
    const exists = await User_1.UserModel.findOne({ email });
    if (exists) {
        console.log("Admin already exists:", email);
        process.exit(0);
    }
    const passwordHash = await bcryptjs_1.default.hash(password, 10);
    const user = await User_1.UserModel.create({ email, passwordHash, role: "superadmin", isEmailVerified: true });
    console.log("Created admin:", user.email);
    process.exit(0);
}
run().catch((e) => { console.error(e); process.exit(1); });
//# sourceMappingURL=seedAdmin.js.map