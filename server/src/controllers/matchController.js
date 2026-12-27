import Prediction from "../models/Prediction.js";
import Match from "../models/Match.js";
import Ball from "../models/Ball.js";
import { broadcastBall } from "../websocket/socketServer.js";

// GET ALL MATCHES
export const getMatches = async (req, res) => {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });
    res.json({ matches });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET BALL HISTORY
export const getBalls = async (req, res) => {
  try {
    const since = Math.max(0, Number(req.query.since) || 0);

    const balls = await Ball.find({
      matchId: req.params.id,
      seq: { $gt: since }
    }).sort({ seq: 1 });

    res.json({ balls });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


export const simulateBall = async (req, res) => {
  try {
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

    const outcomes = [0, 0, 1, 1, 2, 3, 4, 6];
    const runs = outcomes[
      Math.floor(Math.random() * outcomes.length)
    ];

    const wicket = Math.random() < 0.08;

    const seq = match.totalBalls + 1;
    const over = Math.floor(match.totalBalls / 6) + 1;
    const ballNumber = (match.totalBalls % 6) + 1;

    const ball = await Ball.create({
      matchId: match._id,
      seq,
      innings: 1,
      over,
      ball: ballNumber,
      runs,
      wicket,
      commentary: wicket
        ? "OUT! The batter has been dismissed!"
        : runs === 4
        ? "FOUR! Beautiful boundary!"
        : runs === 6
        ? "SIX! That's a massive hit!"
        : `${runs} run${runs === 1 ? "" : "s"} scored.`
    });

    match.totalBalls += 1;
    match.runs += runs;

    if (wicket) {
      match.wickets += 1;
    }

    match.overs =
      Math.floor(match.totalBalls / 6) +
      (match.totalBalls % 6) / 10;

    await match.save();


    // Settle predictions after the sixth ball of an over
    if (ballNumber === 6) {
      const overBalls = await Ball.find({
        matchId: match._id,
        innings: 1,
        over
      });

      const overRuns = overBalls.reduce(
        (total, item) => total + item.runs,
        0
      );

      const actualBucket =
        overRuns <= 5 ? "0-5" :
        overRuns <= 10 ? "6-10" :
        "11+";

      const bucketOrder = ["0-5", "6-10", "11+"];

      const predictions = await Prediction.find({
        matchId: match._id,
        innings: 1,
        over,
        settled: false
      });

      for (const prediction of predictions) {
        const predictedIndex = bucketOrder.indexOf(
          prediction.bucket
        );

        const actualIndex = bucketOrder.indexOf(
          actualBucket
        );

        prediction.points =
          predictedIndex === actualIndex
            ? 10
            : Math.abs(predictedIndex - actualIndex) === 1
            ? 3
            : 0;

        prediction.settled = true;
        await prediction.save();
      }

      console.log(
        `Over ${over} completed. Runs: ${overRuns}. Predictions settled.`
      );
    }


    // Broadcast only after MongoDB successfully saves the ball
    broadcastBall(match._id.toString(), ball.toObject());

    return res.status(201).json({
      message: "Ball simulated successfully",
      ball,
      score: {
        runs: match.runs,
        wickets: match.wickets,
        overs: match.overs,
        totalBalls: match.totalBalls
      }
    });

  } catch (error) {
    return res.status(500).json({
      message: "Ball simulation failed",
      error: error.message
    });
  }
};
