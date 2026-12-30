export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join("-");
}
export function stats(events, limit) {
  let pity = 0,
    total = 0,
    hits = 0;
  for (const e of events) {
    total += e.n;
    if (e.hit) {
      hits++;
      pity = 0;
    } else pity += e.n;
  }
  return { pity, total, hits, left: Math.max(0, limit - pity) };
}
export function initial() {
  return {
    tasks: [
      "Complete daily activities",
      "Spend stamina",
      "Check event rewards",
    ].map((name) => ({ name })),
    pools: ["Limited", "Standard", "Arc"].map((name) => ({
      name,
      events: [],
      limit: 0,
    })),
    uid: "",
    region: "Asia",
    plans: [],
    levels: {},
    calendar: [],
    places: [],
    battles: [],
  };
}

// Local catalog, see docs/sources.md. A missing level means untracked.
export const types = {
  Psyche: ["Blackbird", "Fadia", "Haniel", "Aurelia", "Nitsa"],
  Chaos: ["Daffodill", "Lacrimosa", "Exe"],
  Anima: ["Nanally", "Jiuyuan", "Iroi", "Linko", "Mint"],
  Incantation: ["Sakiri", "Baicang", "Zankou", "Adler"],
  Cosmos: ["Zero", "Elyms", "Hotori", "Chiz", "Shinku", "Edgar"],
  Lakshana: ["Akane Rin", "Chaos", "Hathor", "Skia"],
};
export const catalog = Object.entries(types).flatMap(([type, names]) =>
  names.map((name) => ({
    name,
    id: name.toLowerCase().replaceAll(" ", "-"),
    type,
    rank: ["Mint", "Skia", "Haniel", "Edgar", "Adler", "Aurelia"].includes(name)
      ? "A"
      : "S",
  })),
);
export function roster(
  levels,
  { search = "", type = "", rank = "", order = "High", scope = "All" } = {},
) {
  const level = (c) => levels[c.name] || 0;
  return catalog
    .filter(
      (c) =>
        (!type || type === c.type) &&
        (!rank || rank === c.rank) &&
        (scope === "All" || level(c)) &&
        c.name.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      order === "Name"
        ? a.name.localeCompare(b.name)
        : order === "Low"
          ? (level(a) || Infinity) - (level(b) || Infinity)
          : level(b) - level(a),
    );
}
export function remaining(end, now = Date.now()) {
  const min = Math.ceil((end - now) / 60000);
  if (min <= 0) return "Ended";
  return min >= 1440
    ? Math.floor(min / 1440) + "d " + Math.floor((min / 60) % 24) + "h left"
    : (min >= 60 ? Math.floor(min / 60) + "h " : "") + (min % 60) + "m left";
}
export function events(calendar, category = "All", now = Date.now()) {
  return calendar
    .map((v, i) => ({ ...v, i }))
    .filter((v) => category === "All" || category === v.kind)
    .sort(
      (a, b) => Number(a.end <= now) - Number(b.end <= now) || a.end - b.end,
    );
}
export function best(rows, phase) {
  return rows
    .filter((r) => r.phase === phase)
    .sort((a, b) => b.score - a.score || a.seconds - b.seconds);
}
