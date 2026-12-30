"""Round trip personal data between two offline installs of the production build."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright
from profile import UID, edit, fail_next_write, launch, open_profile, save


def button(page, label):
    return page.get_by_role("button", name=label, exact=True)


def shot(page, label):
    if os.getenv("SCREEN_DIR"):
        page.screenshot(path=str(Path(os.getenv("SCREEN_DIR")) / f"{label}.png"))
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert page.evaluate("!document.querySelector('dialog[open]') || document.querySelector('dialog').scrollWidth <= innerWidth")


def export(page, private=False):
    button(page, "Export data").click()
    if private:
        page.locator("dialog input[type=checkbox]").first.check()
        page.locator("dialog input[type=checkbox]").last.check()
        shot(page, "export")
    with page.expect_download() as pending:
        button(page, "Save backup").click()
    downloaded = pending.value
    assert downloaded.suggested_filename.startswith("Nightplume-")
    assert downloaded.suggested_filename.endswith(".json")
    return downloaded.path().read_bytes()


def choose(page, raw):
    with page.expect_file_chooser() as picker:
        button(page, "Import data").click()
    picker.value.set_files({"name": "saved.json", "mimeType": "application/json", "buffer": raw})


def snapshot(page):
    return stored(page)["data"]


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('CapacitorStorage.nightplume-v2'))")


with sync_playwright() as pw, TemporaryDirectory() as old, TemporaryDirectory() as new:
    with launch(pw.chromium, old) as p:
        p.get_by_role("button", name="Spend Character Pixels").click()
        open_profile(p)
        edit(p)
        p.fill("[name=nickname]", "RavenTest")
        p.fill("[name=uid]", UID)
        p.select_option("[name=region]", "Europe")
        p.select_option("[name=favorite]", "Mint")
        save(p)
        p.locator("[data-a=appearance]").click()
        p.locator("[name=art]").uncheck()
        save(p)
        button(p, "Builds").click()
        p.locator("[data-a=newBuild]").first.click()
        p.fill("[name=name]", "Blackbird")
        p.fill("[name=notes]", "Do not include by default")
        p.fill("[name=rate]", "70.5")
        save(p)
        open_profile(p)
        p.locator("[data-a=backups]").click()
        shot(p, "profile")
        redacted = export(p)
        assert UID.encode() not in redacted and b"Do not include" not in redacted
        raw = export(p, private=True)
        original = snapshot(p)
        assert json.loads(raw)["data"] == original
        assert UID.encode() in raw and b"Do not include" in raw
        open_profile(p)
        button(p, "Clear local data").click()
        p.locator("dialog .primary").click()
        expect(p.locator("dialog")).to_contain_text("Your game server")
        assert snapshot(p)["uid"] == ""

    with launch(pw.chromium, new) as p:
        open_profile(p)
        edit(p)
        p.fill("[name=nickname]", "SecondName")
        save(p)
        previous = snapshot(p)
        p.locator("[data-a=backups]").click()
        choose(p, b"Not JSON")
        expect(p.locator("#backupStatus")).to_contain_text("unreadable")
        choose(p, b"{" + b"x" * (2 * 1024 * 1024))
        expect(p.locator("#backupStatus")).to_contain_text("2 MB")
        choose(p, raw)
        expect(p.locator("dialog")).to_contain_text("RavenTest")
        expect(p.locator("dialog")).to_contain_text("UID included")
        shot(p, "import")
        button(p, "Close").click()
        assert snapshot(p) == previous
        p.set_viewport_size({"width": 320, "height": 568})
        choose(p, raw)
        expect(p.locator("dialog")).to_be_visible()
        shot(p, "compact")
        fail_next_write(p)
        button(p, "Replace my data").click()
        expect(p.locator("dialog [role=alert]")).to_be_visible()
        assert snapshot(p) == previous
        save(p)
        expect(p.locator("#notice")).to_contain_text("Backup imported")
        assert stored(p) == {"data": original, "previous": previous}
        assert b"SecondName" not in export(p)

    with launch(pw.chromium, new) as p:
        expect(p.get_by_role("button", name="Spend Character Pixels")).to_have_attribute("aria-pressed", "true")
        open_profile(p)
        expect(p.locator(".profileBanner strong")).to_have_text("RavenTest")
        assert snapshot(p)["onlineArt"] is False
        p.locator("[data-a=backups]").click()
        shot(p, "restored")
        button(p, "Undo import").click()
        save(p)
        assert snapshot(p) == previous
        choose(p, redacted)
        expect(p.locator("dialog")).to_contain_text("UID omitted")
        save(p)
        assert snapshot(p)["plans"][0]["notes"] == ""
        assert snapshot(p)["uid"] == ""
        button(p, "Delete previous copy").click()
        save(p)
        assert stored(p)["previous"] is None
        choose(p, raw)
        expect(p.locator("dialog")).to_be_visible()
        save(p)
        open_profile(p)
        button(p, "Clear local data").click()
        p.locator("dialog .primary").click()
        expect(p.locator("dialog")).to_contain_text("Your game server")
        assert stored(p)["previous"] is None
        assert snapshot(p)["plans"] == []

print("Offline export, private fields, clean install, errors, cancel, retry, restore, undo and erase passed")
