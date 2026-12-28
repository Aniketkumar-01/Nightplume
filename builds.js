export const stats = [
  ["atk", "ATK", ""],
  ["rate", "CRIT Rate", "%"],
  ["damage", "CRIT DMG", "%"],
  ["hp", "HP", ""],
  ["def", "DEF", ""],
  ["awaken", "Awakening", ""],
];
export const present = (v) =>
  v != null && String(v).trim() !== "" && Number.isFinite(Number(v));
export const display = (n, unit = "") =>
  present(n)
    ? Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) + unit
    : "—";
export const compare = (left, right) =>
  stats.map(([key, label, unit]) => {
    const a = left[key],
      b = right[key];
    const delta =
      present(a) && present(b)
        ? Math.round((Number(b) - Number(a)) * 100) / 100
        : null;
    return {
      key,
      label,
      a: display(a, unit),
      b: display(b, unit),
      delta,
      change:
        delta === null
          ? "—"
          : delta === 0
            ? "Same"
            : (delta > 0 ? "+" : "") + display(delta, unit ? " pp" : ""),
    };
  });
export const matches = (plans, p) =>
  plans.flatMap((other, i) =>
    other !== p &&
    other.name.trim().toLowerCase() === p.name.trim().toLowerCase()
      ? [i]
      : [],
  );
export function summary(p) {
  return [
    p.name + (p.label ? " · " + p.label : ""),
    p.arc && "Arc · " + p.arc,
    p.set && "Cartridge · " + p.set,
    ...stats
      .filter(([k]) => present(p[k]))
      .map(([k, label, u]) => label + " " + display(p[k], u)),
    "Nightplume · Unofficial NTE companion",
  ]
    .filter(Boolean)
    .join("\n");
}
