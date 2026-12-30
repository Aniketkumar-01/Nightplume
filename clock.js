// Sources and patch checks travel with the rules. Times are fixed server offsets,
// deliberately independent of the phone's time zone and daylight-saving changes.
export const rules = {
  patch: "1.6",
  checked: "2026-12-30",
  hour: 5,
  monday: 1,
  offsets: { Asia: 8, America: -5, Europe: 1 },
  source: "https://neverness.gg/nte-server-reset-time/",
  weekly: "https://gamewith.net/nte/74415",
  pixelSource: "https://gamewith.net/nte/74099",
  cap: 240,
  interval: 360000,
};
export const DAY = 86400000,
  HOUR = 3600000;
export function offset(d) {
  if (!d.confirmed) return null;
  return rules.offsets[d.region] ?? d.serverOffset ?? null;
}
export function clock(d, now = Date.now()) {
  const zone = offset(d),
    local = zone === null;
  const delta = local ? 0 : (zone - rules.hour) * HOUR;
  const date = new Date(now + delta);
  const [y, m, t] = local
    ? [date.getFullYear(), date.getMonth(), date.getDate()]
    : [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()];
  const day = Date.UTC(y, m, t),
    week = day - ((new Date(day).getUTCDay() + 7 - rules.monday) % 7) * DAY;
  const start = (n) =>
    local ? +new Date(y, m, t + (n - day) / DAY) : n - delta;
  const prefix = local ? "Local" : d.region;
  return {
    local,
    zone,
    day: prefix + "/" + day,
    week: prefix + "/" + week,
    start: start(day),
    next: start(day + DAY),
    monday: start(week + 7 * DAY),
    ordinal: day,
  };
}
export function wallTime(date, server, d) {
  if (!date) return null;
  if (!server) return Date.parse(date);
  const hours = offset(d);
  return hours == null ? null : Date.parse(date + "Z") - hours * HOUR;
}
export function pixels(entry, now = Date.now(), rule = rules) {
  if (!entry) return null;
  const { value, time } = entry;
  if (!rule.interval || !rule.cap || value > rule.cap || time > now)
    return { value, time };
  return {
    value: Math.min(rule.cap, value + Math.floor((now - time) / rule.interval)),
    time,
    full: time + (rule.cap - value) * rule.interval,
    estimated: true,
  };
}
export function taskKey(task, period) {
  return (task.weekly ? period.week : period.day) + "/" + task.id;
}
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) =>
    n.toString(36),
  ).join("-");
}
export function toInput(t) {
  return new Date(t - new Date(t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function stamp(t) {
  return new Date(t).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
export function timeLeft(t, now = Date.now()) {
  const n = Math.ceil((t - now) / 60000);
  if (n <= 0) return "Ended";
  return n >= 1440
    ? Math.floor(n / 1440) + "d " + Math.floor((n % 1440) / 60) + "h"
    : (n >= 60 ? Math.floor(n / 60) + "h " : "") + (n % 60) + "m";
}
