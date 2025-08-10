import { connectToDatabase } from "../db/mongoose";
import { UserModel } from "../models/User";
import bcrypt from "bcryptjs";

async function run() {
  await connectToDatabase();
  const email = process.env.ADMIN_EMAIL || "admin@example.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@1234";
  const exists = await UserModel.findOne({ email });
  if (exists) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await UserModel.create({ email, passwordHash, role: "superadmin", isEmailVerified: true });
  console.log("Created admin:", user.email);
  process.exit(0);
}

run().catch((e) => { console.error(e); process.exit(1); });