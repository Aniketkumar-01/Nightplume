import bundled from "./data/feed.json";
import {
  FEED_URL,
  validFeed,
  schedule,
  rowState,
  total,
  projection,
} from "./rewards.js";
import "./rewards.css";
import { BackupError, makeBackup, readBackupFile } from "./backup.js";
import { saveBackupFile } from "./backup-file.js";
import { FileDown, FileUp } from "lucide";
import { Clipboard } from "@capacitor/clipboard";
import { Preferences } from "@capacitor/preferences";
import {
  day,
  initial,
  catalog,
  types,
  roster,
  remaining,
  events,
  best,
} from "./model.js";
import { fillMeter } from "./meter.js";
import { poster, portrait, toolArt } from "./artwork.js";
import "./style.css";
import "./dashboard.css";
import "./builds.css";
import gear from "./data/gear.json";
import {
  stats,
  display,
  compare,
  present,
  matches,
  summary as buildSummary,
} from "./builds.js";
import { Columns2, ClipboardList } from "lucide";
import {
  CalendarDays,
  MapPinned,
  SlidersHorizontal,
  Swords,
  ChevronLeft,
  Search,
  Trophy,
  Clock3,
  Gem,
  Award,
  CircleCheck,
  ChevronRight,
  Plus,
  Check,
  Trash2,
  ArrowUpRight,
  Copy,
  X,
  RefreshCw,
  Mail,
  Dices,
  createElement,
  Orbit,
  Sparkles,
  BookOpen,
  Pencil,
  Feather,
  Shield,
  Mountain,
  Star,
} from "lucide";
const preview = import.meta.env.MODE === "preview";
let homeSection = "Today";
const positions = new Map();
history.scrollRestoration = "manual";
let page = "",
  category = "All",
  phase = "Current",
  filters = { scope: "All", order: "High", type: "", search: "" };
let queue = Promise.resolve();
let beforeImport = null;
let backupMessage = "";
const $ = (s) => document.querySelector(s);
const key = "nightplume-v1";
let data = initial(),
  tab = 0,
  today = day();
const tabs = ["Home", "Pulls", "Builds", "Profile"];
const tabsArt = [
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M9 23 22 10 36 23 34 36Q34 40 30 40H26V32Q26 27 22 27Q18 27 18 32V40H14Q10 40 10 36Z" fill="#768198"/>\n<path d="M2 23Q10 18 16 8Q18 4 24 4L31 5Q32 6 30 7L25 10Q31 19 41 23Q43 25 39 26Q22 22 5 27Q0 27 2 23Z" fill="#9ba5b8" stroke="#0b0f19" stroke-width="2.2"/>\n<path d="M12 17Q21 15 29 16L32 19Q21 18 9 21Z" fill="#10131e"/>\n<path d="M35 8Q36 14 41 15Q36 16 35 22Q34 16 29 15Q34 14 35 8Z" fill="#a3adbf"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M9 23 22 10 36 23 34 36Q34 40 30 40H26V32Q26 27 22 27Q18 27 18 32V40H14Q10 40 10 36Z" fill="#9d82f0"/>\n<path d="M2 23Q10 18 16 8Q18 4 24 4L31 5Q32 6 30 7L25 10Q31 19 41 23Q43 25 39 26Q22 22 5 27Q0 27 2 23Z" fill="#cfbdff" stroke="#0b0f19" stroke-width="2.2"/>\n<path d="M12 17Q21 15 29 16L32 19Q21 18 9 21Z" fill="#10131e"/>\n<path d="M35 8Q36 14 41 15Q36 16 35 22Q34 16 29 15Q34 14 35 8Z" fill="#ffcf4b"/></svg>',
  ],
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M29 8A15 15 0 1 0 32 30Q38 24 36 18L29 17 26 13Z" fill="#768198"/>\n<path d="M10 17Q12 11 18 10" stroke="#9ba5b8" fill="none" stroke-width="3.1" stroke-linecap="round"/>\n<path d="M5 27Q20 38 36 26L32 33 36 38Q36 40 33 40H9Q6 40 6 38L10 33Z" fill="#9ba5b8" stroke="#0b0f19" stroke-width="2.2" stroke-linejoin="round"/>\n<path d="M21 12Q22 20 29 21Q22 22 21 30Q20 22 13 21Q20 20 21 12Z" fill="#10131e"/>\n<path d="M33 1Q34 9 41 10Q34 11 33 19Q32 11 25 10Q32 9 33 1Z" fill="#a3adbf"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M29 8A15 15 0 1 0 32 30Q38 24 36 18L29 17 26 13Z" fill="#9d82f0"/>\n<path d="M10 17Q12 11 18 10" stroke="#cfbdff" fill="none" stroke-width="3.1" stroke-linecap="round"/>\n<path d="M5 27Q20 38 36 26L32 33 36 38Q36 40 33 40H9Q6 40 6 38L10 33Z" fill="#cfbdff" stroke="#0b0f19" stroke-width="2.2" stroke-linejoin="round"/>\n<path d="M21 12Q22 20 29 21Q22 22 21 30Q20 22 13 21Q20 20 21 12Z" fill="#10131e"/>\n<path d="M33 1Q34 9 41 10Q34 11 33 19Q32 11 25 10Q32 9 33 1Z" fill="#ffcf4b"/></svg>',
  ],
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><g transform="rotate(-9 21 23)"><path d="M10 5H30Q34 5 34 10V38H10Q4 38 4 32V11Q4 5 10 5Z" fill="#768198"/>\n<path d="M11 30H35V35H11Q6 32.5 11 30Z" fill="#0b0f19"/>\n<path d="M10 9V26" stroke="#9ba5b8" stroke-width="2.5" stroke-linecap="round"/>\n<path d="M23 32H29V42L26 39 23 42Z" fill="#a3adbf"/></g>\n<path d="M17 29 21 20Q20 9 30 6L40 3Q42 18 34 21L30 20 31 23 23 24Z" stroke="#0b0f19" stroke-width="2.2" stroke-linejoin="round" fill="#9ba5b8"/>\n<path d="M17 29 33 11 22 27Z" fill="#0b0f19"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><g transform="rotate(-9 21 23)"><path d="M10 5H30Q34 5 34 10V38H10Q4 38 4 32V11Q4 5 10 5Z" fill="#9d82f0"/>\n<path d="M11 30H35V35H11Q6 32.5 11 30Z" fill="#0b0f19"/>\n<path d="M10 9V26" stroke="#cfbdff" stroke-width="2.5" stroke-linecap="round"/>\n<path d="M23 32H29V42L26 39 23 42Z" fill="#ffcf4b"/></g>\n<path d="M17 29 21 20Q20 9 30 6L40 3Q42 18 34 21L30 20 31 23 23 24Z" stroke="#0b0f19" stroke-width="2.2" stroke-linejoin="round" fill="#cfbdff"/>\n<path d="M17 29 33 11 22 27Z" fill="#0b0f19"/></svg>',
  ],
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M6 32Q3 28 7 20L14 13 31 14Q43 23 36 34Q31 42 17 40L8 39 11 36Z" fill="#768198"/>\n<path d="M11 29Q10 22 22 22Q33 22 33 28Q33 34 22 34Q11 34 11 29Z" fill="#0b0f19"/>\n<path d="M17 27V29M27 27V29" stroke="#9ba5b8" stroke-linecap="round" stroke-width="3.4"/>\n<path d="M19 33 22 32 25 33 22 36Z" fill="#a3adbf"/>\n<path d="M3 18Q8 17 13 7Q15 3 25 3Q27 3 25 6L22 9 31 14Q41 15 40 18Q39 22 22 20Q3 25 3 18Z" fill="#9ba5b8" stroke="#0b0f19" stroke-width="2.2"/>\n<path d="M31 1Q32 7 37 8Q32 9 31 15Q30 9 25 8Q30 7 31 1Z" fill="#a3adbf"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" aria-hidden="true"><path d="M6 32Q3 28 7 20L14 13 31 14Q43 23 36 34Q31 42 17 40L8 39 11 36Z" fill="#9d82f0"/>\n<path d="M11 29Q10 22 22 22Q33 22 33 28Q33 34 22 34Q11 34 11 29Z" fill="#0b0f19"/>\n<path d="M17 27V29M27 27V29" stroke="#cfbdff" stroke-linecap="round" stroke-width="3.4"/>\n<path d="M19 33 22 32 25 33 22 36Z" fill="#ffcf4b"/>\n<path d="M3 18Q8 17 13 7Q15 3 25 3Q27 3 25 6L22 9 31 14Q41 15 40 18Q39 22 22 20Q3 25 3 18Z" fill="#cfbdff" stroke="#0b0f19" stroke-width="2.2"/>\n<path d="M31 1Q32 7 37 8Q32 9 31 15Q30 9 25 8Q30 7 31 1Z" fill="#ffcf4b"/></svg>',
  ],
];
const quickIcon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 36" aria-hidden="true"><rect x="1" y="1" width="46" height="34" rx="17" fill="#b69aff"/><path d="M18 18H30M24 12V24" stroke="#0e0c1a" stroke-width="3.6" stroke-linecap="round"/></svg>';
const icon = (i) => createElement(i).outerHTML;
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const btn = (act, body, cls = "", label = "") =>
  `<button data-a="${act}" class="${cls}" ${label ? 'aria-label="' + label + '"' : ""}>${body}</button>`;
