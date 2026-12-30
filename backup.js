import { tracks, levelOptions } from "./materials.js";
// Only this versioned set of personal fields crosses the file boundary.
// Public feeds, app internals and pre-import recovery data stay on the device.
export const MAX_BYTES = 2 * 1024 * 1024;
const version = 2;
export class BackupError extends Error {}

const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const optional = (check) => (v) => v === undefined || check(v);
const shape = (fields) => (v) =>
  record(v) &&
  Object.keys(v).every((k) => own(fields, k)) &&
  Object.keys(fields).every((k) => fields[k](own(v, k) ? v[k] : undefined));
const array =
  (check, max = 5000) =>
  (v) =>
    Array.isArray(v) && v.length <= max && v.every(check);
const dictionary = (key, check) => (v) =>
  record(v) &&
  Object.keys(v).length <= 10000 &&
  Object.keys(v).every(
    (k) =>
      !["__proto__", "constructor", "prototype"].includes(k) &&
      key(k) &&
      check(v[k]),
  );
const string = (max) => (v) => typeof v === "string" && v.length <= max;
const name = (v) => string(60)(v) && v.trim().length > 0;
const integer = (min, max) => (v) =>
  Number.isSafeInteger(v) && v >= min && v <= max;
const bool = (v) => typeof v === "boolean";
const timestamp = integer(-8640000000000000, 8640000000000000);
const stat = optional((v) => {
  if (v === "") return true;
  if (
    typeof v !== "number" &&
    !(string(32)(v) && /^\d*\.?\d+(e[+-]?\d+)?$/i.test(v))
  )
    return false;
  return Number.isFinite(+v) && +v >= 0 && +v <= 9999999;
});
const taskDay = (v) => {
  if (v === "") return true;
  if (!string(10)(v) || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(v)) return false;
  const [year, month, date] = v.split("-").map(Number);
  const day = new Date(Date.UTC(year, month - 1, date));
  return (
    day.getUTCFullYear() === year &&
    day.getUTCMonth() + 1 === month &&
    day.getUTCDate() === date
  );
};

const id = (v) =>
  v !== "constructor" &&
  v !== "prototype" &&
  string(80)(v) &&
  /^[a-z0-9-]+$/.test(v);
