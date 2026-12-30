"""Build a small factual feed from public Global notices. No player data."""
import json
from copy import deepcopy
import re
import subprocess
import sys
import unicodedata
from datetime import datetime, timedelta, timezone
from html import unescape
from pathlib import Path

NEWS = "https://nte.perfectworld.com/en/article/news/gamenews/"
STEAM = "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=4508340&count=60&maxlength=0&format=json"
TRACKER = "https://www.ntebuild.com/pull-count"
FORECAST = "https://gachafans.com/nte/news/version-1-6-events-free-annulith-and-rolls"
ZONE = timezone(timedelta(hours=8))
ROOT = Path(__file__).resolve().parents[1]


def fetch(url):
    return subprocess.check_output(["curl", "-fsSL", "--proto", "=https", "--max-time", "25",
        "--max-filesize", "5000000", "--retry", "2", "-A", "Nightplume/1.0 (public event calendar)",
        url]).decode("utf-8")


def slug(s):
    ascii_name = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub("[^a-z0-9]+", "-", ascii_name.lower().replace("'", "")).strip("-")


def clean(html):
    return unescape(re.sub(r"<[^>]*>|\[/?(?:p|b|h[1-6])\]", "", html)).strip()


def notices():
    found = []
    try:
        for item in json.loads(fetch(STEAM))["appnews"]["newsitems"]:
            if item["feedname"] != "steam_community_announcements" or item["appid"] != 4508340:
                continue
            if not re.search("Update Notice|Server Maintenance Notice", item["title"], re.I):
                continue
            text = item["contents"].replace("[/p]", "\n")
            found.append((item["title"], text, "https://store.steampowered.com/news/app/4508340/view/" + item["gid"]))
    except (KeyError, ValueError, subprocess.CalledProcessError) as error:
        print("Steam notices unavailable", type(error).__name__)
    try:
        index = fetch(NEWS + "index.html")
        for date, code, title in re.findall(r'href="/en/article/news/gamenews/(\d{8})/(\d+)\.html"[^>]*>.*?<h2[^>]*>([^<]+)', index, re.S):
            if not re.search("Update Notice|Server Maintenance Notice", title, re.I):
                continue
            url = NEWS + date + "/" + code + ".html"
            body = re.sub(r"<br\s*/?>|</p>", "\n", fetch(url), flags=re.I)
            found.append((title, body, url))
    except (ValueError, subprocess.CalledProcessError) as error:
        print("Publisher index unavailable", type(error).__name__)
    return found


def iso(dt):
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")


def month(name):
    return datetime.strptime(name[:3], "%b").month


def dates(line, release):
    # Keep server-clock timestamps explicitly floating. Do not convert them to UTC.
    clock = line.lower().endswith("(server time)")
    if not clock and not re.search(r"\(UTC\+8\)$", line, re.I):
        return None
    fields = re.findall(r"([A-Za-z]{3,9}) (\d{1,2})(?:, (20\d\d))?(?:,? (\d\d?):(\d\d)| \(after update\))", line, re.I)
    if len(fields) != 2:
        return None
    times = []
    for name, d, y, h, m in fields:
        mo = month(name)
        yr = int(y) if y else release.year + int(mo < release.month - 6)
        dt = datetime(yr, mo, int(d), int(h or release.hour), int(m or release.minute), tzinfo=ZONE)
        times.append(dt)
    times[1] += timedelta(minutes=1)  # end of the listed 05:59 minute
    if not timedelta(0) < times[1] - times[0] <= timedelta(days=100):
        return None
    fmt = (lambda dt: dt.strftime("%Y-%m-%dT%H:%M")) if clock else iso
    return dict(start=fmt(times[0]), end=fmt(times[1]), server=clock)


