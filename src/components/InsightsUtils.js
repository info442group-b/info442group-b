export const RANGES = [
  { id: 7, label: "Last 7 days" },
  { id: 30, label: "Last 30 days" },
  { id: 90, label: "Last 90 days" },
];

export const DEFAULT_RANGE = 7;

export function convertToDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (value.seconds) return new Date(value.seconds * 1000);
  const converted = new Date(value);
  return Number.isNaN(converted.getTime()) ? null : converted;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getRangeStart(days, now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
}

export function filterByRange(checkIns, days, now = new Date()) {
  const start = getRangeStart(days, now);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); // exclusive

  return checkIns.filter(
    (checkIn) => checkIn.date && checkIn.date >= start && checkIn.date < end
  );
}

function toInfluenceList(value) {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  return list.map((item) => String(item).trim()).filter(Boolean);
}

function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

export function normalizeCheckIn(id, data) {
  return {
    id,
    date: convertToDate(data.createdAt || data.timestamp),
    feeling: capitalize(data.feeling || data.mood || ""), // "great" -> "Great"
    influences: toInfluenceList(data.influences ?? data.factors),
  };
}

function sortOldestFirst(checkIns) {
  return [...checkIns].sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function dailyFeelings(checkIns) {
  const days = new Map();

  sortOldestFirst(checkIns).forEach((checkIn) => {
    const key = dateKey(checkIn.date);
    if (!days.has(key)) {
      days.set(key, { dateKey: key, date: startOfDay(checkIn.date), feelings: [] });
    }
    days.get(key).feelings.push(checkIn.feeling || "Recorded");
  });

  return Array.from(days.values());
}

export function influenceCounts(checkIns) {
  const counts = new Map();

  checkIns.forEach((checkIn) => {
    const seenInThisCheckIn = new Set();

    checkIn.influences.forEach((influence) => {
      const key = influence.toLowerCase();
      if (seenInThisCheckIn.has(key)) return;
      seenInThisCheckIn.add(key);

      if (!counts.has(key)) counts.set(key, { label: influence, count: 0 });
      counts.get(key).count += 1;
    });
  });

  return Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label)
  );
}

// Mood levels from lowest to highest; the index + 1 is the chart score.
export const MOOD_LEVELS = ["Struggling", "Low", "Okay", "Good", "Great"];

export function moodScore(feeling) {
  const index = MOOD_LEVELS.findIndex(
    (level) => level.toLowerCase() === String(feeling || "").toLowerCase()
  );
  return index === -1 ? null : index + 1;
}

// Closest mood label for an (averaged) score, e.g. 3.6 -> "Good".
export function moodLabelForScore(score) {
  const index = Math.min(
    MOOD_LEVELS.length - 1,
    Math.max(0, Math.round(score) - 1)
  );
  return MOOD_LEVELS[index];
}

// One point per day with a check-in: the average mood score for that day.
export function moodTrend(daily) {
  return daily
    .map((day) => {
      const scores = day.feelings.map(moodScore).filter((score) => score !== null);
      if (scores.length === 0) return null;
      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      return { ...day, score: average };
    })
    .filter(Boolean);
}

export function buildInsights(checkIns, days, now = new Date()) {
  const inRange = sortOldestFirst(filterByRange(checkIns, days, now));
  const daily = dailyFeelings(inRange);

  return {
    total: inRange.length,
    daysWithCheckIns: daily.length,
    daily,
    trend: moodTrend(daily),
    rangeStart: getRangeStart(days, now),
    rangeEnd: startOfDay(now),
    influences: influenceCounts(inRange),
  };
}
