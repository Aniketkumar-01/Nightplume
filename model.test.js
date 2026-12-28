import test from "node:test";
import assert from "node:assert/strict";
import { day, initial, stats } from "./model.js";
test("local day changes at midnight", () =>
  assert.notEqual(
    day(new Date(2026, 11, 31, 23, 59)),
    day(new Date(2027, 0, 1)),
  ));
test("banner histories are separate", () => {
  const { pools } = initial();
  pools[0].events.push({ n: 10 });
  assert.equal(pools[1].events.length, 0);
});
test("hit resets counter and undo restores it", () => {
  const history = [{ n: 20 }, { n: 4, hit: true }, { n: 8 }];
  assert.deepEqual(stats(history, 10), {
    total: 32,
    hits: 1,
    pity: 8,
    left: 2,
  });
  history.splice(1);
  assert.equal(stats(history, 10).pity, 20);
  assert.equal(stats(history, 10).left, 0);
});
import { catalog, roster, events, best, remaining } from "./model.js";
test("roster supports tracking, type, ordering and text search", () => {
  assert.equal(new Set(catalog.map((c) => c.name)).size, 27);
  const levels = { Blackbird: 70, Mint: 20, Haniel: 50 };
  assert.deepEqual(
    roster(levels, { scope: "Mine", type: "Psyche", order: "Low" }).map(
      (c) => c.name,
    ),
    ["Haniel", "Blackbird"],
  );
  assert.equal(roster(levels, { search: "BIRd" })[0].name, "Blackbird");
  assert.equal(roster(levels, { search: "nonexistent" }).length, 0);
});
test("deadlines prioritize soonest active and retain original ID", () => {
  const rows = [
    { end: 10, kind: "Events" },
    { end: 40, kind: "Events" },
    { end: 30, kind: "Banners" },
  ];
  assert.deepEqual(
    events(rows, "All", 20).map((v) => v.i),
    [2, 1, 0],
  );
  assert.deepEqual(
    events(rows, "Events", 20).map((v) => v.i),
    [1, 0],
  );
  assert.equal(remaining(23, 23), "Ended");
  assert.equal(remaining(1000, 0), "1m left");
  assert.equal(remaining(86400000, 0), "1d 0h left");
});
test("scores are separate by phase and ties favor speed", () => {
  const rows = [
    { phase: "Previous", score: 88 },
    { phase: "Current", score: 45, seconds: 100 },
    { phase: "Current", score: 45, seconds: 80 },
  ];
  assert.equal(best(rows, "Current")[0].seconds, 80);
  assert.equal(best(rows, "Previous").length, 1);
});
import { portrait } from "./artwork.js";
test("filters combine rank, type and collection", () => {
  const result = roster(
    { Blackbird: 80, Haniel: 77, Mint: 30 },
    { scope: "Mine", rank: "A", type: "Psyche" },
  );
  assert.deepEqual(
    result.map((c) => c.name),
    ["Haniel"],
  );
});
test("only mapped catalog entries have publisher portraits", () => {
  const links = catalog.map((c) => portrait(c.name)).filter(Boolean);
  assert.equal(new Set(links).size, 22);
  assert.ok(
    links.every((url) => new URL(url).hostname === "nte.perfectworld.com"),
  );
  assert.equal(portrait("Unknown"), "");
});
