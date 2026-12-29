// Only this versioned set of personal fields crosses the file boundary.
// Public feeds, app internals and pre-import recovery data stay on the device.
export const MAX_BYTES = 2 * 1024 * 1024;
const version = 1;
export class BackupError extends Error {}

const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const optional = (check) => (v) => v === undefined || check(v);
const shape = (fields) => (v) =>
  record(v) && Object.keys(v).every((k) => own(fields, k)) &&
  Object.keys(fields).every((k) => fields[k](own(v, k) ? v[k] : undefined));
const array = (check, max = 5000) => (v) =>
  Array.isArray(v) && v.length <= max && v.every(check);
const dictionary = (key, check) => (v) =>
  record(v) && Object.keys(v).length <= 10000 &&
  Object.keys(v).every((k) =>
    !["__proto__", "constructor", "prototype"].includes(k) && key(k) && check(v[k]));
const string = (max) => (v) => typeof v === "string" && v.length <= max;
const name = (v) => string(60)(v) && v.trim().length > 0;
const integer = (min, max) => (v) => Number.isSafeInteger(v) && v >= min && v <= max;
const bool = (v) => typeof v === "boolean";
const timestamp = integer(-8640000000000000, 8640000000000000);
const stat = optional((v) => {
  if (v === "") return true;
  if (typeof v !== "number" && !(string(32)(v) && /^\d*\.?\d+(e[+-]?\d+)?$/i.test(v)))
    return false;
  return Number.isFinite(+v) && +v >= 0 && +v <= 9999999;
});
const taskDay = (v) => {
  if (v === "") return true;
  if (!string(10)(v) || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(v)) return false;
  const [year, month, date] = v.split("-").map(Number);
  const day = new Date(Date.UTC(year, month - 1, date));
  return day.getUTCFullYear() === year && day.getUTCMonth() + 1 === month && day.getUTCDate() === date;
};

const fields = {
  nickname: optional(string(24)),
  region: (v) => ["Asia", "Southeast Asia", "America", "Europe"].includes(v),
  favorite: optional(name),
  uid: (v) => string(24)(v) && /^\d*$/.test(v),
  onlineArt: optional(bool),
  tasks: array(shape({ name, date: optional(taskDay) })),
  levels: dictionary(name, integer(1, 999)),
  plans: array(shape({
    name, label: optional(string(36)), arc: optional(string(80)),
    set: optional(string(80)), notes: optional(string(2000)),
    atk: stat, rate: stat, damage: stat, hp: stat, def: stat, awaken: stat,
  })),
  calendar: array(shape({
    name, kind: (v) => v === "Events" || v === "Banners",
    end: timestamp, notes: optional(string(800)),
  })),
  places: array(shape({ name, percent: integer(0, 100) })),
  battles: array(shape({
    name, phase: (v) => v === "Current" || v === "Previous",
    score: integer(0, 999999999999), seconds: integer(1, 99999),
  })),
  // Older installs can still contain the original manual pull log.
  pools: array(shape({
    name, limit: integer(0, 9999),
    events: array(shape({ n: integer(1, 9999), hit: bool, time: timestamp }), 25000),
  }), 3),
  collected: optional(dictionary(
    (key) => /^\d+\.\d+\/[a-z0-9-]+$/.test(key) && key.length < 160,
    shape({ a: integer(0, 1000000), d: integer(0, 1000000),
      done: optional(bool), skip: optional(bool) }),
  )),
  plansByPatch: optional(dictionary(
    (key) => /^\d+\.\d+$/.test(key) && key.length < 32,
    shape({ days: integer(0, 90), events: integer(0, 999999),
      other: integer(0, 999999), dice: integer(0, 9999) }),
  )),
};
const validData = shape(fields);
const validBackup = shape({
  app: (v) => v === "Nightplume",
  version: (v) => v === version,
  exportedAt: (v) => string(24)(v) && Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString() === v,
  includes: shape({ uid: bool, notes: bool }),
  data: validData,
});

function checkSize(text) {
  if (new TextEncoder().encode(text).length > MAX_BYTES)
    throw new BackupError("This backup exceeds the 2 MB limit.");
}

export function makeBackup(state, { uid = false, notes = false } = {}, now = new Date()) {
  const data = Object.fromEntries(Object.keys(fields).filter((key) => own(state, key))
    .map((key) => [key, state[key]]));
  if (!uid) data.uid = "";
  if (!notes) {
    for (const group of ["plans", "calendar"])
      data[group] = data[group].map((item) => ({ ...item, notes: "" }));
  }
  const exportedAt = now.toISOString();
  const backup = { app: "Nightplume", version, exportedAt, includes: { uid, notes }, data };
  if (!validBackup(backup))
    throw new BackupError("Some entries could not be backed up. Your data is unchanged.");
  const text = JSON.stringify(backup);
  checkSize(text);
  return { text, name: "Nightplume-" + exportedAt.slice(0, 19).replace(/:/g, "-") + "Z.json" };
}

export function readBackup(text) {
  checkSize(text);
  let file;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new BackupError("This file is unreadable. Choose a Nightplume JSON backup.");
  }
  if (file?.app !== "Nightplume")
    throw new BackupError("Choose a backup exported from Nightplume.");
  if (file.version !== version)
    throw new BackupError("This backup version is unsupported. Check for an app update.");
  if (!validBackup(file) || (!file.includes.uid && file.data.uid) ||
      (!file.includes.notes && [...file.data.calendar, ...file.data.plans].some((item) => item.notes)))
    throw new BackupError("This backup is incomplete or has invalid entries. Nothing was imported.");
  return file;
}

export async function readBackupFile(file) {
  if (file.size > MAX_BYTES) throw new BackupError("Choose a backup smaller than 2 MB.");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new BackupError("Couldn’t open this file. Check that it’s available on your device.");
  }
  return readBackup(text);
}
