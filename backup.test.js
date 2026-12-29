import test from "node:test";
import assert from "node:assert/strict";
import { initial } from "./model.js";
import { BackupError, MAX_BYTES, makeBackup, readBackup, readBackupFile } from "./backup.js";

function player() {
  const v = initial();
  v.tasks[0].date = "2026-12-9";
  v.pools[2].events.push({ n: 10, hit: false, time: 1739003770123 });
  return {
    ...v, region: "Southeast Asia", nickname: "Night 🪶", uid: "000019882211",
    favorite: "Blackbird", onlineArt: false, levels: { Blackbird: 73, "Akane Rin": 42 },
    plans: [{ name: "Blackbird", label: "My build", arc: "Test", set: "Custom",
      notes: "Build secret", atk: "2170", rate: "62.30", damage: "", hp: 11111, awaken: "0", def: "1" }],
    calendar: [{ name: "Rewards", kind: "Events", end: 1893456000000, notes: "Event secret" }],
    places: [{ name: "Downtown", percent: 66 }],
    battles: [{ name: "Challenge", score: 59999, seconds: 142, phase: "Previous" }],
    collected: { "1.6/circle-gifts": { a: 0, d: 2, skip: false, done: false } },
    plansByPatch: { "1.6": { days: 30, events: 200, other: 3400, dice: 5 } },
  };
}

test("full backup round trips all trackers, regional settings and old records", async () => {
  const state = player();
  const time = new Date("2026-12-30T08:09:10Z");
  const { text, name } = makeBackup(state, { uid: true, notes: true }, time);
  assert.equal(name, "Nightplume-2026-12-30T08-09-10Z.json");
  assert.deepEqual((await readBackupFile(new Blob([text]))).data, state);
  assert.deepEqual(readBackup(makeBackup(initial()).text).data, initial());
});

test("privacy switches are independent and never alter local records", () => {
  const state = player();
  for (const uid of [false, true]) for (const notes of [false, true]) {
    const { text } = makeBackup({ ...state, beforeImport: { uid: "99989799" }, publicFeed: {}, token: "private" }, { uid, notes });
    assert.equal(text.includes(state.uid), uid);
    assert.equal(text.includes("Build secret"), notes);
    assert.equal(text.includes("Event secret"), notes);
    assert.doesNotMatch(text, /beforeImport|99989799|publicFeed|token/);
    assert.deepEqual(readBackup(text).includes, { uid, notes });
  }
  assert.deepEqual(state, player());
});

test("reject other apps, incomplete or future files, invalid records and extra properties", () => {
  for (const text of ["not JSON", "{}", "[]", "null", '{"app":"Other"}']) {
    assert.throws(() => readBackup(text), BackupError);
  }
  for (const corrupt of [
    (v) => v.version++,
    (v) => v.exportedAt = "today",
    (v) => delete v.data.calendar,
    (v) => v.data.tasks[0].date = "2026-2-31",
    (v) => v.data.uid = "123<script>",
    (v) => v.data.region = "<b>Asia</b>",
    (v) => v.data.plans[0].rate = "1e999",
    (v) => v.data.plans[0].notes = "Not opted in",
    (v) => v.data.plans[0].notes = {},
    (v) => v.data.calendar[0].end = 1e18,
    (v) => v.data.levels = JSON.parse('{"__proto__":3}'),
    (v) => v.data.beforeImport = player(),
    (v) => v.data.levels.Blackbird = -1,
    (v) => v.data.places[0].percent = 101,
    (v) => v.data.plansByPatch["1.6"].days = 1000,
    (v) => v.data.collected["1.6/circle-gifts"].a = -1,
    (v) => v.data.battles[0].phase = "All",
    (v) => v.data.pools[0].events = [null],
    (v) => v.data.onlineArt = "false",
  ]) {
    const file = JSON.parse(makeBackup(player()).text);
    corrupt(file);
    assert.throws(() => readBackup(JSON.stringify(file)), BackupError);
  }
});

test("reject oversized or damaged files before replacing anything", async () => {
  await assert.rejects(readBackupFile({ size: MAX_BYTES + 1 }), /2 MB/);
  await assert.rejects(readBackupFile(new Blob([new Uint8Array([0xff,0xff])])), BackupError);
  assert.throws(() => readBackup("🪶".repeat(MAX_BYTES / 4 + 1)), /2 MB/);
  const state = player();
  state.plans = Array(1400).fill({ name: "Test", notes: "x".repeat(1900) });
  assert.throws(() => makeBackup(state, { notes: true }), /2 MB/);
});