def parse_notice(title, html, url):
    text = clean(html).replace("“", '"').replace("”", '"').replace("’", "'")
    v = re.search(r"Version (\d+\.\d+)", title, re.I)
    stamp = re.search(r"(?:Maintenance Period|Duration):\s*([A-Za-z]+) (\d+), (20\d\d), (\d+):(\d+)\s*[–—-]\s*(\d+):(\d+) \(UTC\+8\)", text)
    if not stamp:
        return None
    mo, d, y, h, m, eh, em = stamp.groups()
    opening = datetime(int(y), month(mo), int(d), int(eh), int(em), tzinfo=ZONE)
    cutoff = opening.replace(hour=int(h), minute=int(m))
    rows = []
    mail = re.findall(r"● (?:Maintenance |Bug Fix )?Compensation:\s*Annulith [x×]([\d,]+)", text, re.I)
    if mail:
        rows.append(dict(id="mail-"+opening.date().isoformat(), name="Update mail · "+opening.strftime("%b %d"),
            kind="mail", a=sum(int(x.replace(",", "")) for x in mail), start=iso(opening),
            note="Check in-game mail. Eligibility may require a character created before "+cutoff.strftime("%b %d, %H:%M UTC+8")+"."))
    for block in re.split(r"●\s*", text)[1:]:
        heading = re.match(r'"([^"\n]{1,80})"\s+(?:Limited-Time|Login|Sign-In) Event', block, re.I)
        period = re.search(r"Duration:\s*([^\n]+)", block)
        if not heading or not period:
            continue
        span = dates(period[1].strip(), opening)
        if not span:
            continue
        name = heading[1]
        row = dict(id=slug(name), name=name, kind="event", **span)
        details = re.search(r"Details:\s*([^\n]+)", block)
        if details:
            rewards = []
            for currency, key in [("Annulith","a"), ("Solid Dice","d")]:
                if currency in details[1]:
                    rewards.append(currency)
                amount = re.findall(currency + r" [x×]([\d,]*\d)", details[1])
                if len(amount)==1 and not re.search("purchase|chance|random|pay |top.up|spend ",details[1],re.I):
                    row[key] = int(amount[0].replace(",", ""))
            if rewards:
                row["note"] = "Rewards include " + " and ".join(rewards) + ". Check the notice for requirements."
        if row["id"]:
            rows.append(row)
    until = max((r["end"] for r in rows if "end" in r and not r["server"]), default=None)
    for row in rows:
        row.update(source=url, tier="official")
    return dict(version=v[1] if v else "", start=iso(opening), end=until, rows=rows, source=url)


def reported(html):
    # Only use explicit, per-event quantities for the version in the page heading.
    title = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
    v = title and re.search(r"NTE (\d+\.\d+) Pull Count", clean(title[1]))
    out = {}
    if v:
        for block in re.findall(r"<li\b[^>]*>(.*?)</li>", html, re.S):
            tag = re.search(r'href="/events/[^"]+">([^<]+)</a>', block)
            amounts = re.findall(r">([\d,]+) (Annulith|Solid Dice)</p>\s*$", block)
            if tag and len(amounts) == 1 and not re.search(r"estimate|expected|paid|projection", clean(block), re.I):
                n, kind = amounts[0]
                out[slug(tag[1])] = {"a" if kind=="Annulith" else "d":int(n.replace(",",""))}
    if html and not v:
        print("::warning::Community tracker layout changed. Keeping saved reports.")
    return (v[1] if v else ""), out


def check_sources(parts, previous):
    # Match by the maintenance instant, not the time a news site posted the article.
    by_time = {}
    for part in parts:
        k = part["version"], part["start"]
        seen = by_time.setdefault(k, {})
        incoming = {row["id"]: row for row in part["rows"]}
        if len(incoming) != len(part["rows"]):
            raise ValueError("Duplicate identifiers in a notice. Review source layout.")
        for key, entry in incoming.items():
            if key in seen:
                for field in ("start", "end", "server", "a", "d"):
                    if field in entry and field in seen[key] and entry[field] != seen[key][field]:
                        raise ValueError("Publisher notices disagree for " + key)
            seen[key] = {**seen.get(key, {}), **entry}
    for patch in previous.get("patches", []):
        for source in set(row.get("source") for row in patch["rows"]):
            if not source or source == FORECAST:
                continue
            expected = {row["id"] for row in patch["rows"] if row.get("source") == source}
            revisions = [p for p in parts if p["source"] == source]
            if revisions:
                actual = {r["id"] for p in revisions for r in p["rows"]}
                if len(expected - actual) > 0.3 * len(expected):
                    raise ValueError("Notice lost too many rows. Review source layout.")
                if expected - actual:
                    print("::warning::Some events disappeared. Preserving their saved entries.")


