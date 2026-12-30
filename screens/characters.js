import {
  act,
  avatar,
  back,
  bar,
  btn,
  check,
  esc,
  format,
  head,
  hero,
  hint,
  icon,
  link,
  mainBtn,
  names,
  num,
  row,
  select,
  sm,
  tabs,
  title,
  track,
} from "../ui.js";
import { catalog, roster, types } from "../model.js";
import {
  guide,
  requirements,
  consume,
  tracks,
  levelOptions,
  startingCap,
} from "../materials.js";
import { newId } from "../clock.js";
export function rosterView(x) {
  const { d, u } = x;
  const list = roster(d.levels, {
    ...u,
    scope: u.scope === "Mine" ? "Mine" : "All",
  }).filter((c) => u.scope !== "Favorites" || d.favorites.includes(c.name));
  return (
    list
      .map((c) =>
        btn(
          "character:" + c.name,
          avatar(d, c.name) +
            '<span class="grow"><b>' +
            esc(c.name) +
            " " +
            (d.favorites.includes(c.name) ? icon("Star") : "") +
            "</b>" +
            sm(c.rank + " · " + c.type) +
            "</span>" +
            sm(d.levels[c.name] ? "Lv. " + d.levels[c.name] : "") +
            icon("ChevronRight"),
          "row",
        ),
      )
      .join("") ||
    hint(
      u.scope === "Favorites"
        ? "Star a character to see them here."
        : u.scope === "Mine"
          ? "Save a level to track a character."
          : "No characters match. Try another name or filter.",
    )
  );
}
const copy = (items) =>
  items.map(([title, text]) => head(title) + hint(text)).join("");
