import { initial, catalog } from "./model.js";
import { clock, taskKey } from "./clock.js";
import { validData } from "./backup.js";
const oldKey = "nightplume-v1",
  active = "nightplume-v2",
  stage = active + "-candidate";
export const clone = (value) => JSON.parse(JSON.stringify(value));
export function upgrade(old = {}, now = Date.now()) {
  if (old.schema === 2) {
    if (!validData(old)) throw Error("Invalid save");
    return clone(old);
  }
  const d = { ...initial(), ...clone(old) };
  if (!validData(d)) throw Error("Original profile could not be verified.");
  if (!old.tasks)
    d.tasks = [
      { name: "Finish daily activities" },
      { name: "Spend Character Pixels" },
      { name: "Collect event rewards" },
    ];
  Object.assign(d, {
    schema: 2,
    confirmed: false,
    onboarded: false,
    checks: {},
    favorites: d.favorite ? [d.favorite] : [],
    used: {},
    reminders: {},
    quiet: { enabled: false, from: "22:00", to: "08:00" },
    haptics: false,
    reduced: false,
    theme: "Plum",
    card: "Skyline",
    goals: [],
    stock: {},
    upgrades: {},
    estimates: false,
    official: false,
    scenarioChoice: {},
  });
  for (const group of ["tasks", "calendar", "plans", "places", "battles"])
    d[group].forEach((v, i) => {
      v.id = group + "-" + i;
    });
  for (const plan of d.plans)
    plan.characterId = catalog.find(
      (c) => c.name.toLowerCase() === plan.name.toLowerCase(),
    )?.id;
  for (const task of d.tasks) {
    if (task.date) {
      const [y, m, day] = task.date.split("-").map(Number);
      d.checks[taskKey(task, clock(d, +new Date(y, m - 1, day, 12)))] = true;
    }
  }
  if (!validData(d)) throw Error("Couldn't upgrade profile");
  return d;
}
export function createStore(adapter) {
  let queue = Promise.resolve();
  const read = async (key) => (await adapter.get({ key })).value;
  const set = (key, value) => adapter.set({ key, value });
  function decode(text) {
    const { data, previous } = JSON.parse(text);
    if (
      data?.schema !== 2 ||
      !validData(data) ||
      (previous !== null && (previous?.schema !== 2 || !validData(previous)))
    )
      throw Error("Invalid local records");
    return { data, previous };
  }
  function commit(data, previous = null) {
    const value = JSON.stringify({ data, previous });
    const pending = queue.then(async () => {
      decode(value);
      await set(active, value);
    });
    queue = pending.catch(() => {});
    return pending;
  }
  async function load() {
    const live = await read(active);
    if (live) {
      await adapter.remove({ key: stage }).catch(() => {});
      return decode(live);
    }
    const legacy = JSON.parse((await read(oldKey)) || "{}");
    const { beforeImport, ...rest } = legacy;
    const value = JSON.stringify({
      data: upgrade(rest),
      previous: beforeImport ? upgrade(beforeImport) : null,
    });
    await set(stage, value);
    const verified = await read(stage);
    if (verified !== value) throw Error("Unverified migration");
    const candidate = decode(verified);
    await commit(candidate.data, candidate.previous);
    await adapter.remove({ key: stage }).catch(() => {});
    return candidate;
  }
  async function clear() {
    await queue;
    const data = upgrade();
    await adapter.remove({ key: stage });
    await adapter.remove({ key: oldKey });
    await commit(data);
    return data;
  }
  return { load, commit, clear };
}
export const demoStore = {
  get: async ({ key }) => ({ value: sessionStorage.getItem("demo-" + key) }),
  set: async ({ key, value }) => sessionStorage.setItem("demo-" + key, value),
  remove: async ({ key }) => sessionStorage.removeItem("demo-" + key),
};
