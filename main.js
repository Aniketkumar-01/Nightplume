import { Preferences } from "@capacitor/preferences";
import { Clipboard } from "@capacitor/clipboard";
import { Capacitor } from "@capacitor/core";
import bundled from "./data/feed.json";
import { createStore, clone, demoStore } from "./storage.js";
import { FEED_URL, safeUpdate, schedule } from "./rewards.js";
import { clock, timeLeft, pixels } from "./clock.js";
import { drawMeter, fillMeter } from "./meter.js";
import { installTapFeedback } from "./tap.js";
import { giftCodes, events } from "./planner.js";
import { onAlert, reconcile, alertPlan } from "./alerts.js";
import navIcons from "./nav.js";
import { icon, btn, esc, hint } from "./ui.js";
import { home, homeAction, bindMeter } from "./screens/home.js";
import { eventView, eventAction } from "./screens/events.js";
import {
  characters,
  characterAction,
  rosterView,
} from "./screens/characters.js";
import { builds, buildAction, switchCompare } from "./screens/builds.js";
import {
  profile,
  profileAction,
  importSelected,
  chooseServer,
} from "./screens/profile.js";
import { exampleProfile } from "./sample.js";
import "./style.css";
const demo = import.meta.env.MODE === "preview";
const store = createStore(demo ? demoStore : Preferences);
const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  main = $("main"),
  nav = $("nav");
// WebViews predating the HTML dialog API still need a reachable server picker.
if (!dialog.showModal) {
  dialog.showModal = () => {
    dialog.setAttribute("open", "");
    main.setAttribute("aria-hidden", "true");
    nav.setAttribute("aria-hidden", "true");
    document.documentElement.classList.add("legacySheet");
    dialog.querySelector("button").focus();
  };
  dialog.close = () => {
    dialog.removeAttribute("open");
    main.removeAttribute("aria-hidden");
    nav.removeAttribute("aria-hidden");
    document.documentElement.classList.remove("legacySheet");
  };
}
const labels = ["Home", "Events", "Characters", "Builds", "Profile"];
const screens = [home, eventView, characters, builds, profile];
const actions = [
  homeAction,
  eventAction,
  characterAction,
  buildAction,
  profileAction,
];
const u = {
  tab: 0,
  page: "",
  routine: "Today",
  editing: false,
  section: "Events",
  group: "Active",
  patch: "This patch",
  breakdown: false,
  search: "",
  scope: "All",
  rank: "",
  type: "",
  order: "High",
  character: "",
  info: "Overview",
  builds: "My builds",
  buildName: "",
  left: "",
  right: "",
  alerts: false,
};
const defaults = clone(u);
let d,
  previous,
  feed = bundled,
  loading = true,
  saving = false,
  busy = false,
  refreshing = false,
  checkedAt = 0,
  network = "",
  dirty = false,
  ready = false;
let pendingAlert,
  oldPeriod = "",
  toastTimer,
  focusFrom,
  closeFn;
const scrolls = new Map();
let parent = null;
const cacheKey = "nightplume-global-safe-1";
const reduced = () =>
  d?.reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;