const key = (v) => string(180)(v) && /^[\w/. -]+$/.test(v);
const patch = (v) => string(30)(v) && /^\d+\.\d+$/.test(v);
const resource = shape({
  value: integer(0, 99999),
  time: timestamp,
  week: optional(key),
});
const amount = integer(0, 1e9);
const ledger = shape({
  a: amount,
  d: amount,
  done: optional(bool),
  skip: optional(bool),
  loginOn: optional(key),
  days: optional(integer(0, 366)),
});
const hour = (v) => string(5)(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const goal = shape({
  id,
  track: (v) => own(tracks, v),
  from: integer(1, 80),
  to: integer(2, 80),
  pinned: bool,
});
const v2 = {
  schema: (v) => v === 2,
  confirmed: bool,
  onboarded: bool,
  serverOffset: optional(integer(-12, 14)),
  checks: dictionary(key, bool),
  favorites: array(name, 200),
  used: dictionary(key, bool),
  quiet: shape({ enabled: bool, from: hour, to: hour }),
  reminders: dictionary(
    key,
    shape({
      lead: integer(0, 10080),
      enabled: bool,
      basis: (v) => ["server", "absolute", "device"].includes(v),
    }),
  ),
  reduced: bool,
  haptics: bool,
  theme: (v) => ["Plum", "Midnight"].includes(v),
  card: (v) => ["Skyline", "Plum"].includes(v),
  city: optional(resource),
  pixels: optional(resource),
  goals: array(goal, 6),
  stock: dictionary((v) => /^(?:[0-9]|1[0-2])$/.test(v), amount),
  upgrades: dictionary((v) => own(tracks, v), integer(1, 80)),
  wallet: optional(
    shape({
      a: amount,
      d: amount,
      standard: amount,
      keys: amount,
      id,
      time: timestamp,
    }),
  ),
  target: optional(
    shape({
      name,
      count: integer(1, 9999),
      end: optional(timestamp),
      banner: optional(key),
    }),
  ),
  applied: optional(array(id, 256)),
  estimates: bool,
  official: bool,
  lastAction: optional(
    shape({
      id,
      key,
      prior: optional(ledger),
      wallet: optional(id),
      a: integer(-1e6, 1e6),
      d: integer(-1e6, 1e6),
    }),
  ),
  scenarioChoice: dictionary(patch, (v) => ["notice", "custom"].includes(v)),
};
function consistent(d) {
  const unique = (items) => new Set(items).size === items.length;
  if (
    ![d.tasks, d.plans, d.calendar, d.places, d.battles, d.goals].every(
      (list) => list.every((e) => id(e.id)) && unique(list.map((e) => e.id)),
    )
  )
    return false;
  if (!unique(d.goals.map((g) => g.track)) || !unique(d.favorites))
    return false;
  if (
    !d.goals.every(
      (g) =>
        g.from < g.to &&
        [g.from, g.to].every((n) => levelOptions(g.track).includes(n)),
    )
  )
    return false;
  if (
    !Object.entries(d.upgrades).every(([k, n]) => levelOptions(k).includes(n))
  )
    return false;
  if (
    !Object.keys(d.checks).every(
      (k) =>
        /^(Asia|Europe|America|Southeast Asia|Local)\/-?\d+\/[a-z0-9-]+$/.test(
          k,
        ) && d.tasks.some((t) => t.id === k.split("/")[2]),
    )
  )
    return false;
  if (
    !Object.keys(d.reminders).every(
      (k) =>
        ["daily", "weekly", "pixels"].includes(k) ||
        /^\d+\.\d+\/[a-z0-9-]+$/.test(k) ||
        d.calendar.some((e) => "mine/" + e.id === k),
    )
  )
    return false;
  return (
    (!d.lastAction || !!d.collected?.[d.lastAction.key]) &&
    (!d.target?.banner || /^\d+\.\d+\/[a-z0-9-]+$/.test(d.target.banner))
  );
}

const fields = {
  nickname: optional(string(24)),
  region: (v) => ["Asia", "Southeast Asia", "America", "Europe"].includes(v),
  favorite: optional(name),
  uid: (v) => string(24)(v) && /^\d*$/.test(v),
  onlineArt: optional(bool),
  tasks: array(
    shape({
      id: optional(id),
      weekly: optional(bool),
      hidden: optional(bool),
      name,
      date: optional(taskDay),
    }),
  ),
  levels: dictionary(name, integer(1, 999)),
  plans: array(
    shape({
      id: optional(id),
      characterId: optional(id),
      modules: optional(string(320)),
      name,
      label: optional(string(36)),
      arc: optional(string(80)),
      set: optional(string(80)),
      notes: optional(string(2000)),
      atk: stat,
      rate: stat,
      damage: stat,
      hp: stat,
      def: stat,
      awaken: stat,
    }),
  ),
  calendar: array(
    shape({
      id: optional(id),
      finished: optional(bool),
      name,
      kind: (v) => v === "Events" || v === "Banners",
      end: timestamp,
      notes: optional(string(800)),
    }),
  ),
  places: array(shape({ id: optional(id), name, percent: integer(0, 100) })),
  battles: array(
    shape({
      id: optional(id),
      name,
      phase: (v) => v === "Current" || v === "Previous",
      score: integer(0, 999999999999),
      seconds: integer(1, 99999),
    }),
  ),
  // Older installs can still contain the original manual pull log.
  pools: array(
    shape({
      name,
      limit: integer(0, 9999),
      events: array(
        shape({ n: integer(1, 9999), hit: bool, time: timestamp }),
        25000,
      ),
    }),
    3,
  ),
  collected: optional(
    dictionary(
      (key) => /^\d+\.\d+\/[a-z0-9-]+$/.test(key) && key.length < 160,
      shape({
        a: integer(0, 1000000),
        d: integer(0, 1000000),
        loginOn: optional(key),
        days: optional(integer(0, 366)),
        done: optional(bool),
        skip: optional(bool),
      }),
    ),
  ),
  plansByPatch: optional(
    dictionary(
      (key) => /^\d+\.\d+$/.test(key) && key.length < 32,
      shape({
        days: integer(0, 90),
        events: integer(0, 999999),
        other: integer(0, 999999),
        dice: integer(0, 9999),
      }),
    ),
  ),
};
const legacy = shape(fields),
  current = shape({ ...fields, ...v2 });
export const validData = (d) =>
  d?.schema === 2 ? current(d) && consistent(d) : legacy(d);
const validBackup = shape({
  app: (v) => v === "Nightplume",
  version: (v) => v === version || v === 1,
  exportedAt: (v) =>
    string(24)(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString() === v,
  includes: shape({ uid: bool, notes: bool }),
  data: validData,
});

function checkSize(text) {
  if (new TextEncoder().encode(text).length > MAX_BYTES)
    throw new BackupError("This backup exceeds the 2 MB limit.");
}

export function makeBackup(
  state,
  { uid = false, notes = false } = {},
  now = new Date(),
) {
  const data = Object.fromEntries(
    Object.keys({ ...fields, ...v2 })
      .filter((key) => own(state, key))
      .map((key) => [key, state[key]]),
  );
  if (!uid) data.uid = "";
  if (!notes) {
    for (const group of ["plans", "calendar"])
      data[group] = data[group].map((item) => ({ ...item, notes: "" }));
  }
  const exportedAt = now.toISOString();
  const backup = {
    app: "Nightplume",
    version: state.schema || 1,
    exportedAt,
    includes: { uid, notes },
    data,
  };
  if (!validBackup(backup))
    throw new BackupError(
      "Some entries could not be backed up. Your data is unchanged.",
    );
  const text = JSON.stringify(backup);
  checkSize(text);
  return {
    text,
    name: "Nightplume-" + exportedAt.slice(0, 19).replace(/:/g, "-") + "Z.json",
  };
}

export function readBackup(text) {
  checkSize(text);
  let file;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new BackupError(
      "This file is unreadable. Choose a Nightplume JSON backup.",
    );
  }
  if (file?.app !== "Nightplume")
    throw new BackupError("Choose a backup exported from Nightplume.");
  if (file.version !== version && file.version !== 1)
    throw new BackupError(
      "This backup version is unsupported. Check for an app update.",
    );
  if (
    !validBackup(file) ||
    file.version !== (file.data.schema || 1) ||
    (!file.includes.uid && file.data.uid) ||
    (!file.includes.notes &&
      [...file.data.calendar, ...file.data.plans].some((item) => item.notes))
  )
    throw new BackupError(
      "This backup is incomplete or has invalid entries. Nothing was imported.",
    );
  return file;
}

export async function readBackupFile(file) {
  if (file.size > MAX_BYTES)
    throw new BackupError("Choose a backup smaller than 2 MB.");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
  } catch {
    throw new BackupError(
      "Couldn’t open this file. Check that it’s available on your device.",
    );
  }
  return readBackup(text);
}
