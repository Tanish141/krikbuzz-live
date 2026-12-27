
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Match from "./models/Match.js";

dotenv.config();

const seedMatch = async () => {
  try {
    await connectDB();

    let match = await Match.findOne({
      title: "India vs Australia"
    });

    if (!match) {
      match = await Match.create({
        title: "India vs Australia",
        teamA: "India",
        teamB: "Australia",
        status: "live",
        runs: 0,
        wickets: 0,
        overs: 0,
        totalBalls: 0
      });
    }

    console.log("Demo match ready!");
    console.log("Match ID:", match._id);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedMatch();
