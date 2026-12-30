import { clock, wallTime, DAY } from "./clock.js";
import { convert, PRICE } from "./rewards.js";
import reviews from "./data/reviewed.json" with { type: "json" };
export function sources(p) {
  if (!p) return [];
  const review = reviews[p.version] || {};
  return [
    ...p.rows.map((r) => ({
      ...review.details?.[r.id],
      ...r,
      dateTier: r.source.includes("gachafans.")
        ? "estimate"
        : r.dateTier || "official",
    })),
    ...(p.banners ?? review.banners ?? [])
      .filter((b) => !p.rows.some((r) => r.id === b.id))
      .map((b) => ({
        ...b,
        tier: "official",
        dateTier: "official",
        kind: "banner",
        source: p.source,
      })),
  ];
}
export function giftCodes(feed, now = Date.now()) {
  return feed.patches.flatMap((p) => {
    const v = reviews[p.version];
    return (p.codes ?? v?.codes ?? [])
      .filter((c) => Date.parse(c.end) > now && Date.parse(p.start) <= now)
      .map((c) => ({ ...c, reviewed: p.reviewed || v?.reviewed }));
  });
}
export function reward(p, r, d, now = Date.now()) {
  const key = p.version + "/" + r.id,
    entry = d.collected?.[key] || { a: 0, d: 0 };
  const start = r.start ? wallTime(r.start, r.server, d) : Date.parse(p.start);
  const end = r.end ? wallTime(r.end, r.server, d) : Date.parse(p.end);
  const claim = r.claimEnd ? wallTime(r.claimEnd, r.server, d) : end;
  const uncertain = start == null || end == null || claim == null;
  const missed = !uncertain && now >= claim,
    late = !uncertain && now >= end && !missed,
    future = !uncertain && now < start;
  const disputed = entry.a > (r.a || 0) || entry.d > (r.d || 0);
  const known = r.a != null || r.d != null,
    done = known
      ? entry.a >= (r.a || 0) && entry.d >= (r.d || 0)
      : !!entry.done;
  const status = disputed
    ? "Check amount"
    : entry.skip
      ? "Skipped"
      : done
        ? "Collected"
        : missed
          ? "Ended"
          : late
            ? "Claim only"
            : future
              ? "Upcoming"
              : entry.a || entry.d
                ? "Partly collected"
                : uncertain
                  ? "Server time"
                  : "Active";
  return {
    ...r,
    key,
    patch: p.version,
    entry,
    start,
    end,
    claim,
    uncertain,
    disputed,
    missed,
    late,
    future,
    done,
    known,
    status,
    rawEnd: r.end,
    dated: !!r.end,
  };
}
export function events(feed, d, now = Date.now()) {
  const publicRows = feed.patches.flatMap((p) =>
    sources(p).map((r) => reward(p, r, d, now)),
  );
  const personal = d.calendar.map((e) => ({
    ...e,
    personal: true,
    key: "mine/" + e.id,
    claim: e.end,
    done: e.finished,
    missed: e.end <= now,
    kind: e.kind === "Banners" ? "banner" : "event",
    status: e.finished ? "Done" : e.end <= now ? "Ended" : "Personal",
  }));
  return [...publicRows, ...personal].sort(
    (a, b) => (a.claim ?? Infinity) - (b.claim ?? Infinity),
  );
}
export function potential(r, d, deadline, now = Date.now()) {
  const zero = { a: 0, d: 0 },
    fail = (reason) => ({ ...zero, reason });
  if (r.paid || r.kind === "banner") return fail("Outside free rewards");
  if (!r.known) return fail("Amount unconfirmed");
  if (r.disputed) return fail("Check revised reward");
  if (r.entry.skip || r.done) return fail(r.status);
  if (r.missed) return fail("Claim period ended");
  if (r.uncertain || !deadline) return fail("Time unconfirmed");
  if (now >= deadline || r.start >= deadline) return fail("Outside goal dates");
  if (!r.dated && !r.repeat && !r.milestones)
    return fail("No confirmed window");
  const start = Math.max(now, r.start),
    end = Math.min(deadline, r.end);
  const periods =
    end <= start
      ? 0
      : 1 + (clock(d, end - 1).ordinal - clock(d, start).ordinal) / DAY;
  if ((r.repeat || r.loginDays) && clock(d).local)
    return fail("Confirm your server");
  if (
    r.loginDays &&
    periods +
      (r.entry.days || 0) -
      (r.entry.loginOn === clock(d, now).day ? 1 : 0) <
      r.loginDays
  )
    return fail("Too few login days");
  let a = Math.max(0, (r.a || 0) - r.entry.a),
    dice = Math.max(0, (r.d || 0) - r.entry.d);
  if (r.repeat) {
    const elapsed = Math.max(
      0,
      (clock(d, start).ordinal - clock(d, r.start).ordinal) / DAY,
    );
    const count = Math.max(0, Math.min(r.repeat.days - elapsed, periods));
    for (const k of ["a", "d"]) {
      const remaining = Math.max(
        0,
        count * r.repeat[k] - Math.max(0, r.entry[k] - elapsed * r.repeat[k]),
      );
      if (k === "a") a = Math.min(a, remaining);
      else dice = Math.min(dice, remaining);
    }
  }
  if (r.milestones) {
    const valid = r.milestones.filter(
      (m) => wallTime(m.at, r.server, d) < deadline,
    );
    a = Math.min(
      a,
      Math.max(0, valid.reduce((s, m) => s + m.a, 0) - r.entry.a),
    );
    dice = Math.min(
      dice,
      Math.max(0, valid.reduce((s, m) => s + m.d, 0) - r.entry.d),
    );
  }
  return { a, d: dice };
}
export function forecast(rows, d, deadline, now = Date.now()) {
  const result = [],
    balance = convert(d.wallet?.a || 0, d.wallet?.d || 0);
  let a = 0,
    dice = 0,
    allA = 0,
    allD = 0;
  const seen = new Set();
  for (const r of rows) {
    if (seen.has(r.key) || r.personal || r.kind === "banner" || r.paid)
      continue;
    seen.add(r.key);
    const include = d.official
      ? r.tier === "official"
      : r.tier !== "estimate" || d.estimates;
    const gain = include
      ? potential(r, d, deadline, now)
      : { a: 0, d: 0, reason: "Filtered out" };
    result.push({ ...r, gain });
    if (include) {
      a += gain.a;
      dice += gain.d;
      allA += r.a || 0;
      allD += r.d || 0;
    }
  }
  const total = convert(balance.a + a, balance.d + dice);
  return {
    balance,
    total,
    gain: convert(a, dice),
    full: convert(allA, allD),
    extra: total.pulls - balance.pulls,
    short: Math.max(
      0,
      ((d.target?.count || 0) - total.pulls) * PRICE - total.remainder,
    ),
    rows: result,
  };
}
// Mutate a candidate profile only. The ledger and wallet commit together.
export function claim(d, key, entry, add, id) {
  if (d.lastAction?.id === id || d.applied?.includes(id)) return;
  const prior = d.collected?.[key];
  const action = { id, key, prior, a: 0, d: 0 };
  if (add && d.wallet) {
    action.wallet = d.wallet.id;
    for (const k of ["a", "d"]) {
      action[k] = entry[k] - (prior?.[k] || 0);
      if (d.wallet[k] + action[k] < 0)
        throw Error("Check the saved balance first.");
      d.wallet[k] += action[k];
    }
  }
  (d.collected ??= {})[key] = entry;
  d.applied = [...(d.applied || []), id].slice(-256);
  d.lastAction = action;
}
export function undo(d) {
  const a = d.lastAction;
  if (!a) return;
  if (a.prior) d.collected[a.key] = a.prior;
  else delete d.collected[a.key];
  const review = a.wallet && a.wallet !== d.wallet?.id;
  if (a.wallet && !review) {
    d.wallet.a -= a.a;
    d.wallet.d -= a.d;
  }
  delete d.lastAction;
  return !!review;
}
