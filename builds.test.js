import test from "node:test";
import assert from "node:assert/strict";
import gear from "./data/gear.json" with { type: "json" };
import { compare, matches, summary } from "./builds.js";
test("same-character variants, including old freeform notes", () => {
  const old = { name: "Blackbird", arc: "Test arc", notes: "Private" };
  assert.deepEqual(
    matches([old, { name: "Mint" }, { name: " blackbird " }], old),
    [2],
  );
  const result = compare(old, { atk: "2300" });
  assert.equal(result[0].a, "—");
  assert.equal(result[0].delta, null);
  assert.ok(summary(old).includes("Test arc"));
});
test("uses percentage points, zero, negatives and exact ties", () => {
  const [, rate, dmg, hp, def, awaken] = compare(
    { rate: "64.5", damage: 186, hp: "", def: 798, awaken: 0 },
    { rate: "75.2", damage: 172, hp: 300, def: 798, awaken: 1 },
  );
  assert.equal(rate.change, "+10.7 pp");
  assert.equal(dmg.change, "-14 pp");
  assert.equal(hp.change, "—");
  assert.equal(def.change, "Same");
  assert.equal(awaken.change, "+1");
});
test("copy only includes public build details", () => {
  const text = summary({
    name: "Mint",
    notes: "KEEP OUT",
    uid: "123456",
    rate: "0",
    set: "Lost Radiance",
  });
  assert.doesNotMatch(text, /KEEP OUT|123456/);
  assert.match(text, /0%/);
  assert.match(text, /Lost Radiance/);
});
test("English catalog resolves known gear IDs", () => {
  assert.equal(gear.arcs.fork_twinbirds, "Crime and Punishment");
  assert.ok(Object.values(gear.sets).includes("Lost Radiance"));
});
