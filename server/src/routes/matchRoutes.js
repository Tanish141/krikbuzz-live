
import express from "express";

import {
  getMatches,
  getBalls,
  simulateBall
} from "../controllers/matchController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getMatches);
router.get("/:id/balls", getBalls);

// Admin-only ball simulation
router.post(
  "/:id/simulate",
  protect,
  adminOnly,
  simulateBall
);

export default router;