const resumeTap = installTapFeedback(reduced);
const ctx = {
  get d() {
    return d;
  },
  get previous() {
    return previous;
  },
  get feed() {
    return feed;
  },
  get network() {
    return network;
  },
  u,
  demo,
  $,
  dialog,
  paint,
  go,
  back,
  toast,
  sheet,
  close,
  update,
  commit,
  restore,
  reset,
  copy,
  refresh,
  reminders,
  openEvent,
  reduce: reduced,
  get plan() {
    return schedule(feed);
  },
  get rows() {
    return events(feed, d);
  },
  get period() {
    return clock(d);
  },
};
function toast(message) {
  if (!message) return;
  let node = $("#notice");
  if (!node) {
    node = document.createElement("div");
    node.id = "notice";
    node.setAttribute("role", "status");
    document.body.append(node);
  }
  node.textContent = message;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (node.hidden = true), 4200);
}
function remember() {
  scrolls.set(
    [u.tab, u.page, u.character, u.tab === 1 ? u.section + u.group : ""].join(
      "/",
    ),
    scrollY,
  );
}
function locationKey() {
  return [
    u.tab,
    u.page,
    u.character,
    u.tab === 1 ? u.section + u.group : "",
  ].join("/");
}
function go(tab, page = "", changes = {}, push = false) {
  if (dialog.open && !close()) return;
  remember();
  const same = u.tab === tab && u.page === page;
  if (push || (page && !u.page)) {
    parent = { tab: u.tab, page: u.page, character: u.character, info: u.info };
    history.pushState({ sub: true }, "");
  } else if (!page) {
    parent = null;
    if (history.state?.sub) history.replaceState({}, "");
  }
  Object.assign(u, { tab, page }, changes);
  u.parentTab = parent?.tab;
  paint();
  window.scrollTo(0, same && !page ? 0 : scrolls.get(locationKey()) || 0);
}
function back() {
  if (dialog.open) return close();
  if (history.state?.sub) history.back();
  else go(u.tab);
}
window.addEventListener("popstate", () => {
  if (dialog.open) {
    close();
    if (u.page) history.pushState({ sub: true }, "");
    return;
  }
  if (u.page) {
    remember();
    Object.assign(u, parent || { page: "", character: "" });
    parent = null;
    paint();
    window.scrollTo(0, scrolls.get(locationKey()) || 0);
  }
});
function close(force = false) {
  if (
    !force &&
    (busy || saving || (dirty && !confirm("Discard your unsaved changes?")))
  )
    return false;
  dirty = false;
  dialog.close();
  dialog.innerHTML = "";
  closeFn?.();
  closeFn = null;
  if (focusFrom?.isConnected) focusFrom.focus({ preventScroll: true });
  if (pendingAlert) requestAnimationFrame(() => tick());
  return true;
}
window.nightplumeBack = () => {
  if (dialog.open) {
    close();
    return true;
  }
  if (u.page) {
    back();
    return true;
  }
  return false;
};
function errorText(reason) {
  return reason?.name === "Error" &&
    reason.message &&
    reason.message.length < 120
    ? reason.message
    : "Couldn’t save on this device. Check available storage and try again.";
}
function error(message) {
  const node = $("dialog [role=alert]");
  if (!dialog.open || !node) return toast(message);
  node.hidden = false;
  node.textContent = message;
  node.scrollIntoView({ block: "nearest" });
}
function sheet(title, body, save, label = "Save", onClose) {
  if (dialog.open) close(true);
  focusFrom = document.activeElement;
  dirty = false;
  closeFn = onClose;
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = `<form><div class="bar sheetHead"><h2>${esc(title)}</h2>${btn("close", icon("X"), "round", "Close")}</div>${body}<p role="alert" hidden></p>${save ? '<button class="primary" type="submit">' + esc(label) + "</button>" : ""}</form>`;
  const form = $("dialog form");
  form.oninput = () => {
    dirty = true;
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!save || busy || saving) return;
    const values = Object.fromEntries(new FormData(form));
    for (const k in values) values[k] = values[k].trim();
    for (const el of form.elements)
      if (el.required && !el.disabled && el.name && !values[el.name]) {
        el.focus();
        return error(
          "Fill in " + el.closest("label").firstChild.textContent.trim() + ".",
        );
      }
    busy = true;
    form.setAttribute("aria-busy", "true");
    const controls = [...form.elements].filter((c) => !c.disabled);
    controls.forEach((c) => (c.disabled = true));
    try {
      const result = await save(values);
      if (form.isConnected && result !== false) {
        close(true);
        paint();
        if (typeof result === "function") result();
      }
    } catch (e) {
      error(errorText(e));
    } finally {
      busy = false;
      form.removeAttribute("aria-busy");
      controls.forEach((c) => (c.disabled = false));
    }
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog && e.clientY < dialog.getBoundingClientRect().top)
    close();
});
async function reminders() {
  try {
    u.alerts = await reconcile(d, feed);
  } catch {
    u.alerts = false;
  }
}
async function commit(next, message, old = previous, erase = false) {
  if (saving) throw Error("Wait for the previous save.");
  saving = true;
  try {
    if (erase) next = await store.clear();
    else await store.commit(next, old);
    d = next;
    previous = old;
  } catch {
    throw Error(
      "Couldn’t save on this device. Check your storage and try again.",
    );
  } finally {
    saving = false;
  }
  void reminders();
  if (!dialog.open) paint();
  toast(message);
}
async function update(change, message) {
  const next = clone(d);
  change(next);
  await commit(next, message);
}
async function restore(next, prev, message, erase = false) {
  await commit(next, message, prev, erase);
  scrolls.clear();
  parent = null;
  Object.assign(u, clone(defaults), {
    tab: 4,
    page: erase || demo ? "" : "Backups",
    status: "",
  });
  return () => {
    window.scrollTo(0, 0);
    if (!d.onboarded) chooseServer(ctx);
  };
}
async function reset() {
  if (!demo) return restore(null, null, "Local data cleared.", true);
  return restore(exampleProfile(), null, "Demo reset.");
}
async function copy(value) {
  try {
    if (Capacitor.isNativePlatform()) await Clipboard.write({ string: value });
    else await navigator.clipboard.writeText(value);
    if (dialog.open) {
      const s = $("dialog [role=alert]");
      s.textContent = "Copied";
      s.hidden = false;
    } else toast("Copied");
  } catch {
    prompt("Copy this text", value);
  }
}
const cold = setTimeout(() => {
  if (!loading) return;
  main.innerHTML =
    '<div class="loading">' +
    navIcons.mark +
    '<h1>Nightplume</h1><canvas aria-label="Loading saved profile"></canvas></div>';
  const canvas = $("canvas");
  drawMeter(canvas, 0.25);
}, 200);
function paint() {
  if (!d) return;
  const y = scrollY;
  const focus = document.activeElement?.getAttribute("data-a");
  document.documentElement.dataset.theme = d.theme;
  document.documentElement.classList.toggle("reduced", d.reduced);
  main.innerHTML =
    (demo ? '<div class="demo">Demo · Sample data</div>' : "") +
    screens[u.tab](ctx);
  nav.setAttribute("aria-label", "Main");
  nav.innerHTML = labels
    .map((s, i) => {
      const key = ["home", "calendar", "characters", "builds", "profile"][i],
        active = u.tab === i;
      const svg = navIcons[key + (active ? "-active" : "")] || navIcons[key];
      return btn(
        "tab:" + i,
        svg + "<span>" + s + "</span>",
        active ? "selected" : "",
        s,
        active ? 'aria-current="page"' : "",
      );
    })
    .join("");
  bindMeter(ctx);
  resumeTap();
  if (focus && !dialog.open)
    [...document.querySelectorAll("[data-a]")]
      .find((x) => x.dataset.a === focus)
      ?.focus({ preventScroll: true });
  window.scrollTo(0, y);
  oldPeriod = ctx.period.day;
  priorPhase = phase();
}
document.addEventListener(
  "load",
  (e) => {
    if (e.target.tagName === "IMG") e.target.classList.add("loaded");
  },
  true,
);
document.addEventListener(
  "error",
  (e) => {
    if (e.target.tagName === "IMG") e.target.remove();
  },
  true,
);
async function dispatch(a, button) {
  const [op, ...args] = a.split(":"),
    param = args.join(":");
  if (op === "tab") return go(+param, "", { character: "" });
  if (op === "close") return close();
  if (op === "back") return back();
  if (op === "refresh") return refresh(true);
  if (op === "open") return go(+param);
  for (const action of actions)
    if ((await action(ctx, op, param, button)) !== false) return;
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-a]");
  if (!b || saving || busy) return;
  e.preventDefault();
  try {
    await dispatch(b.dataset.a, b);
  } catch (reason) {
    error(errorText(reason));
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    u.search = e.target.value;
    $("#roster").innerHTML = rosterView(ctx);
  }
});
document.addEventListener("change", (e) => {
  if (["first", "second"].includes(e.target.name)) switchCompare(ctx, e.target);
  if (e.target.id === "backupInput") importSelected(ctx, e.target);
});
async function refresh(manual = false) {
  if (refreshing || demo || (!manual && Date.now() - checkedAt < 3600000))
    return;
  checkedAt = Date.now();
  refreshing = true;
  const control = new AbortController(),
    timer = setTimeout(() => control.abort(), 10000);
  try {
    const response = await fetch(FEED_URL, {
      credentials: "omit",
      cache: "no-cache",
      referrerPolicy: "no-referrer",
      signal: control.signal,
    });
    if (!response.ok) throw Error();
    const text = await response.text();
    if (text.length > 500000) throw Error();
    const next = JSON.parse(text);
    if (!safeUpdate(next, feed)) throw Error();
    feed = next;
    network = "";
    try {
      localStorage.setItem(cacheKey, text);
    } catch {}
    void reminders();
    if (manual) toast("Calendar updated.");
  } catch {
    network = "Using saved calendar";
    if (manual) toast("Couldn’t verify the update. Using your saved calendar.");
  } finally {
    refreshing = false;
    clearTimeout(timer);
    if (!dialog.open && !saving && u.tab <= 1 && !u.editing && !document.hidden)
      paint();
  }
}
function openEvent(key) {
  if (!ready || dialog.open) {
    pendingAlert = key;
    return;
  }
  if (key === "daily" || key === "weekly")
    go(0, "", { routine: key === "daily" ? "Today" : "This week" });
  else if (key === "pixels") {
    go(0);
    dispatch("resources");
  } else {
    go(1, "", { section: "Events", group: "Active" });
    dispatch("event:" + key);
  }
}
// Rebuild only when a deadline, alert, reset or greeting actually changes.
function phase() {
  const now = Date.now();
  return JSON.stringify([
    Math.floor(new Date().getHours() / 6),
    ctx.rows.map((r) => [r.future, r.missed, r.late]),
    giftCodes(feed).length,
    d.target?.end <= now,
    alertPlan(d, feed)
      .filter((a) => a.at <= now)
      .map((a) => a.id),
  ]);
}
let last = Date.now(),
  priorPhase;
