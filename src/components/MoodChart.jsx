import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { MOOD_LEVELS, moodLabelForScore } from "./InsightsUtils.js";

const HEIGHT = 240;
const MARGIN = { top: 16, right: 20, bottom: 36, left: 88 };
const DAY_MS = 24 * 60 * 60 * 1000;
const LINE_COLOR = "#2563eb";
// Fewer days than this isn't enough to call something a pattern.
const MIN_DAYS_FOR_PATTERN = 3;

function formatDate(date, options = { weekday: "short", month: "short", day: "numeric" }) {
  return date.toLocaleDateString([], options);
}

function describeDay(point) {
  const label = moodLabelForScore(point.score);
  if (point.feelings.length === 1) return label;
  return `${label} (average of ${point.feelings.length} check-ins: ${point.feelings.join(", ")})`;
}

function buildSummary(points) {
  if (points.length === 0) return "";

  const average = points.reduce((sum, point) => sum + point.score, 0) / points.length;
  const best = points.reduce((a, b) => (b.score > a.score ? b : a));
  const lowest = points.reduce((a, b) => (b.score < a.score ? b : a));
  const dayWord = points.length === 1 ? "day" : "days";

  let summary = `Across ${points.length} ${dayWord} with a check-in, your mood averaged ${moodLabelForScore(average)}.`;

  if (best.score !== lowest.score) {
    summary += ` Your best day was ${formatDate(best.date)} (${moodLabelForScore(best.score)}),`;
    summary += ` and your toughest day was ${formatDate(lowest.date)} (${moodLabelForScore(lowest.score)}).`;
  }

  return summary;
}

// Compares the first and second half of the range to describe the direction.
function describeTrend(points) {
  if (points.length < MIN_DAYS_FOR_PATTERN) return "";

  const middle = Math.floor(points.length / 2);
  const average = (list) => list.reduce((sum, point) => sum + point.score, 0) / list.length;
  const change = average(points.slice(-middle)) - average(points.slice(0, middle));

  if (change >= 0.5) return "Overall, your mood has been improving.";
  if (change <= -0.5) return "Overall, your mood has been getting lower.";
  return "Overall, your mood has been fairly steady.";
}

function useWidth(ref, enabled) {
  const [width, setWidth] = useState(600);

  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(280, Math.floor(entry.contentRect.width)));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, enabled]);

  return width;
}

