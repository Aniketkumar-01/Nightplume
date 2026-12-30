import {
  createElement,
  Search,
  Check,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Star,
  Bell,
  Plus,
  Pencil,
  Dices,
  SlidersHorizontal,
  CalendarDays,
  Bookmark,
  Share2,
  FileUp,
  FileDown,
  Info,
  CloudMoon,
  UserRound,
  Archive,
  X,
  Copy,
  ChevronUp,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  Heart,
  Clock,
  MapPin,
  BookOpen,
  Save,
  ArrowDown,
  ArrowUp,
  Settings2,
  CheckCheck,
  Sparkles,
  ArrowRight,
  SquarePen,
} from "lucide";
import { poster, portrait, toolArt } from "./artwork.js";
import { toInput, stamp, timeLeft } from "./clock.js";
import { catalog } from "./model.js";
const icons = {
  Search,
  Check,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  Star,
  Bell,
  Plus,
  Pencil,
  Dices,
  SlidersHorizontal,
  CalendarDays,
  Bookmark,
  Share2,
  FileUp,
  FileDown,
  Info,
  CloudMoon,
  UserRound,
  Archive,
  X,
  Copy,
  ChevronUp,
  Eye,
  EyeOff,
  Trash2,
  RefreshCw,
  Heart,
  Clock,
  MapPin,
  BookOpen,
  Save,
  ArrowDown,
  ArrowUp,
  Settings2,
  CheckCheck,
  Sparkles,
  ArrowRight,
  SquarePen,
};
export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const icon = (k) =>
  !k
    ? ""
    : k === "event"
      ? toolArt("calendar")
      : createElement(icons[k], {
          "aria-hidden": "true",
          width: "19",
          height: "19",
          "stroke-width": "1.85",
        }).outerHTML;
export const btn = (a, s, c = "", label = "", extra = "") =>
  `<button type="button" data-a="${esc(a)}" class="${c}" ${label ? 'aria-label="' + esc(label) + '"' : ""} ${extra}>${s}</button>`;
export const act = (a, s, i) => btn(a, (i ? icon(i) : "") + s, "text");
export const mainBtn = (a, s, i) => btn(a, icon(i) + s, "primary");
export const bar = (s, end = "", c = "") =>
  `<div class="bar ${c}">${s}${end}</div>`;
export const title = (s, end = "") =>
  bar("<h1>" + esc(s) + "</h1>", end, "top");
export const head = (s, end = "") =>
  bar("<h2>" + esc(s) + "</h2>", end, "section");
export const sm = (v) => (v ? "<small>" + esc(v) + "</small>" : "");
export const hint = (v) => "<p>" + esc(v) + "</p>";
export const row = (a, s, n = "", right = "", i = "", extra = "") =>
  btn(
    a,
    icon(i) +
      '<span class="grow"><b>' +
      esc(s) +
      "</b>" +
      sm(n) +
      "</span>" +
      right +
      icon("ChevronRight"),
    "row " + extra,
  );
export const link = (url, s) =>
  `<a class="row" target="_blank" rel="noopener noreferrer" href="${esc(url)}"><span class="grow">${esc(s)}</span>${icon("ArrowUpRight")}</a>`;
export const tabs = (list, value, action, extra = "", style = "tabs") =>
  `<div class="${style}">${list.map((name) => btn(action + ":" + name, esc(name), value === name ? "chosen" : "", "", `aria-pressed="${value === name}"`)).join("")}${extra}</div>`;
export const input = (
  label,
  name,
  value = "",
  attrs = 'maxlength="60" required',
) =>
  `<label>${esc(label)}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
export const num = (
  label,
  name,
  value = "",
  min = 0,
  max = 9999999,
  step = 1,
  required = true,
) =>
  input(
    label,
    name,
    value,
    `type="number" inputmode="${step === 1 ? "numeric" : "decimal"}" step="${step}" min="${min}" max="${max}" ${required ? "required" : ""}`,
  );
export const when = (label, name, value, optional = false) =>
  input(
    label,
    name,
    value ? toInput(value) : "",
    'type="datetime-local" ' + (optional ? "" : "required"),
  );
export const select = (label, name, values, value) =>
  `<label>${esc(label)}<select name="${name}">${Object.entries(
    Array.isArray(values)
      ? Object.fromEntries(values.map((v) => [v, v]))
      : values,
  )
    .map(
      ([k, v]) =>
        `<option value="${esc(k)}" ${k === String(value) ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("")}</select></label>`;
export const check = (label, name, checked = false) =>
  `<label class="row switch"><span class="grow">${esc(label)}</span><input type="checkbox" name="${name}" ${checked ? "checked" : ""}></label>`;
export const notes = (v, max = 800, name = "notes", label = "Private notes") =>
  `<label>${label}<textarea name="${name}" maxlength="${max}">${esc(v)}</textarea></label>`;
export const track = (a, b) =>
  `<progress value="${Math.min(a, b)}" max="${b || 1}"></progress>`;
export const countdown = (t) =>
  t ? `<time data-t="${t}">${timeLeft(t)}</time>` : "";
export const names = catalog.map((c) => c.name);
export function picture(d, url) {
  return d.onlineArt !== false && url && navigator.onLine
    ? `<img referrerpolicy="no-referrer" decoding="async" loading="lazy" alt="" src="${url}">`
    : "";
}
export function avatar(d, name) {
  return `<span class="face">${esc(name.slice(0, 1))}${picture(d, portrait(name))}</span>`;
}
export function hero(d, text, full = false) {
  return `<div class="hero ${full ? "full" : ""}">${picture(d, poster)}<div>${text}</div></div>`;
}
export const format = (n) => Number(n).toLocaleString("en-US");
export const amount = (a, d) =>
  [a ? format(a) + " Annulith" : "", d ? format(d) + " Solid Dice" : ""]
    .filter(Boolean)
    .join(" + ") || "0";
export const dateHint = (t) => (t ? stamp(t) : "Check in game");
export function entries(n) {
  return n === 1 ? "1 item" : format(n) + " items";
}
export const back = (s) => btn("back", icon("ArrowLeft") + esc(s), "text back");
export const safeName = (v) => v?.trim() || "";
