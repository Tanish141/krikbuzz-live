
import { WebSocketServer, WebSocket } from "ws";
import Ball from "../models/Ball.js";

let wss;

const setupWebSocket = (server) => {
  wss = new WebSocketServer({
    server,
    path: "/ws"
  });

  wss.on("connection", async (ws, request) => {
    try {
      const params = new URL(
        request.url,
        "http://localhost"
      ).searchParams;

      const matchId = params.get("matchId");
      const since = Math.max(
        0,
        Number(params.get("since")) || 0
      );

      if (!matchId) {
        ws.close(1008, "Match ID is required");
        return;
      }

      ws.matchId = matchId;

      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since }
      }).sort({ seq: 1 });

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: "replay",
          balls: missedBalls
        }));
      }

      console.log(`WebSocket connected: ${matchId}`);

    } catch (error) {
      console.error("WebSocket error:", error.message);
      ws.close(1011, "Server error");
    }
  });

  console.log("WebSocket server initialized");

  return wss;
};

// Broadcast a new ball to everyone watching the match
export const broadcastBall = (matchId, ball) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (
      client.readyState === WebSocket.OPEN &&
      client.matchId === matchId.toString()
    ) {
      client.send(JSON.stringify({
        type: "ball",
        ball
      }));
    }
  });
};

export default setupWebSocket;
