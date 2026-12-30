import guide from "./data/blackbird-1.6.json" with { type: "json" };
export { guide };
export const tracks = {
  character: "Blackbird level cap",
  ultimate: "Ultimate",
  skill: "Skill",
  basic: "Basic Attack",
  support: "Support",
  arc: "Crime and Punishment",
};
export const isSkill = (k) => k !== "character" && k !== "arc";
export function levelOptions(k) {
  return isSkill(k)
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    : [20, 30, 40, 50, 60, 70, 80];
}
export function costs(g) {
  const table = guide[isSkill(g.track) ? "skill" : g.track],
    counts = {};
  for (const [target, list] of Object.entries(table)) {
    if (+target <= g.from || +target > g.to) continue;
    list.forEach((v, i) => {
      if (v) counts[i] = (counts[i] || 0) + v;
    });
  }
  return counts;
}
export function requirements(goals, stock) {
  return aggregate(goals.map(costs), stock);
}
export function aggregate(items, stock) {
  const totals = {};
  for (const cost of items)
    for (const [i, n] of Object.entries(cost)) totals[i] = (totals[i] || 0) + n;
  return Object.entries(totals)
    .map(([id, need]) => ({
      id,
      need,
      own: stock[id] || 0,
      missing: Math.max(0, need - (stock[id] || 0)),
      name: guide.routes[id][0],
      route: guide.routes[id][1],
    }))
    .sort((a, b) => a.route.localeCompare(b.route));
}
export function consume(d, g) {
  const items = requirements([g], d.stock);
  if (items.some((i) => i.missing)) throw Error("Some materials are missing.");
  for (const item of items) d.stock[item.id] -= item.need;
  d.upgrades[g.track] = g.to;
  d.goals = d.goals.filter((v) => v.id !== g.id);
}
export function startingCap(d, track) {
  const options = levelOptions(track);
  const observed = track === "character" ? d.levels.Blackbird || 1 : 1;
  const cap = options.find((n) => n >= observed) || options[options.length - 1];
  return Math.min(
    options[options.length - 2],
    Math.max(cap, d.upgrades[track] || 0),
  );
}
