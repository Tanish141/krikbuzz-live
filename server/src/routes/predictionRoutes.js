
import express from "express";

import {
  submitPrediction,
  getMyPredictions,
  getLeaderboard
} from "../controllers/predictionController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:id/leaderboard", getLeaderboard);

router.post("/:id/predictions", protect, submitPrediction);

router.get("/:id/predictions", protect, getMyPredictions);

export default router;
