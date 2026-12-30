import {
  names,
  btn,
  act,
  icon,
  bar,
  title,
  head,
  mainBtn,
  row,
  sm,
  hint,
  link,
  tabs,
  track,
  input,
  when,
  num,
  select,
  check,
  notes,
  esc,
  format,
  amount,
  countdown,
} from "../ui.js";
import { clock, stamp, newId, DAY } from "../clock.js";
import { forecast, claim, undo } from "../planner.js";
import { convert, projection } from "../rewards.js";

const tiers = {
  official: "Official",
  reported: "Community report",
  estimate: "Estimate",
};
const label = (r) =>
  r.kind === "banner"
    ? r.character
      ? r.character + " · Limited board"
      : "Banner"
    : r.name;
function time(r) {
  if (r.uncertain) return (r.rawEnd || "").replace("T", " ") + " server time";
  return stamp(r.future ? r.start : r.claim);
}
function eventRow(r, calendar = false) {
  const text = r.personal
    ? r.finished
      ? "Done"
      : "Personal"
    : r.kind === "banner"
      ? r.name
      : r.status;
  const gain = r.gain;
  const detail = gain
    ? tiers[r.tier] + " · " + (gain.reason || amount(gain.a, gain.d) + " left")
    : text +
      " · " +
      (r.uncertain
        ? time(r)
        : r.missed
          ? "Ended"
          : r.future
            ? "Starts " + time(r)
            : "Ends " + time(r));
  return row(
    "event:" + r.key,
    label(r),
    detail,
    gain || calendar || r.missed || r.uncertain
      ? ""
      : countdown(r.future ? r.start : r.claim),
    r.kind === "banner" ? "Star" : "event",
  );
}
export function eventView(x) {
  const { u, d } = x,
    calendar = u.group === "Calendar";
  const top =
    title(
      "Events",
      act("calendar", calendar ? "List" : "Calendar", "CalendarDays"),
    ) + tabs(["Events", "Pull plan"], u.section, "section");
  if (u.section === "Pull plan") return top + pulls(x);
  const all = x.rows.filter((r) => r.kind === "event" || r.kind === "banner");
  const list = all.filter((r) =>
    calendar
      ? !r.missed
      : u.group === "Archive"
        ? r.missed || r.done || r.entry?.skip
        : u.group === "Upcoming"
          ? r.future && !r.done
          : !r.missed && !r.future && !r.done && !r.entry?.skip,
  );
  if (calendar)
    list.sort(
      (a, b) => (a.future ? a.start : a.claim) - (b.future ? b.start : b.claim),
    );
  let last = "";
  const entries = list
    .map((r) => {
      const date = r.uncertain
        ? "Server time"
        : new Date(r.future ? r.start : r.claim).toLocaleDateString(undefined, {
            weekday: "long",
            month: "short",
            day: "numeric",
          });
      const h = calendar && last !== date ? head(date) : "";
      last = date;
      return h + eventRow(r, calendar);
    })
    .join("");
  return (
    top +
    (calendar
      ? head("Calendar", act("calendar", "Close"))
      : tabs(
          ["Active", "Upcoming", "Archive"],
          u.group,
          "eventFilter",
          "",
          "pills",
        )) +
    bar(
      "<b>" + list.length + (list.length === 1 ? " event" : " events") + "</b>",
      act("editEvent", "Add event", "Plus"),
      "section",
    ) +
    (entries ||
      hint(
        calendar
          ? "No deadlines saved. Add an event or refresh the calendar."
          : "Nothing here right now.",
      )) +
    (d.lastAction ? act("undoClaim", "Undo last reward edit") : "") +
    bar(
      sm(
        (x.network ? x.network + " · " : "") +
          "Global feed · " +
          stamp(Date.parse(x.feed.checked)),
      ),
      x.demo ? "" : act("refresh", "Refresh", "RefreshCw"),
      "section",
    )
  );
}
function scenario(x, p, override) {
  const { d } = x;
  if (!p) return hint("Waiting for a Global notice.");
  const est = projection(p, d.plansByPatch?.[p.version]),
    v = est.plan;
  return (
    '<div class="panel">' +
    bar("<b>Next patch estimate</b>", act("editScenario", "Edit estimate")) +
    '<div class="large">' +
    est.pulls +
    " <span>pulls</span></div>" +
    sm(amount(est.a, est.d)) +
    "</div>" +
    hint(
      v.days +
        " daily rewards at 60 Annulith, " +
        format(v.events) +
        " from events and " +
        format(v.other) +
        " from other sources. This scenario stays separate from your balance and goal.",
    ) +
    (override
      ? act("useNotice", "Switch to announced rewards")
      : link(p.source, "Based on patch " + p.version))
  );
}
function pullTrack(saved, projected, goal) {
  const pct = (n) => Math.min(100, (100 * n) / goal);
  return (
    '<div class="pullTrack" role="img" aria-label="' +
    saved +
    " saved, " +
    projected +
    " possible, goal " +
    goal +
    '"><span style="width:' +
    pct(projected) +
    '%"></span><b style="width:' +
    pct(saved) +
    '%"></b></div>'
  );
}
function pulls(x) {
  const { d, u, plan } = x,
    next = u.patch === "Next patch",
    p = next ? plan.next : plan.current;
  const top = tabs(["This patch", "Next patch"], u.patch, "patch", "", "pills");
  const prior = plan.current || plan.latest;
  if (!p)
    return (
      top +
      (next
        ? scenario(x, prior)
        : hint(
            "No current patch in the saved feed. Refresh Events for new dates.",
          )) +
      balance(d) +
      goalButton(d)
    );
  const rows = x.rows.filter((r) => r.patch === p.version);
  const end = Date.parse(p.end),
    goal = d.target;
  const banner = goal?.banner
    ? x.rows.find((r) => r.key === goal.banner)
    : null;
  const cutoff = goal && !next ? (goal.banner ? banner?.end : goal.end) : end;
  const usable =
    !!cutoff &&
    cutoff > Date.now() &&
    cutoff <= Math.max(...x.feed.patches.map((p) => Date.parse(p.end)));
  const calc = forecast(rows, d, usable ? Math.min(end, cutoff) : null);
  const due =
    next || !usable
      ? calc
      : forecast(
          x.rows.filter(
            (r) =>
              r.patch === p.version || (r.start >= end && r.start < cutoff),
          ),
          d,
          cutoff,
        );
  const saved = calc.balance;
  const goalMode = goal && !next;
  const endLabel = goalMode
    ? "Before the banner ends"
    : "Remaining in this patch";
  const custom = next && prior && d.plansByPatch?.[prior.version];
  if (custom && d.scenarioChoice[prior.version] !== "notice") {
    if (d.scenarioChoice[prior.version] === "custom")
      return top + scenario(x, prior, true);
    return (
      top +
      head("New patch announced") +
      hint(
        "Compare your estimate with the published sources. Only one view will be used.",
      ) +
      row(
        "useNotice",
        "Patch " + p.version,
        "Published sources",
        calc.full.pulls + " pulls",
      ) +
      row(
        "useCustom",
        "My estimate",
        "Saved scenario",
        projection(prior, custom).pulls + " pulls",
      )
    );
  }
  const goalTitle = next ? "Patch " + p.version : goal?.name || "Limited pulls";
  const metric =
    goalMode && !usable
      ? hint(
          "Choose a future deadline covered by the calendar to see a projection.",
        )
      : bar(
          '<div class="large">' +
            due.total.pulls +
            " <span>" +
            (goalMode ? "/ " + goal.count : "") +
            " pulls</span></div>",
          goalMode
            ? "<em>" +
                (due.short
                  ? format(due.short) + " Annulith short"
                  : "Within reach") +
                "</em>"
            : "",
        ) +
        (goalMode ? pullTrack(saved.pulls, due.total.pulls, goal.count) : "") +
        bar(
          '<small class="savedKey">' + saved.pulls + " saved</small>",
          sm(due.extra + " more possible"),
        );
  const visible = goalMode && usable ? due : calc;
  return (
    top +
    '<div class="panel">' +
    bar("<b>" + esc(goalTitle) + "</b>", next ? "" : goalButton(d)) +
    sm(
      (goalMode ? "Target" : "Patch " + p.version) +
        " · " +
        (cutoff ? stamp(goalMode ? cutoff : end) : "No date yet"),
    ) +
    metric +
    "</div>" +
    head(goalMode && usable ? endLabel : "Your plan") +
    balance(d) +
    (!goalMode || usable
      ? row(
          "breakdown",
          "Rewards left",
          amount(visible.gain.a, visible.gain.d),
          "+" + visible.extra + " pulls",
          "event",
        )
      : "") +
    row(
      "filters",
      "Reward sources",
      "Free rewards only",
      d.official
        ? "Official only"
        : d.estimates
          ? "With estimates"
          : "Estimates off",
      "SlidersHorizontal",
    ) +
    (usable
      ? hint(
          "Projected remainder · " +
            visible.total.remainder +
            " Annulith. 160 Annulith or 1 Solid Die buys one limited pull.",
        )
      : "") +
    mainBtn(
      "breakdown",
      u.breakdown ? "Hide reward breakdown" : "See reward breakdown",
      u.breakdown ? "ChevronUp" : "ChevronDown",
    ) +
    (d.lastAction ? act("undoClaim", "Undo last reward edit") : "") +
    (u.breakdown
      ? head("Reward breakdown") +
        hint(
          "Enter claims manually. Unknown amounts and undated rewards stay out of the deadline total.",
        ) +
        visible.rows.map((r) => eventRow(r)).join("") +
        link(p.source, "Global patch notice")
      : "") +
    bar(
      "<b>Full patch " + p.version + "</b>",
      sm(calc.full.pulls + " pulls · " + calc.full.remainder + " Annulith"),
      "section",
    ) +
    sm(amount(calc.full.a, calc.full.d) + " · Includes expired rewards") +
    (custom && d.scenarioChoice[prior.version] === "notice"
      ? act("useCustom", "See saved scenario")
      : "")
  );
}
const goalButton = (d) => act("goal", d.target ? "Edit goal" : "Set goal");
function balance(d) {
  const b = d.wallet;
  return row(
    "balance",
    "Saved balance",
    b ? amount(b.a, b.d) : "Enter your current currency",
    b ? convert(b.a, b.d).pulls + " pulls" : "",
    "Dices",
  );
}
function details(x, r) {
  const { d, sheet, update } = x;
  if (!r) return x.toast("This event is no longer available.");
  const name = label(r);
  const remind =
    r.uncertain ||
    r.dateTier === "estimate" ||
    r.missed ||
    r.done ||
    r.entry?.skip
      ? ""
      : act(
          "alert:" + r.key,
          d.reminders[r.key]?.enabled ? "Edit reminder" : "Remind me",
          "Bell",
        );
  const timing = hint(
    (r.uncertain ? "Notice · " : r.future ? "Starts " : "Ends ") +
      time(r) +
      (r.personal
        ? ""
        : r.uncertain
          ? ""
          : r.server
            ? " · Converted from server time"
            : " · Device time"),
  );
  if (r.personal)
    return sheet(
      name,
      timing +
        hint(r.notes || r.kind) +
        remind +
        act("editEvent:" + r.id, "Edit event", "Pencil"),
      () =>
        update(
          (n) => (n.calendar.find((z) => z.id === r.id).finished = !r.finished),
        ),
      r.finished ? "Mark unfinished" : "Mark done",
    );
  const summary =
    sm(
      r.status +
        " · " +
        (r.dateTier === "estimate" ? "Estimated dates" : "Publisher dates"),
    ) +
    timing +
    (r.claim !== r.end
      ? hint(
          "Play ends " +
            stamp(r.end) +
            ". Claim before " +
            stamp(r.claim) +
            ".",
        )
      : "") +
    hint(r.unlock || "Check eligibility in the event screen.") +
    hint(r.note || "See the Global notice for details.") +
    (r.known ? hint(tiers[r.tier] + " · " + amount(r.a, r.d)) : "") +
    remind +
    link(r.source, "Event source") +
    (r.rewardSource && r.rewardSource !== r.source
      ? link(r.rewardSource, "Reward source")
      : "");
  if (r.kind === "banner")
    return sheet(
      name,
      summary +
        (names.includes(r.character)
          ? row("character:" + r.character, r.character, "Open character")
          : "") +
        mainBtn("goal:" + r.key, "Set goal", "Star"),
    );
  if (r.future || r.missed)
    return sheet(
      name,
      summary +
        hint(
          r.future
            ? "Record rewards after the event starts."
            : "Claim period closed.",
        ),
    );
  const entry = r.entry,
    id = newId();
  const fields =
    (r.a || entry.a
      ? num("Annulith collected", "a", entry.a, 0, Math.max(r.a || 0, entry.a))
      : "") +
    (r.d || entry.d
      ? num(
          "Solid Dice collected",
          "d",
          entry.d,
          0,
          Math.max(r.d || 0, entry.d),
        )
      : "") +
    (r.loginDays
      ? num("Login days completed", "days", entry.days || 0, 0, r.loginDays)
      : "");
  const wallet = !!d.wallet && r.known;
  sheet(
    name,
    summary +
      (r.disputed
        ? hint(
            "The listed reward changed. Your entry is kept. Review it before saving.",
          )
        : "") +
      (fields || check("Completed", "done", entry.done)) +
      check("Skip remaining rewards", "skip", entry.skip) +
      (wallet
        ? select(
            "Update balance",
            "how",
            { included: "Already included", add: "Add to balance" },
            "included",
          ) + sm("Only the change from your last entry is applied.")
        : "") +
      (d.lastAction?.key === r.key ? act("undoClaim", "Undo last edit") : ""),
    (v) =>
      update(
        (n) =>
          claim(
            n,
            r.key,
            {
              a: +v.a || 0,
              d: +v.d || 0,
              done: !!v.done,
              skip: !!v.skip,
              ...(r.loginDays
                ? {
                    days: +v.days,
                    loginOn:
                      +v.days > (entry.days || 0)
                        ? clock(n).day
                        : +v.days === entry.days
                          ? entry.loginOn
                          : undefined,
                  }
                : {}),
            },
            v.how === "add",
            id,
          ),
        "Reward saved.",
      ),
    "Save progress",
  );
}
export async function eventAction(x, op, k) {
  const { d, u, sheet, paint, go, update } = x;
  const r = x.rows.find((z) => z.key === k);
  switch (op) {
    case "allEvents":
      go(1, "", { section: "Events", group: "Active" });
      break;
    case "pullPlan":
      go(1, "", { section: "Pull plan", patch: "This patch" });
      break;
    case "section":
      u.section = k;
      if (k === "Events") u.group = "Active";
      paint();
      break;
    case "eventFilter":
      u.group = k;
      paint();
      break;
    case "calendar":
      u.section = "Events";
      u.group = u.group === "Calendar" ? "Active" : "Calendar";
      paint();
      break;
    case "event":
      details(x, r);
      break;
    case "editEvent": {
      const v = d.calendar.find((e) => e.id === k);
      sheet(
        v ? "Edit event" : "Add event",
        input("Name", "name", v?.name) +
          select("Category", "kind", ["Events", "Banners"], v?.kind) +
          when("Ends at · local time", "date", v?.end || Date.now() + DAY) +
          notes(v?.notes) +
          (v ? btn("deleteEvent:" + k, "Delete event", "danger") : ""),
        (values) =>
          update((n) => {
            const e = {
              ...v,
              name: values.name,
              kind: values.kind,
              notes: values.notes,
              end: +new Date(values.date),
              id: k || newId(),
            };
            if (v) n.calendar[d.calendar.indexOf(v)] = e;
            else n.calendar.push(e);
            u.group = e.end <= Date.now() ? "Archive" : "Active";
          }),
      );
      break;
    }
    case "deleteEvent":
      sheet(
        "Delete event?",
        hint("This also removes its reminder."),
        () =>
          update((n) => {
            n.calendar = n.calendar.filter((e) => e.id !== k);
            delete n.reminders["mine/" + k];
          }),
        "Delete",
      );
      break;
    case "patch":
      u.patch = k;
      u.breakdown = false;
      paint();
      break;
    case "breakdown":
      u.breakdown = !u.breakdown;
      paint();
      if (u.breakdown)
        requestAnimationFrame(() =>
          x.$("main .primary")?.scrollIntoView({ block: "start" }),
        );
      break;
    case "balance": {
      const w = d.wallet;
      sheet(
        "Saved balance",
        num("Annulith", "a", w?.a || 0) +
          num("Solid Dice", "d", w?.d || 0) +
          hint("These stay separate from limited pulls.") +
          num("Fabricated Dice", "standard", w?.standard || 0) +
          num("Arc keys", "keys", w?.keys || 0),
        (v) =>
          update(
            (n) =>
              (n.wallet = {
                a: +v.a,
                d: +v.d,
                standard: +v.standard,
                keys: +v.keys,
                time: Date.now(),
                id: newId(),
              }),
          ),
      );
      break;
    }
    case "filters":
      sheet(
        "Reward sources",
        select(
          "Include",
          "tier",
          {
            default: "Official and community",
            official: "Official only",
            estimates: "Include estimates",
          },
          d.official ? "official" : d.estimates ? "estimates" : "default",
        ) + hint("Paid packs and purchases are always excluded."),
        (v) =>
          update((n) => {
            n.official = v.tier === "official";
            n.estimates = v.tier === "estimates";
          }),
      );
      break;
    case "goal": {
      const g = d.target;
      sheet(
        "Pull goal",
        input("Banner or character", "name", r?.character || g?.name) +
          num("Target pulls", "count", g?.count || 20, 1, 9999) +
          when("Banner deadline · local time", "end", r?.end || g?.end, true) +
          hint(
            "Leave the date blank if it is unknown. This is a currency estimate, with no guarantee of a character.",
          ) +
          (g ? btn("removeGoal", "Remove goal", "danger") : ""),
        async (v) => {
          const end = v.end ? +new Date(v.end) : null,
            src = r || x.rows.find((z) => z.key === g?.banner);
          await update(
            (n) =>
              (n.target = {
                name: v.name,
                count: +v.count,
                ...(end ? { end } : {}),
                ...(src && src.end === end ? { banner: src.key } : {}),
              }),
          );
          return () => go(1, "", { section: "Pull plan", patch: "This patch" });
        },
      );
      break;
    }
    case "removeGoal":
      await update((n) => {
        delete n.target;
      });
      x.close(true);
      paint();
      break;
    case "undoClaim": {
      let review;
      await update((n) => (review = undo(n)));
      x.close(true);
      paint();
      if (review)
        sheet(
          "Review balance",
          hint("The reward was restored. Your newer balance is unchanged."),
          () => () => eventAction(x, "balance", ""),
          "Review balance",
        );
      else x.toast("Last reward edit undone.");
      break;
    }
    case "useNotice":
    case "useCustom":
      await update(
        (n) =>
          (n.scenarioChoice[x.plan.latest.version] =
            op === "useNotice" ? "notice" : "custom"),
      );
      break;
    case "editScenario": {
      const p = x.plan.latest,
        { plan } = projection(p, d.plansByPatch?.[p.version]);
      sheet(
        "Next patch estimate",
        num("Daily missions at 60", "days", plan.days, 0, 90) +
          num("Event Annulith", "events", plan.events, 0, 999999) +
          num("Other Annulith", "other", plan.other, 0, 999999) +
          num("Solid Dice", "dice", plan.dice, 0, 9999),
        (v) =>
          update(
            (n) =>
              ((n.plansByPatch ??= {})[p.version] = {
                days: +v.days,
                events: +v.events,
                other: +v.other,
                dice: +v.dice,
              }),
          ),
      );
      break;
    }
    default:
      return false;
  }
}
