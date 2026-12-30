import { clock, pixels, DAY, stamp, taskKey } from "./clock.js";
import { events } from "./planner.js";
import { LocalNotifications as notices } from "@capacitor/local-notifications";
import { Capacitor } from "@capacitor/core";

export function quietTime(at, end, quiet) {
  if (!quiet.enabled || quiet.from === quiet.to) return at;
  const d = new Date(at);
  const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  const m = d.getHours() * 60 + d.getMinutes(),
    a = minutes(quiet.from),
    b = minutes(quiet.to);
  if (!(a < b ? m >= a && m < b : m >= a || m < b)) return at;
  if (m >= b) d.setDate(d.getDate() + 1);
  d.setHours(Math.floor(b / 60), b % 60, 0, 0);
  return +d < end ? +d : null;
}
export function alertPlan(d, feed, now = Date.now()) {
  const c = clock(d, now),
    list = [];
  const add = (key, title, end, slot = 0) => {
    const setting = d.reminders[key];
    if (!setting?.enabled || !end || end <= now) return;
    const at = quietTime(end - setting.lead * 60000, end, d.quiet);
    if (!at) return;
    const label = key === "daily" || key === "weekly";
    list.push({
      key,
      title,
      at,
      end,
      slot,
      body: (label ? "Reset" : "Deadline") + " · " + stamp(end),
    });
  };
  const periods = new Map();
  if (!c.local)
    for (let n = 0; n < 21; n++) {
      const t = c.next + n * DAY;
      const keys = ["daily", "weekly"].filter((k) => {
        const weekly = k === "weekly";
        if (
          !d.reminders[k]?.enabled ||
          (weekly && (t - c.monday) % (7 * DAY) !== 0)
        )
          return false;
        const tasks = d.tasks.filter(
          (task) => !!task.weekly === weekly && !task.hidden,
        );
        if (
          t === (weekly ? c.monday : c.next) &&
          tasks.length &&
          tasks.every((task) => d.checks[taskKey(task, c)])
        )
          return false;
        return true;
      });
      if (keys.length) periods.set(t, keys);
    }
  for (const [end, keys] of periods) {
    const k = keys.reduce((a, b) =>
      d.reminders[a].lead >= d.reminders[b].lead ? a : b,
    );
    add(
      k,
      keys.length === 2
        ? "Daily and weekly reset"
        : k === "weekly"
          ? "Weekly reset"
          : "Daily reset",
      end,
      (end / DAY) | 0,
    );
  }
  add(
    "pixels",
    "Character Pixels · Estimated full",
    pixels(d.pixels, now)?.full,
  );
  for (const r of events(feed, d, now))
    if (
      !r.uncertain &&
      !r.done &&
      !r.entry?.skip &&
      !r.missed &&
      r.dateTier !== "estimate"
    )
      add(r.key, r.personal ? "Personal event" : r.name, r.claim);
  const used = new Set();
  return list
    .sort((a, b) => a.at - b.at)
    .map((v) => {
      let id = 1;
      for (const ch of v.key + "/" + v.slot)
        id = (Math.imul(31, id) + ch.charCodeAt(0)) & 0x7fffffff;
      while (!id || used.has(id)) id = (id + 1) & 0x7fffffff;
      used.add(id);
      return { ...v, id };
    });
}
export async function permission(ask = false) {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    let { display } = await notices.checkPermissions();
    if (ask && display.startsWith("prompt"))
      ({ display } = await notices.requestPermissions());
    return display === "granted";
  } catch {
    return false;
  }
}
let sync = Promise.resolve();
export function reconcile(d, feed) {
  if (!Capacitor.isNativePlatform()) return Promise.resolve(false);
  sync = sync
    .catch(() => {})
    .then(async () => {
      const wanted = alertPlan(d, feed)
        .filter((v) => v.at > Date.now())
        .slice(0, 48);
      const pending = (await notices.getPending()).notifications;
      const allowed = await permission();
      const stale = pending.filter(
        (p) =>
          !allowed ||
          !wanted.some(
            (w) => w.id === p.id && w.at === p.extra?.at && w.title === p.title,
          ),
      );
      if (stale.length)
        await notices.cancel({
          notifications: stale.map(({ id }) => ({ id })),
        });
      const fresh = wanted.filter(
        (w) => !pending.some((p) => p.id === w.id && !stale.includes(p)),
      );
      if (allowed && fresh.length)
        await notices.schedule({
          notifications: fresh.map(({ id, title, body, key, at }) => ({
            id,
            title,
            body,
            schedule: { at: new Date(at) },
            extra: { key, at },
          })),
        });
      return allowed;
    });
  return sync;
}
export function onAlert(open) {
  if (Capacitor.isNativePlatform())
    notices.addListener("localNotificationActionPerformed", (a) =>
      open(a.notification.extra?.key),
    );
}
