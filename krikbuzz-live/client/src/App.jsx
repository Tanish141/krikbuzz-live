
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api"
).replace(/\/$/, "");

const API_BASE_URL = API_URL.replace(/\/api$/, "");
const WS_BASE_URL = API_BASE_URL.replace(/^http/, "ws");

console.log("API URL:", API_URL);
console.log("WebSocket URL:", WS_BASE_URL);
const MATCH_ID = "6b3120f9f99bc396ad7b53b0";

function App() {
  const [match, setMatch] = useState(null);
  const [recentBalls, setRecentBalls] = useState([]);
  const [connection, setConnection] = useState("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch match details and previous balls
  useEffect(() => {
    let active = true;

    const loadMatch = async () => {
      try {
        const [matchResponse, ballsResponse] = await Promise.all([
          fetch(`${API_URL}/matches`),
          fetch(`${API_URL}/matches/${MATCH_ID}/balls?since=0`)
        ]);

        if (!matchResponse.ok || !ballsResponse.ok) {
          throw new Error("Unable to load match information");
        }

        const matchData = await matchResponse.json();
        const ballsData = await ballsResponse.json();

        if (!active) return;

        const currentMatch = matchData.matches.find(
          (item) => item._id === MATCH_ID
        );

        if (!currentMatch) {
          throw new Error("Match not found");
        }

        setMatch(currentMatch);
        setRecentBalls((ballsData.balls || []).slice(-12).reverse());
        setError("");
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadMatch();

    return () => {
      active = false;
    };
  }, []);

  // Connect to WebSocket for live updates
  useEffect(() => {
    if (!match) return;

    const socket = new WebSocket(
      `${WS_BASE_URL}/ws?matchId=${MATCH_ID}&since=0`
    );

    socket.onopen = () => {
      setConnection("connected");
    };

    socket.onmessage = async (event) => {
      const data = JSON.parse(event.data);

      // Previously saved balls
      if (data.type === "replay") {
        setRecentBalls(
          (data.balls || []).slice(-12).reverse()
        );

        // Refresh score in case a ball was played during connection
        try {
          const response = await fetch(`${API_URL}/matches`);

          if (response.ok) {
            const result = await response.json();
            const latestMatch = result.matches.find(
              (item) => item._id === MATCH_ID
            );

            if (latestMatch) setMatch(latestMatch);
          }
        } catch (err) {
          console.error("Score refresh failed:", err);
        }
      }

      // Newly simulated ball
      if (data.type === "ball") {
        const newBall = data.ball;

        setRecentBalls((previous) =>
          [newBall, ...previous].slice(0, 12)
        );

        setMatch((previous) => {
          if (!previous) return previous;

          const totalBalls = previous.totalBalls + 1;

          return {
            ...previous,
            runs: previous.runs + newBall.runs,
            wickets: previous.wickets + (newBall.wicket ? 1 : 0),
            totalBalls,
            overs:
              Math.floor(totalBalls / 6) +
              (totalBalls % 6) / 10
          };
        });
      }
    };

    socket.onerror = () => {
      setConnection("disconnected");
    };

    socket.onclose = () => {
      setConnection("disconnected");
    };

    return () => {
      socket.close();
    };
  }, [match?._id]);

  const formatOvers = (totalBalls) => {
    return `${Math.floor(totalBalls / 6)}.${totalBalls % 6}`;
  };

  const getBallLabel = (ball) => {
    if (ball.wicket) return "W";
    if (ball.runs === 0) return "•";
    return ball.runs;
  };

  if (loading) {
    return (
      <div className="page-center">
        <div className="loader"></div>
        <p>Loading Krikbuzz Live...</p>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="page-center">
        <h2>Unable to load match</h2>
        <p>{error || "Match information is unavailable."}</p>
        <button onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <span className="brand-icon">K</span>
          <span>Krikbuzz <strong>Live</strong></span>
        </div>

        <div className="connection">
          <span className={`connection-dot ${connection}`}></span>
          {connection === "connected" ? "LIVE CONNECTED" : "RECONNECTING"}
        </div>
      </header>

      <main className="dashboard">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CRICKET DASHBOARD</p>
            <h1>Live Matches</h1>
          </div>

          <span className="live-badge">
            <span></span> LIVE
          </span>
        </div>

        <section className="score-card">
          <div className="match-header">
            <div>
              <span className="match-label">LIVE MATCH</span>
              <h2>{match.title}</h2>
            </div>
            <span className="match-format">LIVE SCORE</span>
          </div>

          <div className="teams">
            <div className="team">
              <div className="team-avatar">{match.teamA?.[0]}</div>
              <h3>{match.teamA}</h3>
              <p>Batting</p>
            </div>

            <div className="score-display">
              <div className="score">
                {match.runs}<span>/{match.wickets}</span>
              </div>
              <p>Current Score</p>
              <div className="overs">
                {formatOvers(match.totalBalls)} <span>Overs</span>
              </div>
            </div>

            <div className="team">
              <div className="team-avatar second">{match.teamB?.[0]}</div>
              <h3>{match.teamB}</h3>
              <p>Opponent</p>
            </div>
          </div>

          <div className="score-stats">
            <div>
              <span>Total Runs</span>
              <strong>{match.runs}</strong>
            </div>
            <div>
              <span>Wickets</span>
              <strong>{match.wickets}</strong>
            </div>
            <div>
              <span>Overs</span>
              <strong>{formatOvers(match.totalBalls)}</strong>
            </div>
            <div>
              <span>Total Balls</span>
              <strong>{match.totalBalls}</strong>
            </div>
          </div>
        </section>

        <div className="content-grid">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Recent Deliveries</h2>
                <p>Ball-by-ball updates</p>
              </div>
              <span className="live-text">● LIVE</span>
            </div>

            <div className="balls">
              {recentBalls.length > 0 ? (
                recentBalls.map((ball) => (
                  <div
                    key={ball._id || ball.seq}
                    className={`ball ${
                      ball.wicket
                        ? "wicket"
                        : ball.runs === 4 || ball.runs === 6
                        ? "boundary"
                        : ""
                    }`}
                    title={ball.commentary}
                  >
                    {getBallLabel(ball)}
                  </div>
                ))
              ) : (
                <p className="empty">No deliveries yet.</p>
              )}
            </div>
          </section>

          <section className="panel commentary-panel">
            <div className="panel-heading">
              <div>
                <h2>Match Commentary</h2>
                <p>Latest match events</p>
              </div>
            </div>

            <div className="commentary-list">
              {recentBalls.length > 0 ? (
                recentBalls.map((ball) => (
                  <div className="commentary-item" key={ball._id || ball.seq}>
                    <span className="over-number">
                      {ball.over}.{ball.ball}
                    </span>
                    <div>
                      <strong>
                        {ball.wicket
                          ? "WICKET"
                          : `${ball.runs} RUN${ball.runs === 1 ? "" : "S"}`}
                      </strong>
                      <p>{ball.commentary || "Delivery completed."}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty">Waiting for the first delivery...</p>
              )}
            </div>
          </section>
        </div>

        <footer>
          <p>Krikbuzz Live · Real-time cricket updates</p>
          <p>Powered by React, Node.js and WebSockets</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
