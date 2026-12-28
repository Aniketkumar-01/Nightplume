export const PRICE = 160;
export const FEED_URL =
  "https://raw.githubusercontent.com/Aniketkumar-01/Nightplume/game-data/data/feed.json";
const dateOK = (d) =>
  typeof d === "string" &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\dZ?$/.test(d) &&
  Number.isFinite(Date.parse(d));
const sourceOK = (s) =>
  typeof s === "string" &&
  /^https:\/\/(nte\.perfectworld\.com|store\.steampowered\.com|www\.ntebuild\.com|gachafans\.com)\/[a-zA-Z0-9./_-]+$/.test(
    s,
  );
const countOK = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1000000;

export function validFeed(value) {
  if (
    value?.schema !== 1 ||
    !dateOK(value.checked) ||
    !value.checked.endsWith("Z") ||
    !Array.isArray(value.patches) ||
    !value.patches.length ||
    value.patches.length > 8
  )
    return false;
  return value.patches.every(
    (p) =>
      p &&
      typeof p.version === "string" &&
      /^\d+\.\d+$/.test(p.version) &&
      typeof p.title === "string" &&
      dateOK(p.start) &&
      dateOK(p.end) &&
      p.start.endsWith("Z") &&
      p.end.endsWith("Z") &&
      p.start < p.end &&
      sourceOK(p.source) &&
      Array.isArray(p.rows) &&
      p.rows.length > 0 &&
      p.rows.length <= 160 &&
      p.rows.every(
        (r) =>
          r &&
          typeof r.name === "string" &&
          r.name.length < 120 &&
          typeof r.id === "string" &&
          /^[a-z0-9-]+$/.test(r.id) &&
          ["event", "mail", "routine"].includes(r.kind) &&
          ["official", "reported", "estimate"].includes(r.tier) &&
          (r.note === undefined || typeof r.note === "string") &&
          sourceOK(r.source) &&
          (!r.rewardSource || sourceOK(r.rewardSource)) &&
          (r.a === undefined || countOK(r.a)) &&
          (r.d === undefined || countOK(r.d)) &&
          (!r.start ||
            (dateOK(r.start) && r.start.endsWith("Z") !== !!r.server)) &&
          (!r.end || (dateOK(r.end) && r.end.endsWith("Z") !== !!r.server)) &&
          (r.kind !== "event" || (r.start && r.end && r.start < r.end)),
      ) &&
      new Set(p.rows.map((r) => r.id)).size === p.rows.length,
  );
}

export function schedule(feed, now = Date.now()) {
  const ordered = [...feed.patches].sort(
    (a, b) => Date.parse(a.start) - Date.parse(b.start),
  );
  const past = ordered.filter((p) => Date.parse(p.start) <= now);
  const current = past.at(-1);
  return {
    current: current && Date.parse(current.end) > now ? current : null,
    latest: current,
    next: ordered.find((p) => Date.parse(p.start) > now),
  };
}

export function convert(a, d) {
  return { a, d, pulls: Math.floor(a / PRICE) + d, remainder: a % PRICE };
}

export function rowState(p, r, progress = {}, now = Date.now()) {
  const key = p.version + "/" + r.id;
  const saved = progress[key] || {};
  const a = r.a || 0,
    d = r.d || 0;
  const earnedA = Math.min(a, saved.a || 0),
    earnedD = Math.min(d, saved.d || 0);
  // Server-clock events have no universal timestamp. Display the notice's wall time.
  // Only expire a floating deadline once even UTC−12 has passed it.
  const boundary = (time, offset) =>
    r.server ? Date.parse(time + "Z") + offset * 3600000 : Date.parse(time);
  const future =
    now < Date.parse(p.start) || (r.start && now < boundary(r.start, -14));
  const ended =
    now >= Date.parse(p.end) || (r.end && now >= boundary(r.end, 12));
  const done = a || d ? earnedA === a && earnedD === d : !!saved.done;
  const status = saved.skip
    ? "Skipped"
    : done
      ? "Collected"
      : ended
        ? "Ended"
        : future
          ? "Upcoming"
          : earnedA || earnedD
            ? "In progress"
            : r.server
              ? "Server time"
              : "Open";
  return {
    ...r,
    key,
    a,
    d,
    earnedA,
    earnedD,
    done,
    skip: !!saved.skip,
    future: !!future,
    ended: !!ended,
    status,
  };
}

export function total(rows) {
  let a = 0,
    d = 0,
    earnedA = 0,
    earnedD = 0,
    leftA = 0,
    leftD = 0;
  for (const r of rows) {
    a += r.a;
    d += r.d;
    earnedA += r.earnedA;
    earnedD += r.earnedD;
    if (!r.ended && !r.skip) {
      leftA += r.a - r.earnedA;
      leftD += r.d - r.earnedD;
    }
  }
  return {
    ...convert(a, d),
    earned: convert(earnedA, earnedD),
    left: convert(leftA, leftD),
  };
}

export function projection(latest, custom) {
  const basis = latest?.rows || [];
  const sum = (filter) =>
    basis.filter(filter).reduce((n, r) => n + (r.a || 0), 0);
  const days = latest
    ? Math.round((Date.parse(latest.end) - Date.parse(latest.start)) / 86400000)
    : 0;
  const plan = custom || {
    days,
    events: sum((r) => r.kind === "event"),
    other: sum((r) => r.kind !== "event" && r.id !== "daily"),
    dice: basis.reduce((n, r) => n + (r.d || 0), 0),
  };
  return {
    ...convert(plan.days * 60 + plan.events + plan.other, plan.dice),
    plan,
  };
}