function materials(x) {
  const { d } = x,
    all = requirements(d.goals, d.stock);
  if (x.plan.current?.version !== guide.patch)
    return (
      hint(
        "Costs were last reviewed for patch " +
          guide.patch +
          ". Check the new patch before planning upgrades.",
      ) + link(guide.links["Kit and skills"], "Check current costs")
    );
  const groups = Object.groupBy
    ? Object.groupBy(all, (v) => v.route)
    : all.reduce((m, v) => {
        (m[v.route] ??= []).push(v);
        return m;
      }, {});
  const missing = all.filter((item) => item.missing).length;
  return (
    (d.goals.length
      ? head(
          missing
            ? missing + " material" + (missing === 1 ? "" : "s") + " left"
            : "Ready to upgrade",
          d.goals.length < 6 ? act("materialGoal", "Add goal", "Plus") : "",
        )
      : hint(
          "Blackbird and her signature Arc · Breakthroughs and abilities only. EXP and leveling fees are separate.",
        )) +
    (d.goals.length
      ? d.goals
          .map(
            (g) =>
              bar(
                '<div class="grow"><b>' +
                  tracks[g.track] +
                  "</b>" +
                  sm(g.from + " → " + g.to + (g.pinned ? " · Pinned" : "")) +
                  "</div>",
                act("materialGoal:" + g.id, "Edit goal"),
                "row",
              ) +
              bar(
                act(
                  "pin:" + g.id,
                  g.pinned ? "Unpin" : "Pin to Home",
                  "Bookmark",
                ),
                act("finish:" + g.id, "Complete", "Check"),
              ),
          )
          .join("")
      : hint(
          "Choose a level cap or skill. Shared stock is counted once across all your goals.",
        )) +
    (!d.goals.length
      ? mainBtn("materialGoal", "Add upgrade goal", "Plus")
      : "") +
    (all.length
      ? sm("Shared stock · Tap a material to log a run.") +
        Object.entries(groups)
          .map(
            ([where, list]) =>
              head(where) +
              list
                .map((v) =>
                  btn(
                    "stock:" + v.id,
                    bar(
                      "<b>" + esc(v.name) + "</b>",
                      "<em>" + format(v.own) + " / " + format(v.need) + "</em>",
                    ) +
                      track(v.own, v.need) +
                      sm(
                        v.missing
                          ? format(v.missing) + " more needed"
                          : "Ready",
                      ),
                    "stock panel",
                  ),
                )
                .join(""),
          )
          .join("")
      : "") +
    link(guide.links["Farming routes"], "Farming sources") +
    link(guide.links["Arc costs"], "Arc costs")
  );
}
export function characters(x) {
  const { u, d } = x,
    c = catalog.find((z) => z.name === u.character);
  const top = title("Characters");
  if (!c)
    return (
      top +
      bar(
        '<label class="search">' +
          icon("Search") +
          '<input type="search" id="search" placeholder="Search characters" aria-label="Search characters" value="' +
          esc(u.search) +
          '"></label>',
        btn(
          "filterRoster",
          icon("SlidersHorizontal"),
          "round",
          "Filter characters",
        ),
        "searchBox",
      ) +
      tabs(["All", "Mine", "Favorites"], u.scope, "scope", "", "pills") +
      (u.type || u.rank || u.order !== "High"
        ? act("clearRoster", "Clear filters", "X")
        : "") +
      '<div id="roster">' +
      rosterView(x) +
      "</div>"
    );
  const fav = d.favorites.includes(c.name),
    bb = c.name === "Blackbird";
  const header =
    '<div class="over">' +
    c.rank +
    "　/　" +
    c.type +
    "</div><h1>" +
    esc(c.name) +
    "</h1>" +
    btn(
      "favorite",
      icon("Star") + (fav ? "Favorite" : "Add favorite"),
      fav ? "gold" : "text",
      "",
      `aria-pressed="${fav}"`,
    );
  const plans = d.plans.filter((p) =>
    p.characterId
      ? p.characterId === c.id
      : p.name.toLowerCase() === c.name.toLowerCase(),
  );
  return (
    bar(
      back(
        ["Home", "Events", "Characters", "Builds", "Profile"][u.parentTab] ||
          "Characters",
      ),
      act(
        "level",
        d.levels[c.name] ? "Lv. " + d.levels[c.name] : "Set level",
        "Pencil",
      ),
      "top",
    ) +
    (bb
      ? hero(d, header, true)
      : bar(
          avatar(d, c.name),
          '<div class="grow">' + header + "</div>",
          "idcard",
        )) +
    (bb
      ? tabs(["Overview", "Gear", "Teams", "Materials"], u.info, "info") +
        (u.info === "Materials"
          ? materials(x)
          : copy(guide[u.info]) +
            (u.info === "Overview"
              ? ["Skills", "Awakenings"]
                  .map(
                    (t) =>
                      "<details><summary>" +
                      t +
                      "</summary>" +
                      copy(guide[t]) +
                      "</details>",
                  )
                  .join("")
              : ""))
      : head("Character level") +
        hint(
          d.levels[c.name]
            ? "You’re tracking " +
                c.name +
                " at level " +
                d.levels[c.name] +
                "."
            : "Set a level to add " + c.name + " to Mine.",
        )) +
    head("Builds", act("buildFor:" + c.name, "New build", "Plus")) +
    (plans.length
      ? row(
          "showBuilds:" + c.name,
          "My builds",
          plans.length + " saved",
          "",
          "BookOpen",
        )
      : sm("Save gear and stats for " + c.name + ".")) +
    (bb
      ? "<details><summary>Sources · " +
        guide.patch +
        " · " +
        guide.reviewed +
        "</summary>" +
        Object.entries(guide.links)
          .map(([title, url]) => link(url, title))
          .join("") +
        "</details>"
      : link(
          "https://ntemeta.com/characters/",
          "Character reference · NTE Meta",
        ))
  );
}
function goalForm(x, g, track) {
  const d = x.d;
  const base = startingCap(d, track);
  const from = g?.from ?? base;
  const available = Object.fromEntries(
    Object.entries(tracks).filter(([k]) =>
      g ? k === track : !d.goals.some((z) => z.track === k),
    ),
  );
  x.sheet(
    g ? "Edit goal" : "Upgrade goal",
    select("Upgrade", "track", available, track) +
      sm("Community costs · Check the starting cap and requirements in game.") +
      '<div class="pair" id="range"></div>' +
      check("Pin to Home", "pinned", g?.pinned) +
      (g ? btn("discardGoal:" + g.id, "Remove goal", "danger") : ""),
    (v) =>
      x.update((n) => {
        if (+v.to <= +v.from) throw Error("Choose a higher target.");
        const goal = {
          id: g?.id || newId(),
          track: v.track,
          from: +v.from,
          to: +v.to,
          pinned: !!v.pinned,
        };
        if (g) n.goals[d.goals.indexOf(g)] = goal;
        else n.goals.push(goal);
      }),
  );
  const change = () => {
    const k = x.$("[name=track]").value,
      opts = levelOptions(k);
    x.$("#range").innerHTML =
      select(
        "Current",
        "from",
        opts.slice(0, -1),
        k === track ? from : startingCap(d, k),
      ) + select("Target", "to", opts.slice(1), g?.to || opts[opts.length - 1]);
  };
  change();
  x.$("[name=track]").onchange = change;
}
export async function characterAction(x, op, k) {
  const { d, u, sheet, go, paint, update } = x,
    c = u.character;
  const g = d.goals.find((g) => g.id === k);
  switch (op) {
    case "pinned":
      go(2, "Character", { character: "Blackbird", info: "Materials" }, true);
      break;
    case "character":
      if (names.includes(k))
        go(2, "Character", { character: k, info: "Overview" }, true);
      break;
    case "scope":
      u.scope = k;
      paint();
      break;
    case "favorites":
      go(2, "", {
        scope: "Favorites",
        search: "",
        rank: "",
        type: "",
        character: "",
      });
      break;
    case "favorite":
      await update(
        (n) =>
          (n.favorites = d.favorites.includes(c)
            ? n.favorites.filter((z) => z !== c)
            : [...n.favorites, c]),
      );
      break;
    case "clearRoster":
      Object.assign(u, { type: "", rank: "", order: "High" });
      paint();
      break;
    case "filterRoster":
      sheet(
        "Filter characters",
        select(
          "Esper type",
          "type",
          {
            "": "All",
            ...Object.fromEntries(Object.keys(types).map((z) => [z, z])),
          },
          u.type,
        ) +
          select("Class", "rank", { "": "All", S: "S", A: "A" }, u.rank) +
          select(
            "Order",
            "order",
            { High: "Highest level", Low: "Lowest level", Name: "Name" },
            u.order,
          ),
        (v) => {
          Object.assign(u, v);
        },
        "Apply",
      );
      break;
    case "info":
      u.info = k;
      paint();
      break;
    case "level":
      sheet(
        "Track " + c,
        num("Character level", "level", d.levels[c] || 1, 1, 80) +
          (d.levels[c] ? check("Remove from Mine", "remove") : ""),
        (v) =>
          update((n) => {
            if (v.remove) delete n.levels[c];
            else n.levels[c] = +v.level;
          }),
      );
      break;
    case "materialGoal":
      goalForm(
        x,
        g,
        g?.track ||
          Object.keys(tracks).find((t) => !d.goals.some((z) => z.track === t)),
      );
      break;
    case "pin":
      await update((n) => (n.goals.find((z) => z.id === k).pinned = !g.pinned));
      break;
    case "discardGoal":
      sheet(
        "Remove goal?",
        hint("Your inventory will stay as it is."),
        () => update((n) => (n.goals = n.goals.filter((z) => z.id !== k))),
        "Remove",
      );
      break;
    case "stock": {
      const mat = requirements(d.goals, d.stock).find((v) => v.id === k);
      sheet(
        mat.name,
        hint(mat.route) +
          num("Owned now", "own", mat.own, 0, 1e9) +
          num(
            "Quantity from this run (optional)",
            "earned",
            "",
            1,
            9999999,
            1,
            false,
          ) +
          hint(
            "New drops are added to your owned amount. Leave blank to edit stock only.",
          ),
        (v) =>
          update((n) => {
            n.stock[k] = +v.own + (+v.earned || 0);
          }),
      );
      break;
    }
    case "finish": {
      const items = requirements([g], d.stock);
      sheet(
        "Complete upgrade?",
        hint(tracks[g.track] + " · " + g.from + " → " + g.to) +
          items.map((m) => bar(esc(m.name), format(m.need), "row")).join("") +
          hint(
            "Check these amounts in game before confirming. This updates your local stock and upgrade level.",
          ),
        () => update((n) => consume(n, g), "Upgrade recorded."),
        "Use materials",
      );
      break;
    }
    default:
      return false;
  }
}
