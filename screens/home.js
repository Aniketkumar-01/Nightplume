import {
  icon,
  btn,
  act,
  mainBtn,
  bar,
  head,
  sm,
  hint,
  row,
  link,
  tabs,
  input,
  num,
  when,
  hero,
  countdown,
  esc,
} from "../ui.js";
import nav from "../nav.js";
import { newId, pixels, taskKey, stamp, timeLeft, rules } from "../clock.js";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { giftCodes, forecast } from "../planner.js";
import { drawMeter, fillMeter } from "../meter.js";
import { alertPlan } from "../alerts.js";
import { tracks } from "../materials.js";
const tasks = ({ d, u }) =>
  d.tasks.filter((t) => !!t.weekly === (u.routine !== "Today"));
const completed = (x, t) => x.d.checks[taskKey(t, x.period)] || false;
function progress(x) {
  const list = tasks(x).filter((t) => !t.hidden);
  return {
    list,
    done: list.filter((t) => completed(x, t)).length,
    total: list.length,
  };
}
export function home(x) {
  const { d, u, period: c } = x,
    { list, done, total } = progress(x),
    daily = u.routine === "Today";
  const h = new Date().getHours(),
    greeting =
      h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const end = daily ? c.next : c.monday;
  const left = total - done;
  const msg = !total
    ? "A little room to breathe."
    : left === 0
      ? "All done. Enjoy the city."
      : (left === 1 ? "One task" : left + " tasks") +
        " left " +
        (daily ? "today." : "this week.");
  const soon = x.rows
    .filter(
      (r) =>
        ["event", "banner"].includes(r.kind) &&
        !r.missed &&
        !r.done &&
        !r.future &&
        !r.entry?.skip &&
        !r.uncertain,
    )
    .slice(0, 2);
  const px = pixels(d.pixels),
    city = d.city?.week === c.week ? d.city.value : null;
  const codes = giftCodes(x.feed),
    alerts = alertPlan(d, x.feed).filter(
      (a) => a.at <= Date.now() && a.end > Date.now(),
    );
  const deadline = d.target?.banner
    ? x.rows.find((r) => r.key === d.target.banner)?.end
    : d.target?.end;
  const goal =
    d.target &&
    deadline > Date.now() &&
    deadline <= Math.max(...x.feed.patches.map((p) => Date.parse(p.end)))
      ? forecast(
          x.rows.filter(
            (r) =>
              r.start < deadline &&
              (!x.plan.current ||
                r.patch === x.plan.current.version ||
                r.start >= Date.parse(x.plan.current.end)),
          ),
          d,
          deadline,
        )
      : null;
  const rows = u.editing ? tasks(x) : list;
  return (
    bar(
      '<div class="brand">' +
        nav.mark +
        "<h1>Nightplume</h1><small>Unofficial NTE<br>companion</small></div>",
      btn(
        "reminders",
        icon("Bell") + (alerts.length ? "<i></i>" : ""),
        "round",
        "Reminders",
      ),
      "top",
    ) +
    hero(
      d,
      `<button class="over" data-a="server">${c.local ? "Local time" : esc(d.region)} · Reset in ${countdown(end)}</button><div class="greeting">${greeting}${d.nickname ? "," + "<br>" + esc(d.nickname) + "." : "."}</div>${sm(msg)}`,
    ) +
    (alerts.length
      ? row("reminders", alerts[0].title, alerts[0].body, "", "Bell")
      : "") +
    tabs(
      ["Today", "This week"],
      u.routine,
      "routine",
      act("editTasks", u.editing ? "Done" : "Edit"),
    ) +
    (total
      ? bar(
          "<div><b>" +
            (daily ? "Daily" : "Weekly") +
            " tasks</b>" +
            sm(done + " of " + total + " done") +
            "</div>",
          btn(
            "bird",
            '<canvas aria-hidden="true"></canvas>',
            "bird",
            "Bird meter · " + done + " of " + total + " done",
          ),
          "meter",
        )
      : "") +
    rows
      .map((t, i) =>
        u.editing
          ? `<div class="row editTask">${btn("taskEdit:" + t.id, esc(t.name), "grow")}${btn("up:" + t.id, icon("ArrowUp"), "round", "Move up " + t.name, i ? "" : "disabled")}${btn("down:" + t.id, icon("ArrowDown"), "round", "Move down " + t.name, i === rows.length - 1 ? "disabled" : "")}${btn("hide:" + t.id, icon(t.hidden ? "Eye" : "EyeOff"), "round", (t.hidden ? "Show " : "Hide ") + t.name)}</div>`
          : btn(
              "task:" + t.id,
              '<span class="tick">' +
                (completed(x, t) ? icon("Check") : "") +
                "</span><span>" +
                esc(t.name) +
                "</span>",
              "task",
              t.name,
              'aria-pressed="' + completed(x, t) + '"',
            ),
      )
      .join("") +
    (u.editing || !total ? act("taskEdit", "Add task", "Plus") : "") +
    d.goals
      .filter((g) => g.pinned)
      .map((g) =>
        row("pinned", tracks[g.track], g.from + " → " + g.to, "", "Bookmark"),
      )
      .join("") +
    (soon.length
      ? head("Ending soon", act("allEvents", "All events ›")) +
        soon
          .map((r) =>
            row(
              "event:" + r.key,
              r.name,
              r.personal
                ? "Personal"
                : r.kind === "banner"
                  ? r.character + " · Limited board"
                  : r.late
                    ? "Claim rewards"
                    : r.name === "Anomaly Rumble"
                      ? "Check the event shop"
                      : r.status,
              countdown(r.claim),
              "event",
            ),
          )
          .join("")
      : "") +
    btn(
      "resources",
      `<div>${sm("Character Pixels")}<b>${px?.value ?? "Set"}</b> ${px ? (px.estimated ? "estimated" : "entered") : ""}</div><div>${sm("City Stamina")}<b>${city ?? "Set"}</b> ${city != null ? "entered" : d.city ? "new week" : ""}</div>${icon("ChevronRight")}`,
      "resource",
      "Character Pixels and City Stamina",
    ) +
    (d.target
      ? row(
          "pullPlan",
          d.target.name,
          goal ? "Possible by your deadline" : "Review banner deadline",
          goal ? goal.total.pulls + " / " + d.target.count : "",
          "Dices",
        )
      : "") +
    (codes.length
      ? head("Redeem codes") +
        codes
          .map((r) =>
            bar(
              btn(
                "code:" + r.code,
                "<b>" +
                  esc(r.code) +
                  "</b>" +
                  sm(
                    d.used[r.code]
                      ? "Used"
                      : "Until " + stamp(Date.parse(r.end)),
                  ),
                "grow",
              ),
              act("copyCode:" + r.code, "Copy", "Copy"),
              "row",
            ),
          )
          .join("")
      : "")
  );
}
export function bindMeter(x) {
  const canvas = x.$("main canvas");
  if (!canvas) return;
  const { done, total } = progress(x);
  drawMeter(canvas, done / total);
}
export async function homeAction(x, op, key) {
  const { u, d, update, sheet, paint } = x;
  const list = tasks(x),
    t = list.find((v) => v.id === key);
  switch (op) {
    case "routine":
      u.routine = key;
      u.editing = false;
      paint();
      break;
    case "editTasks":
      u.editing = !u.editing;
      paint();
      break;
    case "bird": {
      if (x.reduce()) break;
      const { done, total } = progress(x),
        c = x.$(".bird canvas"),
        start = performance.now();
      function pose(now) {
        if (!c?.isConnected || document.hidden) return;
        const q = Math.min(1, (now - start) / 440);
        drawMeter(
          c,
          done / total,
          1.4 + Math.sin(q * Math.PI) * 0.84,
          Math.sin(q * Math.PI),
        );
        if (q < 1) requestAnimationFrame(pose);
      }
      requestAnimationFrame(pose);
      break;
    }
    case "task": {
      if (!t) break;
      const { done, total } = progress(x),
        k = taskKey(t, x.period);
      await update((n) => {
        if (n.checks[k]) delete n.checks[k];
        else n.checks[k] = true;
      });
      const canvas = x.$(".bird canvas");
      if (canvas && !x.reduce())
        fillMeter(canvas, done / total, progress(x).done / total);
      if (x.d.haptics)
        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      break;
    }
    case "taskEdit":
      sheet(
        t ? "Edit task" : "Add task",
        input("Task", "name", t?.name) +
          (t ? btn("delTask:" + key, "Delete task", "danger") : ""),
        (v) =>
          update((n) => {
            if (t) n.tasks.find((e) => e.id === key).name = v.name;
            else
              n.tasks.push({
                id: newId(),
                name: v.name,
                weekly: u.routine !== "Today",
              });
          }),
      );
      break;
    case "delTask":
      sheet(
        "Delete task?",
        hint(t.name),
        () =>
          update((n) => {
            n.tasks = n.tasks.filter((v) => v.id !== key);
            for (const k in n.checks)
              if (k.endsWith("/" + key)) delete n.checks[k];
          }),
        "Delete",
      );
      break;
    case "hide":
      await update(
        (n) => (n.tasks.find((z) => z.id === key).hidden = !t.hidden),
      );
      break;
    case "up":
    case "down": {
      const other = list[list.indexOf(t) + (op === "up" ? -1 : 1)];
      if (other)
        await update((n) => {
          const a = d.tasks.indexOf(t),
            b = d.tasks.indexOf(other);
          [n.tasks[a], n.tasks[b]] = [n.tasks[b], n.tasks[a]];
        });
      break;
    }
    case "resources": {
      const px = pixels(d.pixels);
      sheet(
        "Resources",
        num("Character Pixels", "value", d.pixels?.value, 0, 99999, 1, false) +
          when("Observed at", "time", d.pixels?.time || Date.now()) +
          hint(
            px
              ? `${px.value} ${px.estimated ? "estimated" : "entered"} · Recorded ${stamp(px.time)}${px.full > Date.now() ? " · Full around " + stamp(px.full) : ""}`
              : "Enter what you see in game. One Pixel regenerates every six minutes up to 240.",
          ) +
          num(
            "City Stamina this week",
            "city",
            d.city?.week === x.period.week ? d.city.value : "",
            0,
            99999,
            1,
            false,
          ) +
          hint(
            "Enter City Stamina again after the weekly reset. Leave a field blank to clear it.",
          ) +
          link(rules.pixelSource, "How regeneration works"),
        (v) =>
          update((n) => {
            const time = +new Date(v.time);
            if (time > Date.now()) throw Error("Enter a time in the past.");
            if (v.value !== "") n.pixels = { value: +v.value, time };
            else delete n.pixels;
            if (v.city !== "")
              n.city = {
                value: +v.city,
                time: Date.now(),
                week: x.period.week,
              };
            else delete n.city;
          }),
      );
      break;
    }
    case "copyCode":
      await x.copy(key);
      break;
    case "code": {
      const code = giftCodes(x.feed).find((c) => c.code === key);
      if (code)
        sheet(
          key,
          hint(
            "Global · Reviewed " +
              code.reviewed +
              " · Expires " +
              stamp(Date.parse(code.end)),
          ) +
            hint(
              "Redeem in game. Marking a code as used leaves your saved balance unchanged.",
            ) +
            link(code.source, "Publisher announcement"),
          () => update((n) => (n.used[key] = !n.used[key])),
          d.used[key] ? "Mark unused" : "Mark used",
        );
      break;
    }
    default:
      return false;
  }
}
