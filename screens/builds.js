import {
  compare,
  stats,
  matches,
  summary,
  display,
  present,
} from "../builds.js";
import {
  act,
  avatar,
  bar,
  btn,
  check,
  esc,
  head,
  hint,
  icon,
  input,
  link,
  mainBtn,
  names,
  notes,
  num,
  row,
  select,
  sm,
  tabs,
  title,
} from "../ui.js";
import { exampleBuilds } from "../sample.js";
import gear from "../data/gear.json" with { type: "json" };
import { catalog } from "../model.js";
import { newId } from "../clock.js";
import { sharePanel } from "../share.js";
const label = (p) => p.label || p.name;
const match = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function listInput(label, key, v, opts, attrs = 'maxlength="80"') {
  return (
    input(
      label,
      key,
      v,
      attrs + ' list="list-' + key + '" autocomplete="off"',
    ) +
    '<datalist id="list-' +
    key +
    '">' +
    opts.map((q) => '<option value="' + esc(q) + '"></option>').join("") +
    "</datalist>"
  );
}
function buildForm(p) {
  return (
    listInput("Character", "name", p.name, names, 'required maxlength="60"') +
    input("Build name", "label", p.label, 'maxlength="36"') +
    listInput("Arc", "arc", p.arc, Object.values(gear.arcs)) +
    listInput("Cartridge", "set", p.set, Object.values(gear.sets)) +
    "<details " +
    (p.modules ? "open" : "") +
    "><summary>Modules (optional)</summary>" +
    notes(p.modules, 320, "modules", "Module details") +
    '</details><div class="pair">' +
    stats
      .map(([key, n, u]) =>
        num(
          n + (u ? " (%)" : ""),
          key,
          p[key],
          0,
          9999999,
          u ? 0.01 : 1,
          false,
        ),
      )
      .join("") +
    "</div>" +
    notes(p.notes, 2000)
  );
}
function card(p, i) {
  return (
    "<article>" +
    head(
      p.label || "Build " + (i + 1),
      act("editBuild:" + p.id, "Edit", "Pencil"),
    ) +
    (p.arc ? sm("Arc · " + p.arc) : "") +
    (p.set ? sm("Cartridge · " + p.set) : "") +
    (p.modules ? hint(p.modules) : "") +
    '<div class="statgrid">' +
    stats
      .map(([k, n, u]) =>
        present(p[k])
          ? "<div>" + sm(n) + "<b>" + display(p[k], u) + "</b></div>"
          : "",
      )
      .join("") +
    "</div>" +
    (p.notes
      ? "<details><summary>Private notes</summary>" +
        hint(p.notes) +
        "</details>"
      : "") +
    '<div class="tools">' +
    act("duplicate:" + p.id, "Duplicate", "Copy") +
    act("copyBuild:" + p.id, "Copy stats") +
    act("share:" + p.id, "Share", "Share2") +
    "</div></article>"
  );
}
function pair(x) {
  const name = x.u.buildName || x.d.plans[0]?.name;
  let list = x.d.plans.filter((p) => name && match(p.name, name));
  if (!list.length)
    list = x.d.plans.filter((p) => match(p.name, x.d.plans[0].name));
  const a = list.find((p) => p.id === x.u.left) || list[0];
  const b =
    list.find((p) => p.id === x.u.right && p !== a) ||
    list.find((p) => p !== a);
  return { list, a, b };
}
function compareView(a, b) {
  if (!b)
    return (
      hint("Duplicate this build to try another setup.") +
      mainBtn("duplicate:" + a.id, "Duplicate build", "Copy")
    );
  const rows = compare(a, b).filter((v) => v.a !== "—" || v.b !== "—");
  const change = rows
    .filter((z) => z.delta)
    .sort((a, b) => Number(b.delta > 0) - Number(a.delta > 0))
    .map(
      (z) =>
        z.label +
        " " +
        (z.delta > 0 ? "rises" : "drops") +
        " by " +
        display(Math.abs(z.delta)) +
        (z.change.endsWith("pp") ? " percentage points" : "") +
        ".",
    );
  return (
    ["arc", "set", "modules"]
      .map((key, i) =>
        !a[key] && !b[key]
          ? ""
          : sm(
              ["Arc", "Cartridge", "Modules"][i] +
                " · " +
                (a[key] || "—") +
                (a[key] === b[key] ? "" : " → " + (b[key] || "—")),
            ),
      )
      .join("") +
    (rows.length
      ? "<table><thead><tr><th>Stat</th><th>Current</th><th>New</th><th>Change</th></tr></thead><tbody>" +
        rows
          .map(
            (z) =>
              "<tr><td>" +
              z.label +
              "</td><td>" +
              z.a +
              "</td><td>" +
              z.b +
              "</td><td>" +
              z.change +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table>" +
        sm("pp = percentage points") +
        (change.length
          ? '<div class="panel">' + esc(change.slice(0, 3).join(" ")) + "</div>"
          : "")
      : hint("Enter stats to see changes."))
  );
}
export function builds(x) {
  const { d, u } = x,
    { list, a, b } = pair(x);
  const top = title("Builds", act("newBuild", "New build", "Plus"));
  if (!a)
    return (
      top +
      head("Save your first build") +
      hint(
        "Choose a character, enter your gear and compare different setups. Blank stats stay unknown.",
      ) +
      row(
        "example",
        "Blackbird comparison",
        "See a sample without saving it",
        "",
        "BookOpen",
      )
    );
  const options = Object.fromEntries(
    list.map((p, i) => [p.id, p.label || "Build " + (i + 1)]),
  );
  return (
    top +
    btn(
      "chooseBuilds",
      avatar(d, a.name) +
        '<span class="grow"><strong>' +
        esc(a.name) +
        "</strong>" +
        sm(list.length + " saved build" + (list.length === 1 ? "" : "s")) +
        "</span>" +
        icon("ChevronDown"),
      "row identity",
    ) +
    tabs(["My builds", "Compare"], u.builds, "buildSection") +
    (u.builds === "Compare"
      ? (b
          ? '<div class="pair comparePick">' +
            select("Current", "first", options, a.id) +
            select("New", "second", options, b.id) +
            "</div>"
          : "") +
        compareView(a, b) +
        (b ? mainBtn("sharePair", "Preview share card", "Share2") : "")
      : list.map(card).join("")) +
    (names.includes(a.name)
      ? act("character:" + a.name, "View character", "ArrowRight")
      : "") +
    sm("Gear index · Neverless " + gear.version)
  );
}
export function switchCompare(x, e) {
  const { u } = x,
    { a, b } = pair(x);
  if (e.name === "first") {
    u.right = e.value === b.id ? a.id : b.id;
    u.left = e.value;
  } else {
    u.left = e.value === a.id ? b.id : a.id;
    u.right = e.value;
  }
  x.paint();
}
export async function buildAction(x, op, k) {
  const { d, u, sheet, go, paint, update } = x,
    p = d.plans.find((v) => v.id === k);
  switch (op) {
    case "example":
      sheet(
        "Blackbird · Sample",
        compareView(...exampleBuilds),
        () => () => sharePanel(x, ...exampleBuilds),
        "Preview share card",
      );
      break;
    case "buildSection":
      u.builds = k;
      paint();
      break;
    case "chooseBuilds":
      sheet(
        "Choose character",
        [...new Set(d.plans.map((v) => v.name))]
          .map((name) => row("showBuilds:" + name, name))
          .join(""),
      );
      break;
    case "showBuilds":
      go(3, "", { buildName: k, builds: "My builds" });
      break;
    case "editBuild":
    case "newBuild":
    case "buildFor":
    case "duplicate": {
      const edit = op === "editBuild",
        id = edit ? k : newId();
      const initial = p
        ? edit
          ? p
          : { ...p, label: (p.label || "Build").slice(0, 30) + " copy" }
        : { name: k || u.buildName };
      sheet(
        edit ? "Edit build" : p ? "Duplicate build" : "New build",
        buildForm(initial) +
          (edit ? btn("deleteBuild:" + k, "Delete build", "danger") : ""),
        async (v) => {
          await update(
            (n) =>
              (n.plans[edit ? d.plans.indexOf(p) : n.plans.length] = {
                ...v,
                id,
                characterId: catalog.find((c) => match(c.name, v.name))?.id,
              }),
          );
          return () =>
            go(3, "", {
              builds: "My builds",
              buildName: v.name,
              left: op === "duplicate" ? p.id : id,
              right: op === "duplicate" ? id : "",
            });
        },
        "Save build",
      );
      break;
    }
    case "deleteBuild":
      sheet(
        "Delete build?",
        hint(label(p)),
        () => update((n) => (n.plans = n.plans.filter((v) => v.id !== k))),
        "Delete",
      );
      break;
    case "copyBuild":
      await x.copy(summary(p));
      break;
    case "share":
      sharePanel(x, p);
      break;
    case "sharePair": {
      const { a, b } = pair(x);
      sharePanel(x, a, b);
      break;
    }
    default:
      return false;
  }
}