const add = (a, l) => btn(a, icon(Plus), "round", l);
const link = (url, title) =>
  `<a class="row" href="${url}" target="_blank" rel="noopener noreferrer">${title}${icon(ArrowUpRight)}</a>`;
const head = (t, action = "") => `<section><h2>${t}</h2>${action}</section>`;
const meter = (n, max) =>
  `<progress value="${n}" max="${max || 1}"></progress>`;
const empty = (t) => `<p>${t}</p>`;
const dlg = $("dialog");

async function writeLocal(snapshot, previous = beforeImport) {
  const value = JSON.stringify(previous ? { ...snapshot, beforeImport: previous } : snapshot);
  if (preview) {
    sessionStorage.setItem(key, value);
    return;
  }
  // Serialize snapshots. A failed write must not block the next retry.
  const pending = queue.then(() => Preferences.set({ key, value }));
  queue = pending.catch(() => {});
  return pending;
}
function save(refresh = true) {
  writeLocal(data).catch(() => alert("Save failed. Check your device storage."));
  if (refresh) render();
}

async function saveProfile(values) {
  const next = { ...data, ...values };
  await writeLocal(next);
  data = next;
}

// The art is optional. Reserve space before loading and keep the local
// artwork visible when offline, blocked or the publisher changes a URL.
function onlineImage(url, cls, lazy = false) {
  if (!url || data.onlineArt === false || !navigator.onLine) return "";
  return `<img alt="" class="${cls}" src="${url}" referrerpolicy="no-referrer" ${lazy ? 'loading="lazy"' : ""} decoding="async">`;
}
document.addEventListener(
  "load",
  (e) => {
    if (e.target instanceof HTMLImageElement) e.target.classList.add("loaded");
  },
  true,
);

function home() {
  const panel =
    homeSection === "Today"
      ? todayPanel()
      : homeSection === "Events"
        ? eventsPanel()
        : progressPanel();
  return (
    shortcuts() +
    `<article class="feature">
    ${onlineImage(poster, "poster")}
    <div class="copy"><div class="grade"><b>S</b> ${icon(Orbit)} PSYCHE</div>
    <h1>Blackbird</h1>
    ${btn("intel", "View details " + icon(ChevronRight), "intel")}</div>
    </article>
    <div class="homeTabs">${segmented("section", ["Today", "Events", "Progress"], homeSection)}</div>
    <div class="panel">${panel}</div>`
  );
}
function eventsPanel() {
  const current = events(data.calendar).filter((v) => v.end > Date.now());
  return (
    head("Global events", route("calendar", "Calendar")) +
    statusBar() +
    (eventList() || empty("No Global events listed. Check for updates.")) +
    head("My deadlines") +
    (current.map(eventRow).join("") ||
      empty("Add an event or banner to track its deadline here.")) +
    btn("event", icon(Plus) + " Add event", "text") +
    link("https://nte.perfectworld.com/en/", "Official NTE news") +
    link(
      "https://www.icy-veins.com/neverness-to-everness/banners",
      "Banner schedule",
    )
  );
}
function progressPanel() {
  const run = best(data.battles, "Current")[0];
  return (
    summary() +
    rosterSummary() +
    head("Exploration", route("exploration", "View all")) +
    (data.places.length
      ? data.places.slice(0, 3).map(areaRow).join("")
      : btn("place", icon(Plus) + " Add area", "text")) +
    head("Battle records", route("records", "View all")) +
    (run
      ? btn(
          "open:records",
          icon(Trophy) +
            "<span><b>" +
            esc(run.name) +
            "</b><small>Best score this phase</small></span><em>" +
            run.score.toLocaleString() +
            "</em>" +
            icon(ChevronRight),
          "line",
        )
      : empty("Save a run in Records to see your best score."))
  );
}
function todayPanel() {
  const done = data.tasks.filter((t) => t.date === today).length;
  return (
    `    <div class="daily"><div class="info"><h2>Daily tasks</h2><span aria-live="polite"><b>${done}</b> / ${data.tasks.length}</span></div>
    <canvas width="680" height="195" aria-label="${done} of ${data.tasks.length} tasks complete"></canvas></div>
    <div class="tasks">` +
    data.tasks
      .map(
        (t, i) =>
          `<div class="row">${btn("check:" + i, "<i>" + (t.date === today ? icon(Check) : "") + "</i><span>" + esc(t.name) + "</span>", t.date === today ? "todo done" : "todo")}${btn("remove:" + i, icon(Trash2), "quiet", "Delete task")}</div>`,
      )
      .join("") +
    '</div><div class="reset"><span>Resets at midnight</span>' +
    btn("task", icon(Plus) + " Add task", "text") +
    "</div>" +
    calendarSummary() +
    previewIncome() +
    rosterSummary()
  );
}
let feed = bundled,
  patchTab = "This patch",
  scope = "All sources",
  checking = false,
  syncMessage = "";
const feedKey = "nightplume-events-v1";
const labels = {
  official: "Official",
  reported: "Reported",
  estimate: "Estimate",
};
const number = (n) => n.toLocaleString("en-US");
const stamp = (d, withTime = false) =>
  new Date(d).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
const rowsFor = (p) =>
  p ? p.rows.map((r) => rowState(p, r, data.collected)) : [];
const amount = (a, d) =>
  [a ? number(a) + " Annulith" : "", d ? number(d) + " Solid Dice" : ""]
    .filter(Boolean)
    .join(" + ");
const totalText = (t) =>
  number(t.pulls) +
  (t.pulls === 1 ? " pull" : " pulls") +
  (t.remainder ? " + " + t.remainder + " Annulith" : "");
const allRows = () => feed.patches.flatMap(rowsFor);
function statusBar() {
  const stale = Date.now() - Date.parse(feed.checked) > 36 * 3600000;
  return (
    '<div class="feedStatus"><span>' +
    esc(
      syncMessage ||
        (stale ? "Older data · " : "Checked ") + stamp(feed.checked, true),
    ) +
    "</span>" +
    btn("sync", icon(RefreshCw) + (checking ? "Checking" : "Refresh"), "text") +
    "</div>"
  );
}