export default function MoodChart({ points, rangeStart, rangeEnd }) {
  const containerRef = useRef(null);
  const width = useWidth(containerRef, points.length > 0);
  const [activeIndex, setActiveIndex] = useState(null);
  const id = useId();
  const summaryId = `${id}-summary`;
  const helpId = `${id}-help`;
  const textVersionId = `${id}-text`;

  if (points.length === 0) {
    return (
      <p>
        No moods were recorded in this time range, so there is nothing to chart yet.
      </p>
    );
  }

  const summary = buildSummary(points);
  const trend = describeTrend(points);
  const narrow = width < 420;
  const margin = { ...MARGIN, left: narrow ? 76 : MARGIN.left };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = HEIGHT - margin.top - margin.bottom;

  const start = rangeStart.getTime();
  const span = Math.max(DAY_MS, rangeEnd.getTime() - start);
  const inset = 10; // keep end markers off the axes
  const x = (date) =>
    margin.left + inset + ((date.getTime() - start) / span) * (plotWidth - inset * 2);
  const y = (score) =>
    margin.top + plotHeight - ((score - 1) / (MOOD_LEVELS.length - 1)) * plotHeight;

  // Date ticks: as many as fit without crowding (~72px per label).
  const totalDays = Math.round(span / DAY_MS);
  const maxTicks = Math.max(2, Math.floor(plotWidth / 72));
  const stepDays = Math.max(1, Math.ceil((totalDays + 1) / maxTicks));
  const ticks = [];
  for (let offset = 0; offset <= totalDays; offset += stepDays) {
    ticks.push(new Date(rangeStart.getFullYear(), rangeStart.getMonth(), rangeStart.getDate() + offset));
  }

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${x(point.date)},${y(point.score)}`)
    .join(" ");

  const active = activeIndex === null ? null : points[activeIndex];

  function handlePointerMove(event) {
    const bounds = event.currentTarget.ownerSVGElement.getBoundingClientRect();
    const pointerX = event.clientX - bounds.left;
    let nearest = 0;
    points.forEach((point, index) => {
      if (Math.abs(x(point.date) - pointerX) < Math.abs(x(points[nearest].date) - pointerX)) {
        nearest = index;
      }
    });
    setActiveIndex(nearest);
  }

  function handleKeyDown(event) {
    const last = points.length - 1;
    const current = activeIndex ?? -1;
    let next = null;

    if (event.key === "ArrowRight") next = Math.min(last, current + 1);
    else if (event.key === "ArrowLeft") next = Math.max(0, current === -1 ? last : current - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Escape") {
      setActiveIndex(null);
      return;
    }

    if (next !== null) {
      event.preventDefault();
      setActiveIndex(next);
    }
  }

  // Keep the tooltip inside the chart horizontally.
  const tooltipLeft = active
    ? Math.min(Math.max(x(active.date), 90), width - 90)
    : 0;

  return (
    <div className="mood-chart">
      <p id={summaryId} className="mood-chart-summary">
        {summary}
        {trend ? ` ${trend}` : ""}
      </p>

      {points.length < MIN_DAYS_FOR_PATTERN && (
        <div className="mood-chart-notice" role="note">
          <p>
            You have checked in on {points.length}{" "}
            {points.length === 1 ? "day" : "days"} in this time range. Check in on
            at least {MIN_DAYS_FOR_PATTERN} different days to start seeing
            patterns in your mood.
          </p>
          <Link
            to="/check-in"
            className="btn btn-secondary"
          >
            Do a check-in
          </Link>
        </div>
      )}

      <div
        ref={containerRef}
        className="mood-chart-plot"
        tabIndex={0}
        role="group"
        aria-label="Mood over time chart"
        aria-describedby={`${summaryId} ${helpId}`}
        onKeyDown={handleKeyDown}
        onBlur={() => setActiveIndex(null)}
      >
        <span id={helpId} className="visually-hidden">
          Use the left and right arrow keys to move between days. A text
          version of this chart follows.
        </span>

        <svg width={width} height={HEIGHT} aria-hidden="true" focusable="false">
          {/* Mood level gridlines and labels */}
          {MOOD_LEVELS.map((level, index) => {
            const levelY = y(index + 1);
            return (
              <g key={level}>
                <line
                  x1={margin.left}
                  x2={width - margin.right}
                  y1={levelY}
                  y2={levelY}
                  className="mood-chart-grid"
                />
                <text
                  x={margin.left - 10}
                  y={levelY}
                  dy="0.35em"
                  textAnchor="end"
                  className="mood-chart-axis-label"
                >
                  {level}
                </text>
              </g>
            );
          })}

          {/* Date labels */}
          {ticks.map((tick) => (
            <text
              key={tick.getTime()}
              x={x(tick)}
              y={HEIGHT - 10}
              textAnchor="middle"
              className="mood-chart-axis-label"
            >
              {formatDate(tick, { month: "short", day: "numeric" })}
            </text>
          ))}

          {active && (
            <line
              x1={x(active.date)}
              x2={x(active.date)}
              y1={margin.top}
              y2={margin.top + plotHeight}
              className="mood-chart-crosshair"
            />
          )}

          {points.length > 1 && (
            <path d={path} fill="none" stroke={LINE_COLOR} strokeWidth="2" strokeLinejoin="round" />
          )}

          {points.map((point, index) => (
            <circle
              key={point.dateKey}
              cx={x(point.date)}
              cy={y(point.score)}
              r={index === activeIndex ? 7 : 5}
              fill={LINE_COLOR}
              stroke="#ffffff"
              strokeWidth="2"
            />
          ))}

          {/* Invisible hit area: hover anywhere to snap to the nearest day */}
          <rect
            x={margin.left}
            y={margin.top - 8}
            width={plotWidth}
            height={plotHeight + 16}
            fill="transparent"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            onPointerLeave={() => setActiveIndex(null)}
          />
        </svg>

        {active && (
          <div
            className={
              y(active.score) < HEIGHT / 2
                ? "mood-chart-tooltip below"
                : "mood-chart-tooltip"
            }
            style={{
              left: tooltipLeft,
              top: y(active.score) < HEIGHT / 2 ? y(active.score) + 14 : y(active.score) - 14,
            }}
          >
            <strong>{formatDate(active.date)}</strong>
            <span>{describeDay(active)}</span>
          </div>
        )}

        <p className="visually-hidden" aria-live="polite">
          {active ? `${formatDate(active.date)}: ${describeDay(active)}` : ""}
        </p>
      </div>

      {/* Text version of the chart, always available to screen readers */}
      <section className="visually-hidden" aria-labelledby={textVersionId}>
        <h3 id={textVersionId}>Mood over time, text version</h3>
        <ol>
          {points.map((point) => (
            <li key={point.dateKey}>
              {formatDate(point.date, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
              : {describeDay(point)}
            </li>
          ))}
        </ol>
      </section>

      <details className="mood-chart-table">
        <summary>View as table</summary>
        <div className="mood-chart-table-scroll">
          <table>
            <caption className="visually-hidden">Mood for each day with a check-in</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Mood</th>
                <th scope="col">Check-ins</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.dateKey}>
                  <th scope="row">{formatDate(point.date)}</th>
                  <td>{moodLabelForScore(point.score)}</td>
                  <td>{point.feelings.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
