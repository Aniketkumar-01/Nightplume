import assert from "node:assert/strict";
import test from "node:test";
import { clock, wallTime, taskKey, pixels, rules, DAY } from "./clock.js";
import { upgrade, createStore } from "./storage.js";
import { makeBackup, readBackup, validData } from "./backup.js";
import { aggregate, consume, requirements, startingCap } from "./materials.js";
import {
  potential,
  reward,
  claim,
  undo,
  forecast,
  events,
  giftCodes,
} from "./planner.js";
import { safeUpdate } from "./rewards.js";
import { publicLines, compare } from "./builds.js";
import { exampleBuilds } from "./sample.js";
import { alertPlan, quietTime } from "./alerts.js";
import feed from "./data/feed.json" with { type: "json" };
const now = Date.parse("2026-12-30T10:00Z"),
  end = now + 8 * DAY;
const user = () => ({
  ...upgrade(),
  confirmed: true,
  onboarded: true,
  wallet: { id: "balance", a: 1520, d: 3, keys: 2, standard: 50, time: now },
  target: { count: 20, name: "Limited", end },
});
const patch = {
  version: "1.6",
  start: "2026-12-23T03:00Z",
  end: "2027-02-02T22:00Z",
};
const source = {
  id: "test",
  name: "Example",
  kind: "event",
  tier: "official",
  start: patch.start,
  end: patch.end,
  a: 800,
  d: 2,
};
const row = (d, attrs = {}) => reward(patch, { ...source, ...attrs }, d, now);
const sum = (d, attrs = {}) => forecast([row(d, attrs)], d, end, now);
test("Daily and weekly resets ± one second in every supported zone", () => {
  for (const region in rules.offsets) {
    const d = { ...user(), region };
    const m = wallTime("2027-01-04T05:00", true, d);
    for (const n of [0, 1, 2, 3, 4, 5, 6]) {
      const t = m + n * DAY,
        before = clock(d, t - 1000),
        at = clock(d, t),
        after = clock(d, t + 1000);
      assert.equal(before.next, t);
      assert.notEqual(before.day, at.day);
      assert.equal(at.day, after.day);
      assert.equal(before.week === at.week, n !== 0);
      assert.equal(at.week, after.week);
      assert.equal(at.monday, m + 7 * DAY);
    }
  }
  assert.equal(wallTime("2027-01-01T00:00", true, upgrade()), null);
});
test("server travel, device date rollback and weekly task isolation", () => {
  const d = user(),
    task = d.tasks[0],
    key = (t) => taskKey(task, clock(d, t));
  d.checks[key(now)] = true;
  assert.equal(d.checks[key(now + 2 * DAY)], undefined);
  d.region = "America";
  assert.equal(d.checks[key(now)], undefined);
  d.region = "Asia";
  assert(d.checks[key(now)]);
  task.weekly = true;
  assert.equal(key(now + DAY), key(now));
});
test("Pixels use full ticks only. Above cap, future and unknown rules stay manual", () => {
  const px = (value, t = now, rule) => pixels({ value, time: now }, t, rule);
  assert.equal(px(238, now + 359999).value, 238);
  assert.equal(px(238, now + 360000).value, 239);
  assert.equal(px(239, now + DAY).value, 240);
  for (const item of [px(255), px(50, now - 1), px(50, now, {})])
    assert.equal(item.full, undefined);
});
test("migration survives interruption with original intact, and rapid saves stay ordered", async () => {
  const old = JSON.stringify({
    region: "Asia",
    uid: "002",
    tasks: [{ name: "Legacy" }],
    plans: [{ name: "Blackbird", atk: 0 }],
  });
  const map = new Map([["nightplume-v1", old]]);
  let fail = true;
  const store = createStore({
    get: async ({ key }) => ({ value: map.get(key) }),
    remove: async ({ key }) => map.delete(key),
    set: async ({ key, value }) => {
      if (key === "nightplume-v2" && fail) {
        fail = false;
        throw Error("Interrupted");
      }
      if (value.includes("Slow")) await new Promise((r) => setTimeout(r, 10));
      map.set(key, value);
    },
  });
  await assert.rejects(store.load());
  assert(!map.has("nightplume-v2"));
  const { data } = await store.load();
  assert.deepEqual(data, (await store.load()).data);
  assert.equal(data.plans[0].characterId, "blackbird");
  assert.equal(data.tasks.length, 1);
  assert.equal(data.confirmed, false);
  await Promise.all(
    ["Slow", "Latest"].map((nickname) => store.commit({ ...data, nickname })),
  );
  assert.equal((await store.load()).data.nickname, "Latest");
  assert.equal(map.get("nightplume-v1"), old);
  assert(!map.has("nightplume-v2-candidate"));
});
test("backup v2 accepts completed goals, rejects dangling references and duplicate IDs", () => {
  const d = user();
  d.goals = [{ id: "skill", track: "skill", from: 1, to: 4, pinned: true }];
  const file = JSON.parse(makeBackup(d).text);
  assert.deepEqual(readBackup(JSON.stringify(file)).data, d);
  for (const mutate of [
    (z) => z.tasks.push(z.tasks[0]),
    (z) => (z.goals[0].to = 1),
    (z) =>
      (z.reminders["mine/gone"] = { lead: 5, basis: "device", enabled: true }),
    (z) => (z.checks["Local/10/gone"] = true),
    (z) => (z.upgrades.skill = 11),
  ]) {
    const z = structuredClone(file);
    mutate(z.data);
    assert.throws(() => readBackup(JSON.stringify(z)));
  }
});
test("wallet, total, shortfall and remaining carry use limited currency once", () => {
  const d = user(),
    { balance, total, extra, short } = sum(d);
  assert.deepEqual(
    [
      balance.pulls,
      balance.remainder,
      total.pulls,
      total.remainder,
      extra,
      short,
    ],
    [12, 80, 19, 80, 7, 80],
  );
  d.wallet.a = 159;
  d.wallet.d = 0;
  assert.equal(sum(d, { a: 1, d: 0 }).total.pulls, 1);
  assert.equal(forecast([row(d), row(d)], d, end, now).gain.a, 800);
});
test("partial, skip rest, undo, preserved disputed award", () => {
  const d = user(),
    opts = { a: 600, d: 0 },
    key = row(d).key;
  claim(d, key, { a: 240, d: 0 }, false, "one");
  assert.equal(sum(d, opts).gain.a, 360);
  claim(d, key, { a: 240, d: 0, skip: true }, false, "two");
  assert.equal(sum(d, opts).gain.a, 0);
  undo(d);
  assert.equal(sum(d, opts).gain.a, 360);
  assert.equal(sum(d, { a: 200, d: 0 }).gain.a, 0);
  assert.equal(d.collected[key].a, 240);
});
test("idempotent wallet changes, no rewrite after later snapshot", () => {
  const d = user(),
    key = row(d).key,
    before = sum(d);
  claim(d, key, { a: 160, d: 0 }, true, "once");
  assert.equal(sum(d).total.pulls, before.total.pulls);
  assert.equal(sum(d).balance.pulls, 13);
  claim(d, key, { a: 210, d: 0 }, true, "second");
  claim(d, key, { a: 160, d: 0 }, true, "once");
  assert.equal(d.wallet.a, 1730);
  undo(d);
  assert.equal(d.wallet.a, 1680);
  claim(d, key, { a: 240, d: 0 }, true, "third");
  d.wallet.id = "new";
  d.wallet.a = 666;
  assert(undo(d));
  assert.equal(d.wallet.a, 666);
  assert.equal(d.collected[key].a, 160);
  assert(validData(d));
});
test("undated, paid, late, missed, estimated and unavailable earnings", () => {
  const d = user();
  for (const attrs of [
    { start: "2027-01-20T00:00Z" },
    { paid: true },
    { end: null },
    { tier: "estimate" },
    { end: "2026-12-29T03:00Z" },
  ]) {
    const v = sum(d, attrs);
    assert.equal(v.gain.a, 0);
    if (!attrs.paid) assert.equal(v.rows.length, 1);
  }
  const late = { end: "2026-12-29T03:00Z", claimEnd: "2027-01-03T03:00Z" };
  assert.equal(row(d, late).status, "Claim only");
  assert.equal(sum(d, late).gain.a, 800);
  assert.equal(
    sum(d, {
      milestones: [
        { at: patch.start, a: 150, d: 1 },
        { at: patch.end, a: 650, d: 1 },
      ],
    }).gain.a,
    150,
  );
});
test("daily buckets and login qualifications use remaining server days", () => {
  const d = user(),
    deadline = clock(d, now).next;
  const gain = (opts) => potential(row(d, opts), d, deadline, now);
  assert.equal(gain({ repeat: { days: 42, a: 60, d: 0 } }).a, 60);
  assert.equal(gain({ loginDays: 2 }).d, 0);
  claim(
    d,
    row(d).key,
    { a: 0, d: 0, days: 1, loginOn: clock(d, now).day },
    false,
    "once",
  );
  assert.equal(gain({ loginDays: 2 }).d, 0);
  assert.equal(
    potential(row(d, { loginDays: 2 }), d, deadline + DAY, now).d,
    2,
  );
});
test("feed rejects invalid revisions and preserves local content", () => {
  const t = Date.parse(feed.checked) + 10000;
  assert(safeUpdate(feed, feed, t));
  for (const mutate of [
    (p) => p.rows.splice(0, 7),
    (p) => p.rows.push(p.rows[0]),
    (p) => (p.region = "China"),
    (p) => (p.start = "2026-02-30T05:00Z"),
    (p) => (p.rows[0].a = -1),
    (p) => (p.rows[1].claimEnd = p.rows[1].start),
    (p) =>
      (p.rows[1].milestones = [1, 2].map(() => ({
        id: "dup",
        a: 0,
        d: 5,
        at: p.start,
      }))),
  ]) {
    const next = structuredClone(feed);
    mutate(next.patches[0]);
    assert(!safeUpdate(next, feed, t));
  }
  assert(giftCodes(feed, now).length);
  assert(!giftCodes(feed, Date.parse("2027-02-02T00:00Z")).length);
});
test("scheduled reminders are stable, combined and suppressed when complete or quiet", () => {
  const d = user(),
    reminder = { lead: 15, basis: "server", enabled: true };
  d.reminders = {
    daily: reminder,
    weekly: reminder,
    "1.6/circle-gifts": reminder,
  };
  const first = alertPlan(d, feed, now);
  assert.deepEqual(first, alertPlan(d, feed, now));
  assert.equal(first.filter((v) => v.end === clock(d, now).monday).length, 1);
  assert(first.some((v) => v.key === "1.6/circle-gifts"));
  for (const task of d.tasks) d.checks[taskKey(task, clock(d, now))] = true;
  assert(
    !alertPlan(d, feed, now).some(
      (v) => v.key === "daily" && v.end === clock(d, now).next,
    ),
  );
  d.collected = { "1.6/circle-gifts": { a: 0, d: 10 } };
  assert(!alertPlan(d, feed, now).some((v) => v.key === "1.6/circle-gifts"));
  const t = +new Date(2027, 0, 6, 23, 30),
    quiet = { from: "22:00", to: "08:00", enabled: true };
  assert.equal(quietTime(t, t + 3600000, quiet), null);
  assert.equal(quietTime(t, t + DAY, quiet), +new Date(2027, 0, 7, 8));
});
test("material stock is shared, a failed upgrade consumes nothing", () => {
  assert.equal(aggregate([{ 1: 7 }, { 1: 5 }], { 1: 8 })[0].missing, 4);
  const d = user();
  d.levels.Blackbird = 70;
  assert.equal(startingCap(d, "character"), 70);
  const g = { id: "a", track: "character", from: 70, to: 80, pinned: true };
  d.goals = [g];
  assert.throws(() => consume(d, g));
  assert.deepEqual(d.stock, {});
  for (const { id, need } of requirements(d.goals, {})) d.stock[id] = need;
  consume(d, g);
  assert.equal(d.upgrades.character, 80);
  assert.equal(d.goals.length, 0);
  assert(Object.values(d.stock).every((n) => n === 0));
});
test("selected build share fields only, with an explicit unofficial label", () => {
  const [a, b] = exampleBuilds;
  assert.deepEqual(
    compare(a, b)
      .slice(0, 3)
      .map((r) => r.delta),
    [-70, 10.7, -14],
  );
  const lines = publicLines(
    { ...a, uid: "PRIVATE", notes: "PRIVATE", nickname: "PRIVATE" },
    b,
    ["rate"],
  ).join(" ");
  assert(!/PRIVATE|ATK|CRIT DMG/.test(lines));
  assert.match(lines, /10\.7 pp/);
  assert.match(lines, /Unofficial/);
});