function tick(resume = false) {
  if (!ready || document.hidden) return;
  const now = Date.now();
  const rollover = oldPeriod !== ctx.period.day,
    changed = Math.abs(now - last) > 75000;
  last = now;
  if (rollover || changed || resume) void reminders();
  if (now < checkedAt) checkedAt = 0;
  void refresh();
  if (dialog.open || saving) return;
  if (pendingAlert) {
    const key = pendingAlert;
    pendingAlert = null;
    return openEvent(key);
  }
  for (const el of document.querySelectorAll("time[data-t]")) {
    const label = timeLeft(+el.dataset.t, now);
    if (label !== el.textContent) el.textContent = label;
  }
  const px = $(".resource b");
  if (px && d.pixels) px.textContent = pixels(d.pixels, now).value;
  if (rollover || changed || resume || priorPhase !== phase()) {
    if (!document.activeElement.matches("input,select,textarea") && !u.editing)
      paint();
  }
}
function nextMinute() {
  setTimeout(
    () => {
      tick();
      nextMinute();
    },
    60005 - (Date.now() % 60000),
  );
}
async function start() {
  history.scrollRestoration = "manual";
  history.replaceState({}, "");
  onAlert(openEvent);
  try {
    if (demo && !sessionStorage.getItem("demo-nightplume-v2"))
      await store.commit(exampleProfile());
    const saved = await store.load();
    d = saved.data;
    previous = saved.previous;
  } catch {
    clearTimeout(cold);
    loading = false;
    main.innerHTML =
      "<h1>Saved profile</h1>" +
      hint(
        "Couldn’t open your local profile. Your existing data has been kept. Check storage and try again.",
      ) +
      btn("retry", "Try again", "primary");
    $("button").onclick = () => location.reload();
    return;
  }
  clearTimeout(cold);
  loading = false;
  const loadCanvas = $(".loading canvas");
  if (loadCanvas) {
    drawMeter(loadCanvas, 0.68);
    if (!reduced()) fillMeter(loadCanvas, 0.68, 1, 180);
  }
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (!demo && safeUpdate(cached, bundled)) feed = cached;
  } catch {}
  if (loadCanvas && !reduced()) await new Promise((r) => setTimeout(r, 180));
  ready = true;
  paint();
  if (!d.onboarded) chooseServer(ctx);
  void reminders();
  requestAnimationFrame(() => refresh());
  window.addEventListener("online", () => refresh(true));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tick(true);
  });
  nextMinute();
}
start();