async function refresh(manual = false) {
  if (checking) return;
  if (!manual && Date.now() - lastCheck < 3600000) return;
  lastCheck = Date.now();
  checking = true;
  if (manual) {
    syncMessage = "Checking for notices…";
    render();
  }
  const control = new AbortController(),
    timer = setTimeout(() => control.abort(), 10000);
  let changed = false;
  try {
    const response = await fetch(FEED_URL, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-cache",
      signal: control.signal,
    });
    if (!response.ok) throw Error();
    const raw = await response.text();
    if (raw.length > 500000) throw Error();
    const fresh = JSON.parse(raw);
    if (
      !validFeed(fresh) ||
      Date.parse(fresh.checked) < Date.parse(feed.checked) ||
      Date.parse(fresh.checked) > Date.now() + 3600000
    )
      throw Error();
    changed = fresh.checked !== feed.checked || !!syncMessage;
    feed = fresh;
    try {
      localStorage.setItem(feedKey, raw);
    } catch {}
    syncMessage = "";
  } catch {
    syncMessage = "Saved schedule · " + stamp(feed.checked);
  } finally {
    clearTimeout(timer);
    checking = false;
    if (
      (manual || changed || syncMessage || page === "calendar" || tab === 1) &&
      !dlg.open &&
      (page === "calendar" || (!page && (tab === 1 || tab === 0)))
    )
      render();
  }
}
let lastCheck = 0;
function rewardRow(r) {
  const counted = r.a || r.d;
  const small = r.done
    ? r.status
    : r.skip
      ? "Skipped"
      : r.ended
        ? "Ended"
        : r.future
          ? "Starts " + stamp(r.start)
          : r.server
            ? "Server time"
            : r.status === "In progress"
              ? "In progress"
              : r.end
                ? "Until " + stamp(Date.parse(r.end) - 1)
                : "Patch reward";
  const amounts = amount(r.a, r.d);
  const reward = counted
    ? (r.earnedA || r.earnedD) && !r.done && !r.skip
      ? "Left · " + amount(r.a - r.earnedA, r.d - r.earnedD)
      : amounts
    : r.id === "stamina-recharge"
      ? "Double rewards"
      : "Amount unknown";
  return btn(
    "reward:" + r.key,
    '<span class="rewardSymbol ' +
      r.tier +
      '">' +
      icon(
        r.done
          ? CircleCheck
          : r.d
            ? Dices
            : r.kind === "mail"
              ? Mail
              : r.kind === "routine"
                ? Clock3
                : Gem,
      ) +
      "</span>" +
      "<span><b>" +
      esc(r.name) +
      "</b><small>" +
      esc(small) +
      " · " +
      labels[r.tier] +
      '</small></span><span class="value">' +
      esc(reward) +
      "</span>" +
      icon(ChevronRight),
    "rewardRow" + (r.done || r.skip ? " finished" : ""),
  );
}
function eventList(limit = Infinity) {
  const rows = allRows()
    .filter((r) => r.kind === "event" && !r.ended)
    .sort(
      (a, b) =>
        Number(a.done || a.skip) - Number(b.done || b.skip) ||
        Number(a.future) - Number(b.future) ||
        Date.parse(a.end) - Date.parse(b.end),
    );
  const visible =
    limit === Infinity ? rows : rows.filter((r) => !r.done && !r.skip);
  return visible.slice(0, limit).map(rewardRow).join("");
}
function detail(r) {
  if (!r) return;
  const value = amount(r.a, r.d);
  const date = r.end
    ? "<p>" +
      stamp(r.start, true) +
      " – " +
      stamp(Date.parse(r.end) - 60000, true) +
      (r.server ? " · Server time" : " · Device time") +
      "</p>"
    : "";
  const details =
    '<div class="rewardDetail"><b>' +
    esc(value || "No pull amount listed") +
    "</b><span>" +
    labels[r.tier] +
    "</span></div>" +
    date +
    (r.note ? empty(esc(r.note)) : "") +
    link(
      r.source,
      r.source.includes("gachafans") ? "Community schedule" : "Global notice",
    ) +
    (r.rewardSource && r.rewardSource !== r.source
      ? link(
          r.rewardSource,
          r.tier === "reported"
            ? "NTE Build · Reward count"
            : "GachaFans · Estimate",
        )
      : "");
  if (r.future)
    return modal(
      esc(r.name),
      details + empty("Progress opens when this event begins."),
      () => {},
      "Close",
    );
  const saveEntry = (v) => {
    (data.collected ??= {})[r.key] = v;
  };
  const form =
    (r.a
      ? num("Annulith collected · up to " + number(r.a), "a", r.earnedA, 0, r.a)
      : "") +
    (r.d
      ? num("Solid Dice collected · up to " + r.d, "d", r.earnedD, 0, r.d)
      : "");
  return modal(
    esc(r.name),
    details +
      '<div class="recordReward">' +
      (form ||
        '<label class="row">Completed<input name="completed" type="checkbox" ' +
          (r.done ? "checked" : "") +
          "></label>") +
      "</div>" +
      (form
        ? btn("full:" + r.key, icon(Check) + " Mark all collected", "text")
        : "") +
      '<label class="row">Skip remaining rewards<input name="skip" type="checkbox" ' +
      (r.skip ? "checked" : "") +
      "></label>" +
      empty("Saved on this device. Claim rewards in NTE first."),
    (v) =>
      saveEntry({
        a: Number(v.a || 0),
        d: Number(v.d || 0),
        skip: !!v.skip,
        done: !!v.completed,
      }),
    "Save progress",
  );
}
function pullCard(t, subtitle) {
  return (
    '<div class="pullCard"><div><span>' +
    esc(subtitle) +
    "</span><div><strong>" +
    number(t.pulls) +
    "</strong> limited pulls</div></div>" +
    '<div class="math"><span>' +
    icon(Gem) +
    number(t.a) +
    " Annulith</span><span>" +
    icon(Dices) +
    number(t.d) +
    " Solid Dice</span></div></div>" +
    '<p class="formula">160 Annulith per pull · ' +
    t.remainder +
    " Annulith left over</p>"
  );
}
function nextPlan(latest) {
  const forecast = projection(latest, data.plansByPatch?.[latest.version]),
    p = forecast.plan;
  const entries = [
    [
      "Daily missions",
      p.days + " days × 60",
      number(p.days * 60) + " Annulith",
    ],
    ["Events", "All event rewards", number(p.events) + " Annulith"],
    [
      "Other sources",
      "Mail, story and challenges",
      number(p.other) + " Annulith",
    ],
    ["Solid Dice", "Logins and shops", number(p.dice) + " dice"],
  ];
  return (
    pullCard(forecast, "Your estimate") +
    empty(
      "The next patch’s rewards haven’t been published here. This plan uses v" +
        latest.version +
        " as a starting point. Adjust it to match what you expect to play.",
    ) +
    head("Assumptions", btn("planIncome", icon(Pencil) + " Edit", "text")) +
    entries
      .map(([title, sub, value]) =>
        btn(
          "planIncome",
          "<span><b>" +
            title +
            "</b><small>" +
            sub +
            "</small></span><em>" +
            value +
            "</em>" +
            icon(ChevronRight),
          "line",
        ),
      )
      .join("") +
    btn("restorePlan", "Reset to v" + latest.version + " estimates", "text") +
    link(latest.source, "Latest Global notice")
  );
}
function pulls() {
  const { current, next, latest } = schedule(feed);
  const p = patchTab === "Next patch" ? next : current;
  const top =
    '<h1 class="plannerTitle">Pull planner</h1>' +
    segmented("patchTab", ["This patch", "Next patch"], patchTab) +
    statusBar();
  if (!p) {
    if (patchTab === "Next patch" && latest) return top + nextPlan(latest);
    return (
      top +
      empty(
        "No matching Global notice yet. Refresh to check for the next update.",
      ) +
      link(
        "https://nte.perfectworld.com/en/article/news/gamenews/index.html",
        "NTE Global news",
      )
    );
  }
  const rows = rowsFor(p).filter((r) =>
    scope === "Official only"
      ? r.tier === "official"
      : scope === "All sources" || r.tier !== "estimate",
  );
  const t = total(rows),
    official = total(rows.filter((r) => r.tier === "official"));
  const group = (title, items) =>
    items.length ? head(title) + items.map(rewardRow).join("") : "";
  return (
    top +
    pullCard(
      t,
      "v" +
        p.version +
        " · " +
        (rows.some((r) => r.tier === "estimate")
          ? "Full patch estimate"
          : scope === "Official only"
            ? "Official amounts"
            : "Published amounts"),
    ) +
    '<div class="estimateSwitch">' +
    segmented(
      "amountScope",
      ["All sources", "No estimates", "Official only"],
      scope,
    ) +
    "</div>" +
    (patchTab === "This patch"
      ? '<div class="incomeProgress"><div><b>' +
        totalText(t.earned) +
        "</b><span>Collected</span></div><div><b>" +
        totalText(t.left) +
        "</b><span>Left incl. upcoming</span></div></div>"
      : "") +
    '<p class="explainer">' +
    (p.title ? esc(p.title) + " · " : "") +
    stamp(p.start) +
    " – " +
    stamp(Date.parse(p.end) - 1) +
    ". " +
    (patchTab === "This patch"
      ? "Tap a source to record rewards. The balance can include missed days."
      : "Amounts may change before launch.") +
    "</p>" +
    group(
      "Events",
      rows.filter((r) => r.kind === "event"),
    ) +
    group(
      "Other rewards",
      rows.filter((r) => r.kind !== "event"),
    ) +
    head("How it’s counted") +
    empty(
      "Official amounts total " +
        (amount(official.a, official.d) || "no confirmed rewards yet") +
        ". Reported amounts come from community checks in the game. Estimates assume full completion. Unknown rewards, paid items, standard dice and Arc keys are excluded.",
    ) +
    link(p.source, "Global update notice") +
    link("https://www.ntebuild.com/pull-count", "NTE Build · Rewards")
  );
}
function previewIncome() {
  const { current } = schedule(feed);
  if (!current) return "";
  const t = total(rowsFor(current));
  return (
    head(
      "Pull planner",
      btn("tab:1", "View details " + icon(ChevronRight), "text"),
    ) +
    btn(
      "tab:1",
      icon(Dices) +
        "<span><b>v" +
        current.version +
        " · " +
        number(t.pulls) +
        " limited pulls</b><small>Full patch estimate</small></span><em>" +
        t.left.pulls +
        " unmarked</em>" +
        icon(ChevronRight),
      "line",
    )
  );
}
function buildForm(p) {
  const picker = (label, key, items) =>
    field(
      label,
      key,
      p[key],
      'maxlength="80" autocomplete="off" list="list-' + key + '"',
    ) +
    '<datalist id="list-' +
    key +
    '">' +
    items
      .map((item) => '<option value="' + esc(item) + '"></option>')
      .join("") +
    "</datalist>";
  return (
    picker("Character", "name", catalog.map((c) => c.name).sort()).replace(
      'maxlength="80"',
      'required pattern=".*[^ ].*" maxlength="60"',
    ) +
    field(
      "Build name (optional)",
      "label",
      p.label,
      'maxlength="36" placeholder="e.g. Boss fights"',
    ) +
    picker("Arc", "arc", Object.values(gear.arcs)) +
    picker("Cartridge", "set", Object.values(gear.sets)) +
    '<div class="statFields">' +
    stats
      .map(([k, label, unit]) =>
        field(
          label + (unit ? " (%)" : ""),
          k,
          p[k],
          'type="number" min="0" max="9999999" step="' +
            (unit ? "0.01" : "1") +
            '" inputmode="' +
            (unit ? "decimal" : "numeric") +
            '" placeholder="—"',
        ),
      )
      .join("") +
    "</div>" +
    '<label>Private notes<textarea name="notes" maxlength="2000">' +
    esc(p.notes || "") +
    "</textarea></label>"
  );
}
function buildCard(p, i) {
  const c = catalog.find((c) => c.name.toLowerCase() === p.name.toLowerCase());
  const known = stats.filter(([k]) => present(p[k]));
  const peers = matches(data.plans, p);
  return (
    '<div class="buildCard"><div class="buildHeading">' +
    (c ? badge(c) : icon(Swords)) +
    "<div><h2>" +
    esc(p.name) +
    "</h2><span>" +
    esc(p.label || "Build " + (i + 1)) +
    "</span></div>" +
    btn("plan:" + i, icon(Pencil) + " Edit", "text") +
    "</div>" +
    (p.arc
      ? '<div class="kit"><small>Arc</small><b>' + esc(p.arc) + "</b></div>"
      : "") +
    (p.set
      ? '<div class="kit"><small>Cartridge</small><b>' +
        esc(p.set) +
        "</b></div>"
      : "") +
    (known.length
      ? '<div class="buildStats">' +
        known
          .map(
            ([k, label, u]) =>
              "<div><small>" +
              label +
              "</small><strong>" +
              display(p[k], u) +
              "</strong></div>",
          )
          .join("") +
        "</div>"
      : "") +
    (p.notes
      ? '<details><summary>Private notes</summary><p class="note">' +
        esc(p.notes) +
        "</p></details>"
      : "") +
    '<div class="buildActions">' +
    btn("variant:" + i, icon(Copy) + " Duplicate", "text") +
    (peers.length
      ? btn("compare:" + i, icon(Columns2) + " Compare", "text")
      : "") +
    btn("copyBuild:" + i, icon(ClipboardList) + " Copy stats", "text") +
    "</div></div>"
  );
}
function builds() {
  const plans = data.plans;
  return (
    '<div class="buildTop"><h1>Builds</h1>' +
    btn("plan", icon(Plus) + " Add build", "primary") +
    "</div>" +
    (plans.length
      ? plans.map(buildCard).join("") +
        empty(
          "Duplicate a build to try different gear. Copy stats leaves out your notes and profile.",
        )
      : '<div class="profileBanner startBuild"><div><h2>Compare your gear</h2><p>Save your current stats, duplicate the build and change the gear to see the difference.</p>' +
        btn(
          "example",
          "See a Blackbird example " + icon(ChevronRight),
          "text",
        ) +
        "</div></div>") +
    rosterSummary() +
    head("Equipment data") +
    empty(
      Object.keys(gear.arcs).length +
        " Arcs and " +
        Object.keys(gear.sets).length +
        " Cartridges · English v" +
        esc(gear.version) +
        ". Type a name or enter your own.",
    ) +
    link("https://docs.neverless.moe/files", "Game files · Neverless") +
    resources()
  );
}
const samples = [
  {
    name: "Blackbird",
    label: "Current",
    arc: "Crime and Punishment",
    set: "Lost Radiance",
    atk: 2280,
    rate: 64.5,
    damage: 186,
    hp: 16420,
    def: 798,
    awaken: 0,
    notes: "Compare CRIT Rate after changing modules.",
  },
  {
    name: "Blackbird",
    label: "New modules",
    arc: "Crime and Punishment",
    set: "Lost Radiance",
    atk: 2210,
    rate: 75.2,
    damage: 172,
    hp: 16420,
    def: 822,
    awaken: 0,
    notes: "",
  },
];
function comparison(index) {
  const example = index === -1,
    plans = example ? samples : data.plans;
  const left = plans[example ? 0 : index],
    peers = matches(plans, left);
  const name = (i) => plans[i].label || "Build " + (i + 1);
  const table = (i) => {
    const right = plans[i];
    const rows = compare(left, right);
    const row = (label, a, b, change = "", tone = "") =>
      '<tr><th scope="row">' +
      label +
      "</th><td>" +
      esc(a) +
      "</td><td>" +
      esc(b) +
      '</td><td class="' +
      tone +
      '">' +
      change +
      "</td></tr>";
    return (
      '<table class="compare"><thead><tr><th>Stat</th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody>' +
      row("Arc", left.arc || "—", right.arc || "—") +
      row("Cartridge", left.set || "—", right.set || "—") +
      rows
        .filter((r) => r.a !== "—" || r.b !== "—")
        .map((r) =>
          row(
            r.key === "awaken" ? "Awaken" : r.label,
            r.a,
            r.b,
            r.change,
            r.delta > 0 ? "gain" : r.delta < 0 ? "loss" : "",
          ),
        )
        .join("") +
      "</tbody></table>" +
      empty(
        rows.some((r) => r.delta !== null)
          ? "pp = percentage points. A dash means a stat is missing."
          : "Enter the same stat in both builds to see the difference.",
      )
    );
  };
  modal(
    esc(left.name),
    (example ? empty("Example builds · sample values") : "") +
      '<p class="variantName">A · ' +
      esc(name(plans.indexOf(left))) +
      "</p>" +
      '<label>B · Compare with<select name="alternate">' +
      peers
        .map(
          (j) =>
            '<option value="' +
            j +
            '">' +
            esc(name(j)) +
            " (#" +
            (j + 1) +
            ")</option>",
        )
        .join("") +
      "</select></label>" +
      '<div id="statTable" aria-live="polite">' +
      table(peers[0]) +
      "</div>",
    () => {},
    "Done",
  );
  dlg.querySelector("select").onchange = (e) => {
    $("#statTable").innerHTML = table(+e.target.value);
  };
}
function guides() {
  return (
    top("Guides") +
    btn(
      "intel",
      onlineImage(poster, "poster") +
        "<span>Blackbird</span><span>Combat guide " +
        icon(ChevronRight) +
        "</span>",
      "feature guide",
    ) +
    head("Character tools") +
    link("https://ntemeta.com/characters/", "Character data · NTE Meta") +
    link("https://neverless.moe/", "Player builds · Neverless") +
    resources() +
    empty("External links open online.")
  );
}
function resources() {
  return (
    head("Resources") +
    link("https://nte.perfectworld.com/en/", "Official NTE news") +
    link(
      "https://www.tajiduo.com/bbs/index.html#/home?id=2",
      "Tajiduo · Chinese community",
    ) +
    link(
      "https://www.icy-veins.com/neverness-to-everness/banners",
      "Banner schedule",
    ) +
    link("https://www.ntebuild.com/pull-count", "NTE Build · Pull rewards")
  );
}
function resetViews() {
  filters = { search: "", scope: "All", order: "High", type: "" };
  phase = "Current";
  category = "All";
  homeSection = "Today";
  scope = "All sources";
  patchTab = "This patch";
  positions.clear();
}

