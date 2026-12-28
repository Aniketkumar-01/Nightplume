import assert from "node:assert/strict";
import test from "node:test";
import feed from "./data/feed.json" with { type: "json" };
import {
  convert,
  projection,
  rowState,
  schedule,
  total,
  validFeed,
} from "./rewards.js";
const now = Date.parse("2026-12-28T18:00Z");
const patch = schedule(feed, now).current;
const rows = (data = {}) =>
  patch.rows.map((r) => rowState(patch, r, data, now));
test("1.6 separates official, reported and projected free rewards", () => {
  const all = rows();
  assert.equal(all.filter((r) => r.kind === "event").length, 7);
  const t = total(all);
  assert.deepEqual(t.left, convert(9260, 25));
  assert.equal(t.pulls, 82);
  assert.equal(t.remainder, 140);
  assert.deepEqual(
    total(all.filter((r) => r.tier === "official")).left,
    convert(600, 10),
  );
  assert.equal(total(all.filter((r) => r.tier !== "estimate")).pulls, 20);
  assert.equal(projection(patch).pulls, 82);
  assert.equal(
    projection(patch, { days: 30, events: 2400, other: 4340, dice: 25 }).pulls,
    78,
  );
  assert.deepEqual(convert(159, 2), { a: 159, d: 2, pulls: 2, remainder: 159 });
});
test("partial rewards, skipped balances, revised caps and separate patch records", () => {
  const key = "1.6/anomaly-rumble";
  const data = { [key]: { a: 300 }, "1.6/circle-gifts": { d: 4, skip: true } };
  const t = total(rows(data));
  assert.deepEqual(t.earned, convert(300, 4));
  assert.deepEqual(t.left, convert(8960, 15));
  const event = patch.rows.find((r) => r.id === "anomaly-rumble");
  assert.equal(rowState(patch, { ...event, a: 200 }, data, now).earnedA, 200);
  assert.equal(
    rowState({ ...patch, version: "2.0" }, event, data, now).earnedA,
    0,
  );
  assert.equal(rowState(patch, event, data, now).status, "In progress");
  assert.equal(
    total([rowState(patch, event, data, Date.parse(event.end))]).left.a,
    0,
  );
  assert.equal(rows().find((r) => r.id === "zeros-companion").future, true);
  const server = patch.rows.find((r) => r.server);
  assert.equal(
    rowState(patch, server, {}, Date.parse("2027-01-12T00:00Z")).ended,
    true,
  );
});
test("official notice replaces projection and rolls over at release", () => {
  const next = {
    ...patch,
    version: "2.0",
    start: "2027-02-03T03:00Z",
    end: "2027-03-17T00:00Z",
  };
  const data = { patches: [next, patch] };
  assert.equal(schedule(data, now).next, next);
  assert.equal(schedule(data, Date.parse(patch.end)).current, null);
  assert.equal(schedule(data, Date.parse(next.start)).current, next);
  assert.equal(schedule(data, Date.parse(next.end)).current, null);
});
test("invalid refreshes are rejected", () => {
  assert.ok(validFeed(feed));
  for (const change of [
    { a: -1 },
    { d: 0.5 },
    { source: "https://example.org/" },
    { id: "bad:id" },
    { end: "no-date" },
  ]) {
    const copy = structuredClone(feed);
    Object.assign(copy.patches[0].rows[1], change);
    assert.equal(validFeed(copy), false);
  }
});
