import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    teamA: { type: String, required: true },
    teamB: { type: String, required: true },
    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming"
    },
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
    totalBalls: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;