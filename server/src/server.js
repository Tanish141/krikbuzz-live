
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import setupWebSocket from "./websocket/socketServer.js";
import predictionRoutes from "./routes/predictionRoutes.js";

dotenv.config();

const app = express();
const server = createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches", predictionRoutes);

app.get("/api/matches-test", (req, res) => {
  res.status(200).json({
    message: "Match route is working"
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  setupWebSocket(server);

  server.listen(PORT, () => {
    console.log(`Krikbuzz running on port ${PORT}`);
  });
};

startServer();
