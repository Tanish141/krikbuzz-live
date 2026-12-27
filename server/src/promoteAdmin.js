
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const promoteAdmin = async () => {
  try {
    await connectDB();

    const email = process.argv[2];

    if (!email) {
      console.log("Usage: node src/promoteAdmin.js your@email.com");
      process.exitCode = 1;
      return;
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      console.log("User not found. Sign up first.");
      process.exitCode = 1;
      return;
    }

    user.role = "admin";
    await user.save();

    console.log("User promoted to admin successfully!");
    console.log("Email:", user.email);
    console.log("Role:", user.role);

  } catch (error) {
    console.error("Promotion failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

promoteAdmin();