def build(items, tracker, previous):
    reviewed = json.loads((ROOT/"data/reviewed.json").read_text())
    patches = {p["version"]:deepcopy(p) for p in previous.get("patches", [])}
    parsed = [p for item in items if (p:=parse_notice(*item))]
    if len(parsed) < len(items):
        print("::warning::One or more articles could not be parsed. Check notice formatting.")
    check_sources(parsed, previous)
    version, amounts = reported(tracker)
    if not any((p["version"] and p["end"]) or
               (not p["version"] and any(q["start"] <= p["start"] < q["end"] for q in patches.values()))
               for p in parsed):
        raise ValueError("No parseable Global update notice. Keeping previous feed.")
    for part in sorted(parsed, key=lambda p:(p["start"],p["source"].startswith(NEWS))):
        if part["version"] and part["end"]:
            k = part["version"]
            if k not in patches:
                patches[k] = dict(part, rows=[])
            if part["start"] <= patches[k]["start"]:
                patches[k].update(start=part["start"], end=part["end"], source=part["source"])
        elif not part["version"]:
            match = [p for p in patches.values() if p["start"] <= part["start"] < p["end"]]
            if not match:
                continue
            k = max(match, key=lambda p:p["start"])["version"]
        else:
            continue
        patch = patches[k]
        extra = reviewed.get(k,{})
        patch["title"] = extra.get("title","")
        rows = {r["id"]:r for r in patch["rows"]}
        for row in part["rows"]:
            key = row["id"]
            old = rows.get(key, {})
            if key in extra.get("notes",{}):
                row["note"] = extra["notes"][key]
            if not ("a" in row or "d" in row):
                if old.get("tier") in ("reported", "estimate"):
                    for field in ("a","d","tier","rewardSource"):
                        if field in old:
                            row[field] = old[field]
            rows[key] = row
        for key, amount in amounts.items():
            r = rows.get(key)
            if version==k and r and (r["tier"]!="official" or not ("a" in r or "d" in r)):
                r.update(**amount, tier="reported", rewardSource=TRACKER)
        for entry in extra.get("rows",[]):
            key=entry["id"]
            if key not in rows and "name" not in entry:
                continue
            r = rows.setdefault(key,dict(entry,kind=entry.get("kind","event"),source=FORECAST))
            if r.get("tier")=="reported" or (r.get("tier")=="official" and ("a" in r or "d" in r)):
                continue
            r.update({field:entry[field] for field in ("a","d") if field in entry},tier="estimate",rewardSource=FORECAST)
        patch["rows"] = list(rows.values())
        patch["region"] = "Global"
        if extra:
            if extra.get("region") != "Global":
                raise ValueError("Missing Global review")
            patch["reviewed"] = extra["reviewed"]
            for key in ("banners", "codes"):
                patch[key] = extra.get(key, [])
            for row in patch["rows"]:
                details = extra.get("details", {}).get(row["id"], {})
                for field in ("claimEnd", "loginDays", "repeat", "milestones", "unlock"):
                    if field in details:
                        row[field] = details[field]
                    else:
                        row.pop(field, None)
        for row in patch["rows"]:
            row["dateTier"] = "estimate" if row.get("source") == FORECAST else "official"
    return dict(schema=1, checked=iso(datetime.now(timezone.utc)),
                patches=sorted(patches.values(), key=lambda p:p["start"])[-4:])


if __name__=="__main__":
    output = Path(sys.argv[1])
    prior = json.loads(output.read_text()) if output.exists() else {}
    try:
        tracker = fetch(TRACKER)
    except subprocess.CalledProcessError:
        tracker = ""
    result = build(notices(), tracker, prior)
    print([(p["version"],len(p["rows"])) for p in result["patches"]])
    # Validate before replacing the file. Keep v1 readers working with additive metadata.
    validate = """import {safeUpdate} from './rewards.js';
import fs from 'node:fs';
const [candidate,prior] = JSON.parse(fs.readFileSync(0,'utf8'));
if (!safeUpdate(candidate,prior.patches?prior:null)) process.exit(1)"""
    subprocess.run(["node", "--input-type=module", "-e", validate], cwd=ROOT,
                   input=json.dumps([result, prior]), text=True, check=True)
    staging = output.with_suffix(".json.new")
    staging.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    staging.replace(output)