function backupTools() {
  if (preview) return "";
  return (
    head("Backups") +
    '<div class="backupButtons">' +
    btn("exportData", icon(FileDown) + "Export data") +
    btn("importData", icon(FileUp) + "Import data") +
    '</div><input type="file" id="backupInput" accept=".json,application/json" hidden>' +
    '<p id="backupStatus" role="status">' + esc(backupMessage) + "</p>" +
    (beforeImport
      ? '<div class="recovery">' + empty("Your previous data is still on this device.") +
        btn("undoImport", "Undo import", "text") +
        btn("discardRecovery", "Delete previous copy", "text") + "</div>"
      : empty("Keep a file outside Nightplume before reinstalling or switching phones."))
  );
}

function backupSummary(v) {
  const counts = [
    ["Tasks", v.tasks.length],
    ["Builds", v.plans.length],
    ["Characters", Object.keys(v.levels).length],
    ["Events", v.calendar.length],
    ["Rewards", Object.keys(v.collected || {}).length],
    ["Patch plans", Object.keys(v.plansByPatch || {}).length],
    ["Areas", v.places.length],
    ["Runs", v.battles.length],
  ];
  const pulls = v.pools.reduce((n, pool) => n + pool.events.length, 0);
  if (pulls) counts.push(["Pull logs", pulls]);
  return '<dl class="backupSummary">' + counts.map(([label, n]) =>
    "<div><dt>" + label + "</dt><dd>" + n + "</dd></div>").join("") + "</dl>";
}

function exportData() {
  return modal(
    "Export data",
    empty("Save your profile, settings and progress in a JSON file.") +
      backupSummary(data) +
      '<label class="row">Include player UID<input name="uid" type="checkbox"></label>' +
      '<label class="row">Include build and event notes<input name="notes" type="checkbox"></label>' +
      empty("Anyone with the file can read it. Choose a private folder outside the app."),
    async (values) => {
      const file = makeBackup(data, { uid: !!values.uid, notes: !!values.notes });
      backupMessage = await saveBackupFile(file);
    },
    "Save backup",
  );
}

// Commit the replacement and a single recovery snapshot together. There is
// never a point where a parsed file has overwritten only part of the profile.
async function replaceData(next, previous, message) {
  await writeLocal(next, previous);
  data = next;
  beforeImport = previous;
  resetViews();
  backupMessage = message;
}

function previewImport(file) {
  const stamp = new Date(file.exportedAt).toLocaleString();
  const who = file.data.nickname || "Local profile";
  const optional = [
    file.includes.uid ? "UID included" : "UID omitted",
    file.includes.notes ? "Notes included" : "Notes omitted",
  ].join(" · ");
  return modal(
    "Import data?",
    '<div class="backupIdentity"><strong>' + esc(who) + " · " + esc(file.data.region) +
      "</strong>" + empty(esc(stamp)) + "</div>" +
      backupSummary(file.data) + empty(optional) +
      empty("This replaces your profile and progress. Omitted fields will be cleared. You can undo this from Profile.") +
      (beforeImport ? empty("This also replaces the previous undo copy.") : ""),
    () => replaceData(file.data, data, "Backup imported. Your profile is ready."),
    "Replace my data",
  );
}

