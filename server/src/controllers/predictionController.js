import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";
import Match from "../models/Match.js";


// SUBMIT PREDICTION
export const submitPrediction = async (req, res) => {
  try {
    const { innings = 1, over, bucket } = req.body;

    const match = await Match.findById(req.params.id);

    if (!match) {
      return res.status(404).json({
        message: "Match not found"
      });
    }

    if (match.status !== "live") {
      return res.status(400).json({
        message: "Match is not live"
      });
    }

    if (
      !Number.isInteger(over) ||
      over < 1 ||
      !Number.isInteger(innings) ||
      innings < 1
    ) {
      return res.status(400).json({
        message: "Valid innings and over are required"
      });
    }

    const validBuckets = ["0-5", "6-10", "11+"];

    if (!validBuckets.includes(bucket)) {
      return res.status(400).json({
        message: "Invalid prediction bucket"
      });
    }

    // Current over: 0 balls = over 1, 6 balls = over 2
    const currentOver = Math.floor(match.totalBalls / 6) + 1;

    if (over < currentOver) {
      return res.status(400).json({
        message: "This over has already started"
      });
    }

    if (over === currentOver && match.totalBalls % 6 !== 0) {
      return res.status(400).json({
        message: "Predictions lock when an over starts"
      });
    }

    const prediction = await Prediction.create({
      matchId: match._id,
      userId: req.user.id,
      innings,
      over,
      bucket
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already predicted for this over"
      });
    }

    return res.status(500).json({
      message: "Prediction submission failed",
      error: error.message
    });
  }
};

// GET MY PREDICTIONS
export const getMyPredictions = async (req, res) => {
  try {
    const predictions = await Prediction.find({
      matchId: req.params.id,
      userId: req.user.id
    }).sort({ innings: 1, over: 1 });

    res.json({ predictions });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


export const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          matchId: new mongoose.Types.ObjectId(req.params.id),
          settled: true
        }
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          predictions: { $sum: 1 }
        }
      },
      {
        $sort: {
          totalPoints: -1
        }
      },
      {
        $limit: 50
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: "$user"
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          totalPoints: 1,
          predictions: 1
        }
      }
    ]);

    res.json({ leaderboard });

  } catch (error) {
    res.status(500).json({
      message: "Unable to load leaderboard",
      error: error.message
    });
  }
};
