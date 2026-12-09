import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

import { db } from "../firebase.js";
import {
  DEFAULT_RANGE,
  RANGES,
  buildInsights,
  normalizeCheckIn,
} from "../components/InsightsUtils.js";
import MoodChart from "../components/MoodChart.jsx";

export default function Insights({ user }) {
  const [checkIns, setCheckIns] = useState([]);
  const [rangeDays, setRangeDays] = useState(DEFAULT_RANGE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function loadCheckIns() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        const snapshot = await getDocs(
          collection(db, "users", user.uid, "checkIns")
        );

        setCheckIns(
          snapshot.docs.map((item) => normalizeCheckIn(item.id, item.data()))
        );
      } catch (loadError) {
        console.error(loadError);
        setError("We could not load your insights. Please refresh and try again.");
      } finally {
        setLoading(false);
      }
    }

    loadCheckIns();
  }, [user?.uid]);

  const insights = useMemo(
    () => buildInsights(checkIns, rangeDays),
    [checkIns, rangeDays]
  );

  const selectedLabel = RANGES.find((range) => range.id === rangeDays)?.label;

  if (loading) {
    return (
      <main className="dashboard">
        <p role="status">Loading your insights...</p>
      </main>
    );
  }

  if (error) {
  return (
    <main className="dashboard">
      <h1>Insights</h1>
      <p className="error-message" role="alert">
        {error}
      </p>
    </main>
  );
}

if (checkIns.length === 0) {
  return (
    <main className="dashboard">
      <h1>Insights</h1>

      <section className="dashboard-card">
        <h2>No insights yet.</h2>

        <p>
          Complete your first check-in to start seeing
          patterns in your mood and daily influences.
        </p>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/check-in")}
        >
          Start a check-in
        </button>
      </section>
    </main>
  );
}

  return (
    <main className="dashboard">
      <header className="page-header">
        <p className="eyebrow">Insights</p>
        <h1>Your patterns</h1>
        <p>See how your mood and the things that shape it change over time.</p>
      </header>

      <div className="segmented" role="group" aria-label="Time range">
        {RANGES.map((range) => (
          <button
            type="button"
            key={range.id}
            aria-pressed={rangeDays === range.id}
            onClick={() => setRangeDays(range.id)}
          >
            {range.label}
          </button>
        ))}
      </div>

      {insights.total === 0 ? (
        <section className="dashboard-card" role="status">
          <h2>No data for this time range.</h2>
          <p>
            No check-ins were recorded during {selectedLabel}.
            Try selecting a different time range.
          </p>
        </section>
      ) : (
        <div className="dashboard-grid insights-grid">
          <section className="dashboard-card mood-chart-card">
            <p className="card-label">{selectedLabel}</p>
            <h2>Mood over time</h2>
            <MoodChart
              points={insights.trend}
              rangeStart={insights.rangeStart}
              rangeEnd={insights.rangeEnd}
            />
          </section>

          <section className="dashboard-card">
            <p className="card-label">{selectedLabel}</p>
            <h2>Check-in totals</h2>
            <p className="insight-number">{insights.total}</p>
            <p>
              {insights.total === 1 ? "check-in" : "check-ins"} across{" "}
              {insights.daysWithCheckIns}{" "}
              {insights.daysWithCheckIns === 1 ? "day" : "days"}
            </p>
          </section>

          <section className="dashboard-card">
            <p className="card-label">{selectedLabel}</p>
            <h2>Daily feelings</h2>
            <ol className="insight-list">
              {insights.daily.map((day) => (
                <li key={day.dateKey}>
                  <strong>
                    {day.date.toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </strong>
                  <span>{day.feelings.join(", ")}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="dashboard-card">
            <p className="card-label">{selectedLabel}</p>
            <h2>Common influences</h2>
            {insights.influences.length > 0 ? (
              <ol className="insight-list">
                {insights.influences.map((influence) => (
                  <li key={influence.label.toLowerCase()}>
                    <strong>{influence.label}</strong>
                    <span>
                      {influence.count} {influence.count === 1 ? "time" : "times"}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p>No influences were recorded in this time range.</p>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
