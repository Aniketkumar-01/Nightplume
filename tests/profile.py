"""Exercise the production build across real browser restarts with all remote requests blocked."""
import os
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ORIGIN = "https://nightplume.test/"
UID = "000012349999"


@contextmanager
def launch(browser, directory):
    context = browser.launch_persistent_context(
        directory,
        executable_path=os.getenv("CHROME_PATH"),
        args=["--no-sandbox"],
        viewport={"width": 360, "height": 760},
        reduced_motion="reduce",
    )
    errors, remote = [], []

    def intercept(route):
        request = route.request
        if request.url.startswith(ORIGIN):
            path = urlsplit(request.url).path.lstrip("/") or "index.html"
            return route.fulfill(path=Path("dist") / path)
        remote.append((request.url, request.post_data, request.headers))
        route.abort()

    try:
        page = context.pages[0] if context.pages else context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", intercept)
        page.goto(ORIGIN)
        expect(page.locator("nav [aria-current=page]")).to_have_accessible_name("Home")
        expect(page.locator(".meter")).to_be_visible()
        if page.locator("dialog[open]").count():
            expect(page.locator("dialog")).to_contain_text("Your game server")
            page.locator("[data-a=skipServer]").click()
        expect(page.locator("dialog")).not_to_be_visible()
        yield page
        assert not errors, errors
        for value in (UID, "RavenTest", "SecondName"):
            assert value not in str(remote), "Local profile data appeared in a request"
    finally:
        context.close()


def open_profile(page):
    page.locator("nav").get_by_role("button", name="Profile", exact=True).click()


def edit(page):
    page.get_by_role("button", name="Edit profile").click()


def save(page):
    page.locator("dialog .primary").click()
    expect(page.locator("dialog")).not_to_be_visible()


def fail_next_write(page):
    page.evaluate("""() => {
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
            if (key === "CapacitorStorage.nightplume-v2") {
                Storage.prototype.setItem = set;
                throw new DOMException("Storage full", "QuotaExceededError");
            }
            return set.call(this, key, value);
        };
    }""")


if __name__ == "__main__":
    with sync_playwright() as pw, TemporaryDirectory() as directory:
        with launch(pw.chromium, directory) as page:
            page.get_by_role("button", name="Spend Character Pixels").click()
            open_profile(page)
            edit(page)
            page.fill("[name=nickname]", "RavenTest")
            page.fill("[name=uid]", UID)
            page.select_option("[name=region]", "Europe")
            page.select_option("[name=favorite]", "Mint")
            save(page)

        with launch(pw.chromium, directory) as page:
            expect(page.get_by_role("button", name="Spend Character Pixels")).to_have_attribute("aria-pressed", "true")
            open_profile(page)
            edit(page)
            for field, value in (("nickname", "RavenTest"), ("uid", UID), ("region", "Europe"), ("favorite", "Mint")):
                expect(page.locator(f"dialog [name={field}]")).to_have_value(value)

            # Simulate a one-time failure in the Preferences web adapter.
            fail_next_write(page)
            page.fill("[name=nickname]", "SecondName")
            page.locator("dialog .primary").click()
            expect(page.locator("dialog [role=alert]")).to_be_visible()
            expect(page.locator(".profileBanner strong")).to_have_text("RavenTest")
            expect(page.locator("dialog [name=nickname]")).to_have_value("SecondName")
            save(page)

        with launch(pw.chromium, directory) as page:
            open_profile(page)
            expect(page.locator(".profileBanner strong")).to_have_text("SecondName")
            page.get_by_role("button", name="Clear local data").click()
            page.locator("dialog .primary").click()
            expect(page.locator("dialog")).to_contain_text("Your game server")

        with launch(pw.chromium, directory) as page:
            open_profile(page)
            edit(page)
            expect(page.locator("[name=nickname]")).to_have_value("")
            expect(page.locator("[name=uid]")).to_have_value("")

    print("Local profile restart, offline access, failed save, retry and erase passed")
