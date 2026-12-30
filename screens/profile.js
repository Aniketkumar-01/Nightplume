import {
  esc,
  act,
  avatar,
  back,
  bar,
  btn,
  check,
  countdown,
  head,
  hint,
  icon,
  input,
  link,
  mainBtn,
  names,
  num,
  row,
  select,
  sm,
  tabs,
  title,
} from "../ui.js";
import { rules, newId, stamp, clock, taskKey } from "../clock.js";
import { upgrade } from "../storage.js";
import { BackupError, readBackupFile, makeBackup } from "../backup.js";
import { saveBackupFile } from "../backup-file.js";
import { alertPlan, permission } from "../alerts.js";
import { stats, best } from "../model.js";
import { toolArt } from "../artwork.js";
const regions = ["Asia", "America", "Europe", "Southeast Asia"];
function serverFields(d) {
  return (
    select("Server", "region", regions, d.region) +
    '<div id="offset">' +
    select(
      "Southeast Asia · Confirm game clock",
      "offset",
      {
        "": "Use local time",
        ...Object.fromEntries(
          Array.from({ length: 27 }, (_, i) => [
            i - 12,
            "UTC" + (i >= 12 ? "+" : "") + (i - 12),
          ]),
        ),
      },
      d.serverOffset ?? "",
    ) +
    "</div>"
  );
}
function showOffset(x) {
  const pick = x.$("dialog [name=region]"),
    el = x.$("#offset");
  const show = () => {
    el.hidden = pick.value !== "Southeast Asia";
  };
  pick.onchange = show;
  show();
}
function setServer(n, v) {
  const previous = clock(n);
  n.confirmed = v.region !== "Southeast Asia" || v.offset !== "";
  n.onboarded = true;
  n.region = v.region;
  if (n.region === "Southeast Asia" && v.offset !== "")
    n.serverOffset = +v.offset;
  else delete n.serverOffset;
  const next = clock(n);
  if (previous.local && !n.confirmed) return;
  if (previous.local)
    for (const task of n.tasks) {
      const k = taskKey(task, next);
      if (n.checks[taskKey(task, previous)] && !(k in n.checks))
        n.checks[k] = true;
    }
}
export function chooseServer(x) {
  const { d } = x;
  x.sheet(
    "Your game server",
    hint(
      "Choose your server for daily and Monday resets at 5 AM game time. You can change this later.",
    ) +
      serverFields(d) +
      hint(
        "Skip to use device midnight. Your data stays on this device. No sign-in needed.",
      ) +
      act("skipServer", "Skip for now"),
    (v) => x.update((n) => setServer(n, v)),
    "Use this server",
    () => {
      if (!x.d.onboarded) x.update((n) => (n.onboarded = true)).catch(() => {});
    },
  );
  showOffset(x);
}
function summary(d) {
  const fields = {
    Tasks: d.tasks.length,
    Builds: d.plans.length,
    Events: d.calendar.length,
    Characters: Object.keys(d.levels).length,
    Rewards: Object.keys(d.collected || {}).length,
    Areas: d.places.length,
    Runs: d.battles.length,
    Goals: d.goals?.length || 0,
    "Pull logs": d.pools.reduce((v, p) => v + p.events.length, 0),
    "Patch plans": Object.keys(d.plansByPatch || {}).length,
  };
  return (
    '<dl class="summary">' +
    Object.entries(fields)
      .map(
        ([label, n]) => "<div><dt>" + label + "</dt><dd>" + n + "</dd></div>",
      )
      .join("") +
    "</dl>"
  );
}
function backups(x) {
  const { previous, u } = x;
  return (
    back("Profile") +
    title("Backups") +
    hint(
      "Save a file outside Nightplume before you uninstall or switch phones.",
    ) +
    '<div class="pair">' +
    btn("exportData", icon("FileDown") + "Export data", "soft") +
    btn("importData", icon("FileUp") + "Import data", "soft") +
    '</div><input type="file" hidden id="backupInput" accept="application/json,.json"><p role="status" id="backupStatus">' +
    esc(u.status) +
    "</p>" +
    (previous
      ? head("Previous profile") +
        hint("One undo copy is saved on this device.") +
        act("undoImport", "Undo import") +
        act("discard", "Delete previous copy")
      : "") +
    head("What’s included") +
    hint(
      "Your profile, balance, settings, reminder choices, tasks, events, characters, builds, farming inventory and archive. Choose whether to include your UID and private notes.",
    ) +
    hint(
      "Another install cannot read this app’s storage. Older builds without Export require manual transfer. Files are readable JSON up to 2 MB.",
    )
  );
}
export async function importSelected(x, el) {
  const file = el.files[0];
  el.value = "";
  if (!file || x.demo) return;
  const status = x.$("#backupStatus");
  try {
    status.textContent = "Checking backup…";
    const backup = await readBackupFile(file);
    const next = upgrade(backup.data);
    if (!el.isConnected || x.dialog.open) return;
    status.textContent = x.u.status = "";
    x.sheet(
      "Import data?",
      head((next.nickname || "Local profile") + " · " + next.region) +
        sm(new Date(backup.exportedAt).toLocaleString()) +
        summary(next) +
        hint(
          (backup.includes.uid ? "UID included" : "UID omitted") +
            " · " +
            (backup.includes.notes ? "Notes included" : "Notes omitted"),
        ) +
        hint(
          "Your local profile will be replaced. Omitted fields will be cleared. You can undo this from Backups.",
        ) +
        (x.previous ? hint("Your older undo copy will also be replaced.") : ""),
      () =>
        x.restore(
          next,
          x.d,
          "Backup imported. You can undo this from Backups.",
        ),
      "Replace my data",
    );
  } catch (e) {
    status.textContent = x.u.status =
      e instanceof BackupError
        ? e.message
        : "Couldn’t read the backup. Your data is unchanged.";
  }
}
function archive(x) {
  const { d } = x;
  return (
    back("Profile") +
    title("Archive") +
    head("Exploration", act("place", "Add area", "Plus")) +
    (d.places
      .map((v) => row("place:" + v.id, v.name, "", v.percent + "%", "MapPin"))
      .join("") || sm("Keep your saved areas and percentages here.")) +
    head("Battle records", act("battle", "Add run", "Plus")) +
    ["Current", "Previous"]
      .map((phase) => {
        const rows = best(d.battles, phase);
        return rows.length
          ? head(phase) +
              rows
                .map((v) =>
                  row(
                    "battle:" + v.id,
                    v.name,
                    v.seconds + " seconds",
                    v.score.toLocaleString(),
                  ),
                )
                .join("")
          : "";
      })
      .join("") +
    (d.battles.length
      ? act("nextPhase", "Start next phase")
      : sm("Saved runs are arranged by phase.")) +
    (d.pools.some((p) => p.events.length)
      ? head("Older pull records") +
        d.pools
          .filter((p) => p.events.length)
          .map(
            (p) =>
              "<details><summary>" +
              esc(p.name) +
              " · " +
              stats(p.events, p.limit).total +
              "</summary>" +
              p.events
                .map((e) =>
                  bar(
                    sm(stamp(e.time)),
                    esc(e.n) + (e.hit ? " · Hit" : ""),
                    "row",
                  ),
                )
                .join("") +
              "</details>",
          )
          .join("")
      : "") +
    head("Saved reward entries") +
    (Object.entries(d.collected || {})
      .map(([k, v]) =>
        bar(
          "<b>" + esc(k) + "</b>",
          sm(
            v.a + " Annulith · " + v.d + " Dice" + (v.skip ? " · Skipped" : ""),
          ),
          "row",
        ),
      )
      .join("") || sm("Your patch records will appear here.")) +
    Object.entries(d.plansByPatch || {})
      .map(([k, p]) =>
        hint(
          "After " +
            k +
            " · " +
            (60 * p.days + p.other + p.events) +
            " Annulith and " +
            p.dice +
            " Dice planned",
        ),
      )
      .join("")
  );
}
function reminderPage(x) {
  const { d, u } = x;
  const plan = alertPlan(d, x.feed),
    enabled = Object.keys(d.reminders).filter((k) => d.reminders[k].enabled);
  const entry = (key, name) => {
    const match = plan.find((v) => v.key === key);
    return row(
      "alert:" + key,
      name,
      match
        ? stamp(match.at)
        : enabled.includes(key)
          ? "Waiting for a valid time"
          : "Off",
      "",
      "Bell",
    );
  };
  return (
    back(u.parentTab === 0 ? "Home" : "Profile") +
    title("Reminders") +
    hint(
      !enabled.length
        ? "Choose what you want to hear about. Notifications start off."
        : u.alerts
          ? "Device notifications enabled. Delivery can be delayed."
          : "In-app reminders only. Allow notifications on your device to receive alerts outside Nightplume.",
    ) +
    (x.period.local
      ? row(
          "server",
          "Confirm server",
          "Required for reset alerts",
          "",
          "Clock",
        )
      : "") +
    entry("daily", "Daily reset") +
    entry("weekly", "Weekly reset") +
    entry("pixels", "Character Pixels full") +
    row(
      "quiet",
      "Quiet hours",
      d.quiet.enabled
        ? d.quiet.from + " – " + d.quiet.to + " · local time"
        : "Off",
      "",
      "CloudMoon",
    ) +
    head("Event reminders") +
    (enabled
      .filter((k) => k.includes("/"))
      .map((k) =>
        entry(k, x.rows.find((r) => r.key === k)?.name || "Past event"),
      )
      .join("") || hint("Open an event and tap Remind me.")) +
    hint(
      "The app combines overlapping reset alerts. Quiet hours can move an alert later or silence it when the deadline would pass.",
    )
  );
}
export function profile(x) {
  const { d, u } = x;
  if (u.page === "Backups" && !x.demo) return backups(x);
  if (u.page === "Archive") return archive(x);
  if (u.page === "Reminders") return reminderPage(x);
  const avatarName = d.favorite || "Blackbird";
  return (
    title(
      "Profile",
      btn("edit", "Edit " + icon("Pencil"), "text", "Edit profile"),
    ) +
    '<div class="idcard profileBanner ' +
    (d.card === "Plum" ? "plain" : "") +
    '">' +
    avatar(d, avatarName) +
    "<div><strong>" +
    esc(d.nickname || "My profile") +
    "</strong>" +
    sm(
      (x.period.local ? "Local time" : d.region) +
        " · " +
        (x.demo ? "Demo" : "Saved on this device"),
    ) +
    '<span class="gold">' +
    icon("Star") +
    esc(avatarName) +
    "</span></div></div>" +
    head("My game") +
    row(
      "edit",
      "Game profile",
      "Server, name and optional UID",
      "",
      "UserRound",
    ) +
    (d.uid ? row("copy", "Copy UID", d.uid, "", "Copy") : "") +
    row(
      "favorites",
      "Favorites",
      "",
      sm(d.favorites.length + " characters"),
      "Star",
    ) +
    head("Preferences") +
    row(
      "reminders",
      "Reminders",
      "",
      sm(Object.values(d.reminders).some((v) => v.enabled) ? "On" : "Off"),
      "Bell",
    ) +
    row("appearance", "Appearance and motion", "", "", "CloudMoon") +
    (!x.demo ? row("backups", "Back up or restore", "", "", "FileDown") : "") +
    row(
      "archive",
      "Archive",
      "Exploration, runs and older records",
      "",
      "Archive",
    ) +
    row("about", "About Nightplume", "Unofficial NTE companion", "", "Info") +
    hint("Made by fans. Independent of the NTE team.") +
    btn("reset", x.demo ? "Reset demo" : "Clear local data", "danger")
  );
}
export async function profileAction(x, op, k) {
  const { d, u, go, sheet, paint, update } = x;
  switch (op) {
    case "server":
      chooseServer(x);
      break;
    case "skipServer":
      await update((n) => {
        n.confirmed = false;
        n.onboarded = true;
      });
      x.close(true);
      paint();
      break;
    case "edit":
      sheet(
        "Edit profile",
        input("Display name", "nickname", d.nickname, 'maxlength="24"') +
          select(
            "Profile character",
            "favorite",
            names,
            d.favorite || "Blackbird",
          ) +
          input(
            "Player UID",
            "uid",
            d.uid,
            'inputmode="numeric" pattern="[0-9]{1,24}" maxlength="24"',
          ) +
          serverFields(d) +
          check("Use device time", "local", !d.confirmed),
        (v) =>
          update((n) => {
            Object.assign(n, {
              nickname: v.nickname,
              favorite: v.favorite,
              uid: v.uid,
            });
            if (v.local) {
              n.confirmed = false;
              n.onboarded = true;
              n.region = v.region;
            } else setServer(n, v);
          }),
      );
      showOffset(x);
      x.$("[name=region]").addEventListener(
        "change",
        () => (x.$("[name=local]").checked = false),
      );
      break;
    case "copy":
      await x.copy(d.uid);
      break;
    case "appearance":
      sheet(
        "Appearance and motion",
        select("Theme", "theme", ["Plum", "Midnight"], d.theme) +
          select("Namecard", "card", ["Skyline", "Plum"], d.card) +
          check("Online artwork", "art", d.onlineArt !== false) +
          sm(
            "Loads original portraits from the publisher. Turn off for local art only.",
          ) +
          check("Reduce motion", "motion", d.reduced) +
          check("Haptic feedback", "haptic", d.haptics),
        (v) =>
          update((n) =>
            Object.assign(n, {
              theme: v.theme,
              card: v.card,
              onlineArt: !!v.art,
              reduced: !!v.motion,
              haptics: !!v.haptic,
            }),
          ),
      );
      break;
    case "about":
      sheet(
        "About Nightplume",
        hint(
          "An unofficial fan companion for Neverness to Everness. Independent of Hotta Studio, Perfect World and Neverless.",
        ) +
          hint(
            "No game sign-in. Entries are stored on this device. Public calendar and artwork requests exclude saved player fields.",
          ) +
          hint(
            "Nightplume 0.3.0 · Manual records only. No automatic account sync or reward claims.",
          ) +
          link("https://nte.perfectworld.com/en/", "Official Global site") +
          link("https://neverless.moe/", "Open Neverless") +
          link(rules.source, "Regional clocks") +
          link(rules.weekly, "Weekly reset") +
          link("https://gamewith.net/nte/74204", "Pull currencies") +
          link(
            "https://github.com/Aniketkumar-01/Nightplume",
            "Nightplume on GitHub",
          ),
      );
      break;
    case "backups":
      go(4, "Backups");
      break;
    case "archive":
      go(4, "Archive");
      break;
    case "reminders":
      go(4, "Reminders");
      break;
    case "alert": {
      const old = d.reminders[k],
        r = x.rows.find((z) => z.key === k);
      if (["daily", "weekly"].includes(k) && x.period.local && !old) {
        chooseServer(x);
        break;
      }
      const name =
        r?.name ||
        {
          daily: "Daily reset",
          weekly: "Weekly reset",
          pixels: "Character Pixels full",
        }[k] ||
        "Past event";
      sheet(
        name,
        select(
          "Notify before",
          "lead",
          {
            5: "5 minutes",
            15: "15 minutes",
            30: "30 minutes",
            60: "1 hour",
            180: "3 hours",
            720: "12 hours",
          },
          old?.lead || 30,
        ) +
          hint(
            "Enable device notifications or keep reminders inside the app.",
          ) +
          (k === "pixels"
            ? hint("Set Character Pixels on Home to estimate when they fill.")
            : "") +
          (old?.enabled ? btn("off:" + k, "Turn off reminder", "danger") : ""),
        async (v) => {
          const allowed = await permission(true);
          await update(
            (n) =>
              (n.reminders[k] = {
                enabled: true,
                lead: +v.lead,
                basis:
                  r?.server || ["daily", "weekly"].includes(k)
                    ? "server"
                    : r?.personal
                      ? "device"
                      : "absolute",
              }),
            allowed ? "Reminder enabled." : "Reminder saved inside Nightplume.",
          );
          u.alerts = allowed;
        },
        "Remind me",
      );
      break;
    }
    case "off":
      await update((n) => {
        delete n.reminders[k];
      });
      x.close(true);
      paint();
      break;
    case "quiet":
      sheet(
        "Quiet hours",
        check("Use quiet hours", "on", d.quiet.enabled) +
          input("From", "start", d.quiet.from, 'type="time" required') +
          input("Until", "end", d.quiet.to, 'type="time" required'),
        (v) =>
          update((n) => {
            if (v.start === v.end && v.on)
              throw Error("Choose different start and end times.");
            n.quiet = { enabled: !!v.on, from: v.start, to: v.end };
          }),
      );
      break;
    case "exportData":
      if (!x.demo)
        sheet(
          "Export data",
          hint("Save your profile, settings and progress in a JSON file.") +
            summary(d) +
            check("Include player UID", "uid") +
            check("Include build and event notes", "notes") +
            hint(
              "Anyone with the file can read it. Use a private folder outside Nightplume.",
            ),
          async (v) => {
            try {
              u.status = await saveBackupFile(
                makeBackup(d, { uid: !!v.uid, notes: !!v.notes }),
              );
            } catch (e) {
              throw Error(e.message);
            }
          },
          "Save backup",
        );
      break;
    case "importData":
      if (!x.demo) x.$("#backupInput").click();
      break;
    case "undoImport":
      if (x.previous)
        sheet(
          "Undo import?",
          summary(x.previous) + hint("Changes since the import will be lost."),
          () => x.restore(x.previous, null, "Your previous data was restored."),
          "Undo import",
        );
      break;
    case "discard":
      sheet(
        "Delete previous copy?",
        hint("Your current profile and exported files will be kept."),
        () => x.commit(d, "Undo copy removed.", null),
        "Delete previous copy",
      );
      break;
    case "reset":
      sheet(
        x.demo ? "Reset demo?" : "Clear local data?",
        hint(
          x.demo
            ? "Restore the original sample entries?"
            : "Delete all local records, older saves and reminders on this device? Files you exported will stay in your chosen folder.",
        ),
        x.reset,
        "Erase",
      );
      break;
    case "place":
    case "battle": {
      const area = op === "place",
        group = area ? "places" : "battles",
        v = d[group].find((r) => r.id === k);
      sheet(
        (v ? "Edit " : "Add ") + (area ? "area" : "run"),
        input(area ? "Area" : "Challenge", "name", v?.name) +
          (area
            ? num("Explored (%)", "percent", v?.percent || 0, 0, 100)
            : num("Score", "score", v?.score, 0, 999999999999) +
              num("Seconds", "seconds", v?.seconds, 1, 99999)) +
          (v
            ? btn("removeRecord:" + group + "/" + k, "Delete entry", "danger")
            : ""),
        (val) =>
          update(
            (n) =>
              (n[group][v ? d[group].indexOf(v) : n[group].length] = {
                id: k || newId(),
                name: val.name,
                ...(area
                  ? { percent: +val.percent }
                  : {
                      seconds: +val.seconds,
                      score: +val.score,
                      phase: v?.phase || "Current",
                    }),
              }),
          ),
      );
      break;
    }
    case "removeRecord": {
      const [list, id] = k.split("/");
      sheet(
        "Delete entry?",
        hint("Remove this record from your archive?"),
        () => update((n) => (n[list] = n[list].filter((v) => v.id !== id))),
        "Delete",
      );
      break;
    }
    case "nextPhase":
      sheet(
        "Start next phase?",
        hint("Current replaces Previous. Older records are removed."),
        () =>
          update(
            (n) =>
              (n.battles = n.battles
                .filter((v) => v.phase === "Current")
                .map((v) => ({ ...v, phase: "Previous" }))),
          ),
        "Start next phase",
      );
      break;
    default:
      return false;
  }
}