document.addEventListener("change", async (event) => {
  const input = event.target;
  if (preview || input.id !== "backupInput") return;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  const status = $("#backupStatus");
  status.textContent = "Checking backup…";
  try {
    const backup = await readBackupFile(file);
    if (!input.isConnected || dlg.open) return;
    status.textContent = backupMessage = "";
    previewImport(backup);
  } catch (error) {
    if (!input.isConnected) return;
    status.textContent = backupMessage = error instanceof BackupError
      ? error.message : "Couldn’t read the backup. Your data is unchanged.";
  }
});

function profile() {
  return (
    `<div class="profileBanner">
    ${badge(catalog.find((c) => c.name === data.favorite) || catalog[0])}
    <div><h1>${esc(data.nickname || "My profile")}</h1><span>${esc(data.region)} · ${preview ? "Demo" : "Local profile"}</span></div>
    ${btn("edit", icon(Pencil), "", "Edit profile")}</div>` +
    summary() +
    shortcuts() +
    head("Player ID", btn("edit", data.uid ? "Edit" : "Add UID", "text")) +
    (data.uid
      ? "<small>" +
        esc(data.region) +
        '</small><div class="row">' +
        esc(data.uid) +
        btn("copy", icon(Copy), "quiet", "Copy UID") +
        "</div>"
      : empty("Save a UID and region for quick access.")) +
    backupTools() +
    head("Find a player") +
    empty(
      "Copy your UID and paste it on Neverless to see public builds, vehicles and property. In-app sync is unavailable.",
    ) +
    link("https://neverless.moe/", "Open Neverless") +
    head("Appearance") +
    '<label class="row">Online artwork<input name="onlineArt" type="checkbox" ' +
    (data.onlineArt !== false ? "checked" : "") +
    "></label>" +
    empty(
      "Loads original portraits from NTE’s website. Turn this off to use only local artwork.",
    ) +
    head("About Nightplume") +
    empty(
      "Nightplume is an unofficial fan app for Neverness to Everness. It is not affiliated with or endorsed by Hotta Studio, Perfect World or Neverless.",
    ) +
    empty(
      preview
        ? "Sample data stays in this tab. Use a sample UID."
        : "Your profile opens automatically on this device, even offline. No sign-in needed.",
    ) +
    empty(
      "Nightplume checks its public Global calendar on GitHub without sending your progress or UID.",
    ) +
    link("https://ntemeta.com/characters/", "Character data · NTE Meta") +
    btn("reset", preview ? "Reset demo" : "Clear local data", "danger")
  );
}
function render() {
  $("main").innerHTML =
    (page
      ? ""
      : `<header><span class="brand"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><path fill="#c1acff" d="M11 89Q24 61 18 49L30 51 19 41Q21 29 41 25L32 35Q63 24 89 9Q88 41 70 52L81 49Q74 68 51 70L60 62Q37 66 11 89Z"/><path fill="#14132b" d="M13 86Q29 52 44 42Q55 34 79 31Q66 57 30 61Z"/><path fill="#ffd35b" d="M26 57Q43 35 74 35Q61 58 26 57Z"/><path fill="#151224" d="M51 38 57 44 50 54 44 47Z"/><path fill="#f9edff" d="M32 35Q62 24 89 9L74 23 36 36Z"/><path fill="#ffda70" d="M22 10Q23 20 32 22Q23 23 22 34Q21 23 12 22Q21 21 22 10Z"/></svg>NIGHTPLUME</span>
    <small>Unofficial NTE companion</small>
    <span class='demo'>${preview ? "Demo" : "Local"}</span></header>`) +
    (page ? subpages[page] : [home, pulls, builds, profile][tab])();
  const canvas = $(".daily canvas");
  if (canvas) {
    const fraction =
      data.tasks.filter((t) => t.date === today).length /
      (data.tasks.length || 1);
    fillMeter(canvas, fraction, fraction);
  }
  const navigation = $("nav");
  navigation.setAttribute("aria-label", "Main");
  const controls = tabs.map((label, i) =>
    btn(
      "tab:" + i,
      tabsArt[i][Number(i === tab)] + "<span>" + label + "</span>",
      i === tab ? "current" : "",
      label,
    ),
  );
  controls.splice(
    2,
    0,
    btn("quick", quickIcon + "<span>Add</span>", "quick", "Add"),
  );
  navigation.innerHTML = controls.join("");
  navigation.querySelector(".current").setAttribute("aria-current", "page");
  navigation.querySelector(".quick").setAttribute("aria-haspopup", "dialog");
  navigation
    .querySelectorAll("button")
    .forEach((b) => (b.title = b.getAttribute("aria-label")));
  document
    .querySelectorAll(".todo")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.classList.contains("done")),
    );
}
const field = (
  title,
  name,
  value = "",
  attrs = 'required maxlength="60" pattern=".*[^ ].*"',
) =>
  `<label>${title}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
function modal(title, body, fn, submit = "Save", extra = "") {
  const quick = dlg.className === "quickMenu" && dlg.open;
  dlg.className = "sheet";
  dlg.scrollTop = 0;
  dlg.setAttribute("aria-label", title);
  dlg.innerHTML =
    "<form><section><h2>" +
    title +
    '</h2><button type="button" data-a="close" aria-label="Close">' +
    icon(X) +
    "</button></section>" +
    body +
    '<button class="primary">' +
    submit +
    "</button>" +
    extra +
    "</form>";
  const form = dlg.querySelector("form");
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (form.hasAttribute("aria-busy")) return;
    const values = Object.fromEntries(new FormData(e.target));
    for (const k in values) values[k] = values[k].trim();
    if ("name" in values && !values.name) {
      const el = e.target.elements.namedItem("name");
      el.setCustomValidity("Enter a name");
      el.reportValidity();
      el.oninput = () => el.setCustomValidity("");
      return;
    }
    const result = fn(values);
    // Async editors commit their own snapshot before showing the new values.
    if (result instanceof Promise) {
      form.setAttribute("aria-busy", "true");
      for (const control of form.elements) control.disabled = true;
      try {
        await result;
      } catch (reason) {
        let error = form.querySelector('[role="alert"]');
        if (!error) {
          error = document.createElement("p");
          error.setAttribute("role", "alert");
          form.querySelector(".primary").before(error);
        }
        error.textContent = reason instanceof BackupError
          ? reason.message
          : "Couldn’t save on this device. Check your storage and try again.";
        return;
      } finally {
        form.removeAttribute("aria-busy");
        for (const control of form.elements) control.disabled = false;
      }
      if (form.isConnected) dlg.close();
      return render();
    }
    if (quick) {
      if (title === "Daily task") {
        homeSection = "Today";
        positions.set("Today", 0);
      }
      if (title === "Add event") {
        category = "All";
        if (page !== "calendar") openPage("calendar");
      } else go({ "Daily task": 0, "Add build": 2 }[title] ?? tab);
      window.scrollTo(0, 0);
    }
    dlg.close();
    save();
  };
  if (!dlg.open) dlg.showModal();
  else dlg.querySelector("input,select,textarea")?.focus();
}
function rootKey() {
  return tab === 0 ? homeSection : tabs[tab];
}
function remember() {
  positions.set(page || rootKey(), window.scrollY);
}
function displayRoute(direction, y = 0) {
  render();
  window.scrollTo(0, y);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("main").animate(
      [
        { opacity: 0.75, translate: direction + "px 0" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 190, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }
}
function go(n) {
  const oldTab = tab;
  const same = !page && n === tab;
  remember();
  if (page) {
    // Consume the detail entry so Android Back cannot reopen a stale tab.
    pendingTab = n;
    history.back();
    return;
  }
  page = "";
  tab = n;
  history.replaceState({ tab }, "");
  displayRoute(Math.sign(n - oldTab) * 12, same ? 0 : positions.get(rootKey()));
}
let pendingTab = null;
dlg.addEventListener("cancel", (e) => {
  if (dlg.querySelector("form[aria-busy]")) e.preventDefault();
});
dlg.addEventListener("click", (e) => {
  if (e.target !== dlg || dlg.querySelector("form[aria-busy]")) return;
  const r = dlg.getBoundingClientRect();
  if (
    e.clientY < r.top ||
    e.clientY > r.bottom ||
    e.clientX < r.left ||
    e.clientX > r.right
  )
    dlg.close();
});
document.addEventListener("click", async (e) => {
  const action = e.target.closest("[data-a]")?.dataset.a;
  if (!action) return;
  e.preventDefault();
  const [op, arg] = action.split(":"),
    i = Number(arg);
  switch (op) {
    case "planner":
      dlg.close();
      patchTab = "This patch";
      return go(1);
    case "patchTab":
      patchTab = arg;
      return render();
    case "amountScope":
      scope = arg;
      return render();
    case "sync":
      return refresh(true);
    case "reward":
      return detail(allRows().find((r) => r.key === arg));
    case "full": {
      const r = allRows().find((row) => row.key === arg);
      if (!r || r.future) return;
      (data.collected ??= {})[arg] = { a: r.a, d: r.d, done: true };
      dlg.close();
      return save();
    }
    case "planIncome": {
      const latest = schedule(feed).latest;
      if (!latest) return;
      const { plan } = projection(latest, data.plansByPatch?.[latest.version]);
      return modal(
        "Edit estimate",
        num("Daily missions · days at 60", "days", plan.days, 0, 90) +
          num("Event Annulith", "events", plan.events, 0, 999999) +
          num("Other Annulith", "other", plan.other, 0, 999999) +
          num("Solid Dice", "dice", plan.dice, 0, 9999),
        (v) => {
          (data.plansByPatch ??= {})[latest.version] = {
            days: +v.days,
            events: +v.events,
            other: +v.other,
            dice: +v.dice,
          };
        },
        "Save estimate",
      );
    }
    case "restorePlan": {
      const latest = schedule(feed).latest;
      if (latest && data.plansByPatch) delete data.plansByPatch[latest.version];
      return save();
    }
    case "open":
      if (
        arg === "characters" &&
        filters.scope === "Mine" &&
        !Object.keys(data.levels).length
      )
        filters.scope = "All";
      return openPage(arg);
    case "mine":
      filters = { search: "", scope: "Mine", order: "High", type: "" };
      return openPage("characters");
    case "back":
      if (history.state?.page === page) return history.back();
      return go(tab);
    case "section": {
      if (arg === homeSection) return;
      remember();
      const y = scrollY;
      const top = $(".feature").getBoundingClientRect().bottom + y;
      homeSection = arg;
      render();
      window.scrollTo(0, positions.get(rootKey()) ?? Math.min(y, top));
      return;
    }
    case "scope":
      filters.scope = arg;
      return render();
    case "category":
      category = arg;
      return render();
    case "phase":
      phase = arg;
      return render();
    case "filters": {
      return modal(
        "Filter characters",
        select(
          "type",
          "Esper type",
          ["", ...Object.keys(types)],
          filters.type,
        ) +
          select("rank", "Rank", ["", "S", "A"], filters.rank || "").replace(
            "All types",
            "All ranks",
          ) +
          select("order", "Sort by", ["High", "Low", "Name"], filters.order)
            .replace(">High<", ">Highest level<")
            .replace(">Low<", ">Lowest level<"),
        (v) => Object.assign(filters, v),
        "Apply filters",
        btn("resetOptions", "Reset", "text"),
      );
    }
    case "resetOptions":
      for (const [k, v] of Object.entries({
        type: "",
        rank: "",
        order: "High",
      }))
        dlg.querySelector('[name="' + k + '"]').value = v;
      return;
    case "clearFilters":
      filters = { scope: "All", search: "", order: "High", type: "" };
      return render();
    case "char": {
      const c = catalog[i],
        level = data.levels[c.name];
      const j = data.plans.findIndex(
        (v) => v.name.toLowerCase() === c.name.toLowerCase(),
      );
      return modal(
        c.name,
        '<div class="who">' +
          badge(c) +
          c.rank +
          "-class · " +
          c.type +
          "</div>" +
          num("Character level", "level", level || 1, 1, 999) +
          (j >= 0
            ? '<p class="note">' +
              esc(data.plans[j].arc) +
              "<br>" +
              esc(data.plans[j].notes) +
              "</p>"
            : ""),
        (v) => (data.levels[c.name] = +v.level),
        "Save level",
        btn(
          "plan:" + (j >= 0 ? j : "new-" + i),
          j >= 0 ? "Edit build" : "Add build",
          "text",
        ) +
          (level
            ? btn("untrack:" + i, "Remove from My characters", "danger")
            : ""),
      );
    }
    case "untrack":
      return modal(
        "Remove character?",
        empty("This removes the saved level. Build notes stay in Builds."),
        () => delete data.levels[catalog[i].name],
        "Remove",
      );
    case "details": {
      const v = data.calendar[i];
      if (!v) return;
      return modal(
        v.kind === "Banners" ? "Banner details" : "Event details",
        '<div class="deadline">' +
          icon(v.kind === "Banners" ? Gem : CalendarDays) +
          "<h3>" +
          esc(v.name) +
          '</h3><em data-end="' +
          v.end +
          '">' +
          remaining(v.end) +
          "</em></div>" +
          head("Ends at") +
          "<p>" +
          new Date(v.end).toLocaleString(undefined, {
            dateStyle: "long",
            timeStyle: "short",
          }) +
          " · Device time</p>" +
          (v.notes ? '<p class="note">' + esc(v.notes) + "</p>" : "") +
          btn(
            "event:" + i,
            icon(Pencil) +
              " Edit " +
              (v.kind === "Banners" ? "banner" : "event"),
            "text",
          ),
        () => {},
        "Done",
      );
    }
    case "event": {
      const v = data.calendar[i] || {};
      return entry(
        "calendar",
        i,
        "event",
        field("Name", "name", v.name) +
          select(
            "kind",
            "Category",
            ["Events", "Banners"],
            v.kind || (category === "Banners" ? "Banners" : "Events"),
          ) +
          field(
            "Ends at · device time",
            "date",
            dateInput(v.end ?? Date.now() + 86400000),
            'type="datetime-local" required',
          ) +
          '<label>Notes or rewards (optional)<textarea name="notes" maxlength="800">' +
          esc(v.notes || "") +
          "</textarea></label>",
        (v) => {
          if (category !== "All") category = v.kind;
          return {
            name: v.name,
            notes: v.notes,
            kind: v.kind,
            end: new Date(v.date).getTime(),
          };
        },
      );
    }
    case "place": {
      const v = data.places[i] || {};
      return entry(
        "places",
        i,
        "area",
        field("Area", "name", v.name) +
          num("Exploration (%)", "percent", v.percent ?? 0, 0, 100),
        (v) => ({ ...v, percent: +v.percent }),
      );
    }
    case "run": {
      const v = data.battles[i] || {};
      return entry(
        "battles",
        i,
        "run",
        field("Challenge", "name", v.name) +
          num("Score", "score", v.score ?? "", 0, 999999999999) +
          num("Time (seconds)", "seconds", v.seconds ?? "", 1, 99999),
        (v) => ({ ...v, phase, score: +v.score, seconds: +v.seconds }),
      );
    }
    case "delete": {
      const [list, j] = arg.split("-");
      return modal(
        "Delete entry?",
        empty(esc(data[list][+j].name)),
        () => data[list].splice(+j, 1),
        "Delete",
      );
    }
    case "nextPhase":
      return modal(
        "Start next phase?",
        empty(
          "Current runs will move to Previous. Any older runs in Previous will be permanently removed.",
        ),
        () => {
          data.battles = data.battles
            .filter((r) => r.phase === "Current")
            .map((r) => ({ ...r, phase: "Previous" }));
        },
        "Start next phase",
      );

    case "quick":
      dlg.className = "quickMenu";
      dlg.setAttribute("aria-label", "Add");
      dlg.innerHTML =
        "<section><h2>Add</h2>" +
        btn("close", icon(X), "", "Close") +
        "</section>" +
        [
          ["task", "Add task", 0],
          ["planner", "Plan pulls", 1],
          ["plan", "Add build", 2],
          ["event", "Add event", 1],
        ]
          .map(([act, label, i]) =>
            btn(
              act,
              (act === "event" ? icon(CalendarDays) : tabsArt[i][1]) +
                "<span>" +
                label +
                "</span>" +
                icon(ChevronRight),
              "menuitem",
            ),
          )
          .join("");
      dlg.showModal();
      return;
    case "intel":
      return modal(
        "Blackbird",
        "<small>S-Class &nbsp; / &nbsp; Psyche &nbsp; / &nbsp; Gas</small>" +
          empty(
            "The diviner of the Witch’s House can read others’ fates, but her own remains a mystery.",
          ) +
          head("Combat") +
          empty(
            "Use Netherplume Rite to mark a target, then switch to an ally for coordinated attacks. Build Malice before transforming into the Witch of Deliverance.",
          ) +
          link(
            "https://nte.perfectworld.com/en/main.html?nav=2&role=21",
            "Official NTE character list",
          ) +
          link(
            "https://nte.perfectworld.com/public/m/images/main260930/role-poster-heiyu.png",
            "Original character artwork",
          ) +
          empty(
            "Independent fan concept. Character artwork belongs to its respective owners.",
          ),
        () => {},
        "Close",
      );
    case "tab":
      return go(i);
    case "close":
      return dlg.close();
    case "task":
      return modal("Daily task", field("Task", "name"), (v) => {
        if (v.name) data.tasks.push(v);
      });
    case "check": {
      let t = data.tasks[i];
      const from =
        data.tasks.filter((t) => t.date === today).length / data.tasks.length;
      t.date = t.date === today ? "" : today;
      const task = e.target.closest("button");
      task.classList.toggle("done", !!t.date);
      task.setAttribute("aria-pressed", String(!!t.date));
      task.querySelector("i").innerHTML = t.date ? icon(Check) : "";
      const done = data.tasks.filter((v) => v.date === today).length;
      $(".daily b").textContent = done;
      const canvas = $(".daily canvas");
      canvas.setAttribute(
        "aria-label",
        done + " of " + data.tasks.length + " tasks complete",
      );
      fillMeter(canvas, from, done / data.tasks.length);
      return save(false);
    }
    case "remove":
      return modal(
        "Remove task?",
        empty(esc(data.tasks[i].name)),
        () => data.tasks.splice(i, 1),
        "Remove",
      );
    case "compare":
      return comparison(i);
    case "example":
      return comparison(-1);
    case "copyBuild": {
      const text = buildSummary(data.plans[i]),
        button = e.target.closest("button");
      try {
        if (preview) await navigator.clipboard.writeText(text);
        else await Clipboard.write({ string: text });
        const prev = button.innerHTML;
        button.innerHTML = icon(Check) + " Copied";
        setTimeout(() => {
          button.innerHTML = prev;
        }, 1800);
      } catch {
        modal(
          "Copy stats",
          "<textarea readonly>" + esc(text) + "</textarea>",
          () => {},
          "Done",
        );
      }
      return;
    }
    case "variant":
    case "plan": {
      const preset = arg?.startsWith("new-"),
        duplicate = op === "variant";
      const old = data.plans[i];
      const plan = preset
        ? { name: catalog[Number(arg.slice(4))].name }
        : duplicate
          ? {
              ...old,
              label: (old.label || "Build " + (i + 1)).slice(0, 29) + " copy",
            }
          : old || {};
      const editing = !!arg && !preset && !duplicate;
      return modal(
        editing ? "Edit build" : duplicate ? "Duplicate build" : "Add build",
        buildForm(plan),
        (v) => {
          if (v.name) data.plans[editing ? i : data.plans.length] = v;
        },
        "Save build",
        editing ? btn("drop:" + i, "Delete build", "danger") : "",
      );
    }
    case "drop":
      return modal(
        "Delete build?",
        empty(esc(data.plans[i].name)),
        () => data.plans.splice(i, 1),
        "Delete",
      );
    case "exportData":
      if (!preview) exportData();
      return;
    case "importData":
      if (!preview) $("#backupInput").click();
      return;
    case "undoImport":
      if (!beforeImport) return;
      return modal(
        "Undo import?",
        backupSummary(beforeImport) +
          empty("Restore the data from before your last import? Changes since then will be lost."),
        () => replaceData(beforeImport, null, "Your previous data was restored."),
        "Restore previous data",
      );
    case "discardRecovery":
      if (!beforeImport) return;
      return modal(
        "Delete previous copy?",
        empty("Keep your current data and remove the undo copy from this device. Backup files you saved separately will stay untouched."),
        () => replaceData(data, null, "Previous copy deleted."),
        "Delete previous copy",
      );
    case "edit":
      return modal(
        "Edit profile",
        field("Display name", "nickname", data.nickname, 'maxlength="24"') +
          select(
            "favorite",
            "Profile character",
            catalog.map((c) => c.name),
            data.favorite || "Blackbird",
          ) +
          field(
            "Player UID",
            "uid",
            data.uid,
            'inputmode="numeric" pattern="[0-9]{1,24}" maxlength="24"',
          ) +
          '<label>Server<select name="region">' +
          ["Asia", "Southeast Asia", "America", "Europe"]
            .map(
              (r) =>
                "<option " +
                (r === data.region ? "selected" : "") +
                ">" +
                r +
                "</option>",
            )
            .join("") +
          "</select></label>",
        saveProfile,
      );
    case "copy":
      try {
        if (preview) await navigator.clipboard.writeText(data.uid);
        else await Clipboard.write({ string: data.uid });
        e.target.closest("button").textContent = "Copied";
      } catch {
        prompt("Copy your UID", data.uid);
      }
      return;
    case "reset":
      return modal(
        preview ? "Reset this demo?" : "Clear all local data?",
        empty(
          preview
            ? "Restore the original sample entries in this browser tab?"
            : "This deletes your profile, progress, builds and any undo copy on this device. Files you exported are kept.",
        ),
        () => {
          const onlineArt = data.onlineArt;
          if (!preview) return replaceData({ ...initial(), onlineArt }, null, "Local data cleared.");
          data = initial();
          data.onlineArt = onlineArt;
          resetViews();
          if (preview) demo();
        },
        "Erase",
      );
  }
  save();
});

const subpages = { characters, calendar, exploration, records, guides };
const route = (id, title) =>
  btn("open:" + id, title + " " + icon(ChevronRight), "text");
const top = (title) =>
  '<div class="sub">' +
  btn("back", icon(ChevronLeft), "", "Back") +
  "<h1>" +
  title +
  "</h1></div>";
function openPage(id) {
  if (dlg.open) dlg.close();
  remember();
  if (page) history.replaceState({ page: id, tab }, "");
  else {
    history.replaceState({ tab }, "");
    history.pushState({ page: id, tab }, "");
  }
  page = id;
  displayRoute(24);
}
addEventListener("popstate", (e) => {
  if (dlg.open) dlg.close();
  remember();
  page = e.state?.page || "";
  tab = pendingTab ?? e.state?.tab ?? tab;
  if (pendingTab !== null) history.replaceState({ tab }, "");
  pendingTab = null;
  displayRoute(page ? 24 : -18, positions.get(page || rootKey()));
});
function summary() {
  const counts = [
    Object.keys(data.levels).length,
    total(rowsFor(schedule(feed).current)).pulls,
    data.plans.length,
  ];
  return (
    '<div class="summary">' +
    ["Characters", "Est. pulls", "Builds"]
      .map((name, i) =>
        btn(
          [counts[0] ? "mine" : "open:characters", "tab:1", "tab:2"][i],
          "<b>" + counts[i] + "</b>" + name,
        ),
      )
      .join("") +
    "</div>"
  );
}
function shortcuts() {
  return (
    '<div class="tools">' +
    [
      ["characters", "Characters"],
      ["calendar", "Calendar"],
      ["exploration", "Exploration"],
      ["records", "Records"],
      ["guides", "Guides"],
    ]
      .map(([id, name]) =>
        btn("open:" + id, toolArt(id) + "<span>" + name + "</span>"),
      )
      .join("") +
    "</div>"
  );
}
function segmented(op, opts, current) {
  return (
    '<div class="segments">' +
    opts
      .map(
        (v) =>
          '<button data-a="' +
          op +
          ":" +
          v +
          '" aria-pressed="' +
          (v === current) +
          '">' +
          v +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function select(name, title, opts, cur) {
  return (
    "<label>" +
    title +
    '<select name="' +
    name +
    '">' +
    opts
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (v === cur ? "selected" : "") +
          ">" +
          (v || "All types") +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
const palette = [
  "#c4a5ff",
  "#ff9ba7",
  "#74dfcb",
  "#ffb680",
  "#87caff",
  "#ffdb75",
];
const symbols = [
  '<path d="M4 24Q24 3 44 24Q24 45 4 24Z"/><path d="M24 14Q25 23 32 24Q25 25 24 34Q23 25 16 24Q23 23 24 14" fill="currentColor"/><path d="M13 12 10 8M24 9V4M35 12 38 8"/>',
  '<path d="M5 36Q6 12 30 7L22 17 43 12Q40 38 17 41L25 30Z"/><path d="m17 27 14-6-14 6Z"/>',
  '<path d="M24 39Q5 35 6 15Q22 15 24 32Q26 15 42 15Q43 35 24 39ZM16 13 24 4 32 13M24 31V18"/>',
  '<path d="m4 23 20-18 20 18-20 20ZM13 23l11-9 11 9-11 10ZM24 4v10M24 33v10"/>',
  '<circle cx="24" cy="24" r="13"/><ellipse cx="24" cy="24" rx="23" ry="6" transform="rotate(-32 24 24)"/><path d="M35 5v7M31 8h8"/>',
  '<path d="M27 4 8 27h13l-2 17 21-25H26Z"/><path d="M8 15h6M34 33h6"/>',
];
function badge(c) {
  const i = Object.keys(types).indexOf(c.type);
  return (
    '<span class="sigil" style="--accent:' +
    palette[i] +
    '"><svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6">' +
    symbols[i] +
    "</svg>" +
    onlineImage(portrait(c.name), "portrait", true) +
    "</span>"
  );
}
function rosterSummary() {
  const mine = roster(data.levels, { scope: "Mine" }).slice(0, 4);
  return (
    head("My characters", route("characters", "View all")) +
    (mine.length
      ? '<div class="mini">' +
        mine
          .map((c) => btn("char:" + catalog.indexOf(c), badge(c) + c.name))
          .join("") +
        "</div>"
      : empty("Open the roster and save a level to track a character here."))
  );
}
function characterGrid() {
  const rows = roster(data.levels, filters);
  return (
    '<p class="meta">' +
    rows.length +
    " of " +
    catalog.length +
    " characters</p>" +
    (rows.length
      ? '<div class="grid">' +
        rows
          .map((c) =>
            btn(
              "char:" + catalog.indexOf(c),
              '<span class="rank ' +
                c.rank +
                '">' +
                c.rank +
                "</span>" +
                badge(c) +
                "<b>" +
                c.name +
                "</b><span>" +
                (data.levels[c.name]
                  ? "Lv. " + data.levels[c.name] + " · "
                  : "") +
                c.type +
                "</span>",
            ),
          )
          .join("") +
        "</div>"
      : empty("No matches. Try All or clear the search and type filter.") +
        btn("clearFilters", "Clear filters", "text"))
  );
}
function characters() {
  return (
    top("Characters") +
    segmented("scope", ["All", "Mine"], filters.scope) +
    '<div class="search">' +
    icon(Search) +
    '<input type="search" name="search" aria-label="Search characters" placeholder="Search characters" value="' +
    esc(filters.search) +
    '"></div>' +
    btn(
      "filters",
      icon(SlidersHorizontal) +
        " Filters" +
        (filters.type || filters.rank || filters.order !== "High"
          ? " · " +
            [
              filters.type,
              filters.rank,
              filters.order === "Low"
                ? "Level ↑"
                : filters.order === "Name"
                  ? "A–Z"
                  : "",
            ]
              .filter(Boolean)
              .join(" / ")
          : ""),
      "text filter",
    ) +
    '<div id="grid">' +
    characterGrid() +
    "</div>"
  );
}
document.addEventListener("input", (e) => {
  const k = e.target.name;
  if (k === "onlineArt") {
    data.onlineArt = e.target.checked;
    return save();
  }
  if (
    !dlg.open &&
    page === "characters" &&
    ["search", "type", "order"].includes(k)
  ) {
    filters[k] = e.target.value;
    $("#grid").innerHTML = characterGrid();
  }
});
function eventRow(v) {
  const when = new Date(v.end).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return btn(
    "details:" + v.i,
    icon(v.kind === "Banners" ? Gem : CalendarDays) +
      "<span><b>" +
      esc(v.name) +
      "</b><small>" +
      when +
      " · " +
      v.kind +
      '</small></span><em data-end="' +
      v.end +
      '">' +
      remaining(v.end) +
      "</em>" +
      icon(ChevronRight),
    "line",
  );
}
function calendarSummary() {
  const active = events(data.calendar)
    .filter((v) => v.end > Date.now())
    .slice(0, 2);
  return (
    head("Event calendar", route("calendar", "View all")) +
    (active.length
      ? active.map(eventRow).join("")
      : eventList(2) || btn("event", icon(Plus) + " Add a deadline", "text"))
  );
}
function calendar() {
  const rows = events(data.calendar, category);
  return (
    top("Calendar") +
    segmented("category", ["All", "Events", "Banners"], category) +
    (category === "Banners"
      ? ""
      : head("Global events") +
        statusBar() +
        (eventList() || empty("No published events in this period."))) +
    head("My deadlines", btn("event", icon(Plus) + " Add event", "text")) +
    (rows.length
      ? rows.map(eventRow).join("")
      : empty(
          "No deadlines here yet. Add an event or banner to see the time left.",
        )) +
    empty(
      preview
        ? "These sample deadlines use your device time."
        : "Dates come from your entries and use your device time.",
    ) +
    link("https://nte.perfectworld.com/en/", "Official NTE news") +
    link(
      "https://www.icy-veins.com/neverness-to-everness/banners",
      "Banner schedule",
    )
  );
}
function areaRow(v, i) {
  return btn(
    "place:" + i,
    icon(MapPinned) +
      "<span><b>" +
      esc(v.name) +
      "</b>" +
      meter(v.percent, 100) +
      "</span><em>" +
      v.percent +
      "%</em>" +
      icon(Pencil),
    "line",
  );
}
function exploration() {
  return (
    top("Exploration") +
    head("Areas", btn("place", icon(Plus) + " Add area", "text")) +
    (data.places.length
      ? data.places.map(areaRow).join("")
      : empty(
          "Add an area and the exploration percentage shown in your game.",
        )) +
    empty("Tap an area to update its progress.")
  );
}
function records() {
  const rows = best(data.battles, phase);
  return (
    top("Battle records") +
    segmented("phase", ["Current", "Previous"], phase) +
    (rows.length
      ? '<div class="best">' +
        icon(Trophy) +
        "<div>Best score<b>" +
        rows[0].score.toLocaleString() +
        "</b></div><span>" +
        rows.length +
        (rows.length === 1 ? " run" : " runs") +
        "</span></div>"
      : "") +
    head("Runs", btn("run", icon(Plus) + " Add run", "text")) +
    (rows.length
      ? rows
          .map((v, i) =>
            btn(
              "run:" + data.battles.indexOf(v),
              icon(i ? Swords : Trophy) +
                "<span><b>" +
                esc(v.name) +
                "</b><small>" +
                v.seconds +
                " seconds</small></span><em>" +
                v.score.toLocaleString() +
                "</em>" +
                icon(ChevronRight),
              "line",
            ),
          )
          .join("")
      : empty(
          "No runs in this phase. Save your score and clear time after a challenge.",
        )) +
    empty(
      "Highest score first. For equal scores, the faster run comes first.",
    ) +
    (phase === "Current" && rows.length
      ? btn("nextPhase", "Start next phase", "text")
      : "")
  );
}
function dateInput(time) {
  const d = new Date(time);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
const num = (title, k, val, min, max) =>
  field(
    title,
    k,
    val,
    'type="number" inputmode="numeric" min="' +
      min +
      '" max="' +
      max +
      '" required',
  );
function entry(collection, index, title, body, convert) {
  const list = data[collection],
    edit = !!list[index];
  modal(
    (edit ? "Edit " : "Add ") + title,
    body,
    (v) => {
      list[edit ? index : list.length] = convert(v);
    },
    "Save",
    edit
      ? btn("delete:" + collection + "-" + index, "Delete " + title, "danger")
      : "",
  );
}
function demo() {
  data.tasks[0].date = today;
  data.levels = {
    Blackbird: 80,
    Daffodill: 75,
    Nanally: 66,
    Mint: 60,
    Sakiri: 55,
    Zero: 42,
    Haniel: 40,
    Skia: 25,
  };
  data.plans = [
    ...samples.map((p) => ({ ...p })),
    { name: "Daffodill", arc: "", notes: "Test a faster break rotation." },
  ];
  data.calendar = [
    { name: "Weekly challenge", end: Date.now() + 145800000, kind: "Events" },
    {
      name: "Limited character banner",
      kind: "Banners",
      end: Date.now() + 545400000,
    },
  ];
  data.places = [
    { name: "City center", percent: 83 },
    { name: "Waterfront", percent: 46 },
  ];
  data.battles = [
    { name: "Beyond the Rails", phase: "Current", score: 32180, seconds: 109 },
    { name: "Beyond the Rails", phase: "Previous", score: 28420, seconds: 121 },
  ];
}
async function start() {
  history.replaceState({ tab }, "");
  if (preview) {
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) data = JSON.parse(saved);
      else demo();
    } catch {
      demo();
    }
  } else {
    const { value } = await Preferences.get({ key });
    if (value) {
      const { beforeImport: previous, ...current } = JSON.parse(value);
      beforeImport = previous || null;
      data = { ...initial(), ...current };
    }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(feedKey));
    if (
      validFeed(cached) &&
      cached.checked >= feed.checked &&
      Date.parse(cached.checked) <= Date.now() + 3600000
    )
      feed = cached;
  } catch {}
  render();
  refresh();
  addEventListener("online", () => refresh(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  setInterval(() => refresh(), 3600000);
  let period = Math.floor(Date.now() / 60000);
  setInterval(() => {
    if (
      period !== Math.floor(Date.now() / 60000) &&
      !dlg.open &&
      (page === "calendar" || (!page && (tab === 1 || tab === 0)))
    ) {
      period = Math.floor(Date.now() / 60000);
      render();
    }
    if (today !== day()) {
      today = day();
      render();
    }
    if (
      !dlg.open &&
      (page === "calendar" || (!page && tab === 0)) &&
      [...document.querySelectorAll("main [data-end]")].some(
        (el) => el.textContent !== "Ended" && +el.dataset.end <= Date.now(),
      )
    )
      render();
    document
      .querySelectorAll("[data-end]")
      .forEach((el) => (el.textContent = remaining(+el.dataset.end)));
  }, 15000);
}

// Let data load alongside the launch animation. A tap skips the intro,
// and reduced motion skips it entirely on a fast start.
const intro = document.createElement("div");
intro.className = "loading";
intro.innerHTML =
  '<h1>Nightplume</h1><canvas role="status" aria-label="Loading saved entries"></canvas><p>Unofficial NTE companion</p>';
const animateIntro = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let ready = false;
function dismiss() {
  if (ready) intro.remove();
}
function showIntro() {
  document.body.append(intro);
  fillMeter(intro.querySelector("canvas"), 0, 1, 640);
}
const loading = animateIntro ? showIntro() : setTimeout(showIntro, 200);
intro.addEventListener("click", dismiss);
document.addEventListener("keydown", dismiss, { once: true });
const began = performance.now();
start()
  .then(() => {
    ready = true;
    clearTimeout(loading);
    if (!animateIntro) return dismiss();
    setTimeout(
      () => {
        if (!intro.isConnected) return;
        intro.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 155,
        }).onfinish = dismiss;
      },
      Math.max(0, 665 - (performance.now() - began)),
    );
  })
  .catch(() => {
    clearTimeout(loading);
    intro.remove();
    $("main").textContent =
      "Cannot read saved data. Restart Nightplume to try again.";
  });
