"""Run after python preview.py. Exercise the same shared controls as the native builds."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 390, "height": 800}, has_touch=True,
                            is_mobile=True, reduced_motion="no-preference")
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith("file:") else r.abort())
    page.goto(Path(".preview/Nightplume-Dashboard.html").resolve().as_uri())
    page.wait_for_selector("nav button")
    page.evaluate("document.fonts.ready")

    def control(action):
        return page.locator(f'[data-a="{action}"]').first

    def changes(action):
        # Inspect the animation synchronously, even on slower CI machines.
        return page.evaluate("""key => {
            const button = document.querySelector('[data-a="'+key+'"]')
            button.click()
            return Promise.resolve().then(() => document.getAnimations()
                .filter(a => a.id === 'tap-spring' && a.effect.target.isConnected).length)
        }""", action)

    def settle():
        page.wait_for_function("!document.getAnimations().some(a => a.id === 'tap-spring')")

    page.evaluate("""() => {
        window.activations = []
        document.addEventListener('click', e => {
          if (!e.target.closest('button')) return
          requestAnimationFrame(() => activations.push(document.getAnimations()
            .filter(a=>a.id === 'tap-spring' && a.effect.target.isConnected)
            .map(a=>[a.effect.target.localName,a.effect.target.getAttribute('class'),
                     a.effect.getTiming().duration,a.effect.target.closest('button').dataset.a])))
        })
    }""")
    control("tab:1").tap()
    page.wait_for_function("activations.length === 1")
    assert page.evaluate("activations[0]") == [["svg", None, 220, "tab:1"]], page.evaluate("activations")
    settle()
    control("tab:0").press("Enter")
    page.wait_for_function("activations.length === 2")
    assert page.evaluate("activations[1][0][3]") == "tab:0"
    settle()
    task = control("task:tasks-2")
    bounds = task.bounding_box()
    task.tap()
    page.wait_for_function("activations.length === 3")
    assert page.evaluate("activations[2]") == [["span", "tick", 220, "task:tasks-2"]]
    settle()
    assert task.bounding_box() == bounds and task.get_attribute("aria-pressed") == "true"
    assert page.evaluate("""() => {
        for(let i=0;i<4;i++) document.querySelector('[data-a="tab:2"]').click()
        return document.getAnimations().filter(a=>a.id==='tap-spring').length
    }""") == 1
    settle()
    control("tab:0").click()
    edit = control("editTasks")
    edit.hover()
    page.mouse.down()
    page.wait_for_function("""() => {
        const style = getComputedStyle(document.querySelector('[data-a="editTasks"]'))
        return style.scale === '0.96' && style.transform === 'none'
    }""")
    page.mouse.up()
    settle()
    assert control("up:tasks-0").is_disabled()
    assert changes("up:tasks-0") == 0
    control("editTasks").click()
    settle()

    # A scroll starting on a task must never count as a completed tap.
    cdp = page.context.new_cdp_session(page)
    box = task.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    for kind, offset in [("touchStart", 0), ("touchMove", 60), ("touchMove", 110), ("touchCancel", None)]:
        points = [] if offset is None else [{"x": x, "y": y - offset}]
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    assert task.get_attribute("aria-pressed") == "true"
    assert page.evaluate("!document.getAnimations().some(a=>a.id==='tap-spring')")

    page.emulate_media(reduced_motion="reduce")
    assert changes("tab:4") == 0
    assert control("tab:4").get_attribute("aria-current") == "page"
    page.emulate_media(reduced_motion="no-preference")
    control("appearance").click()
    page.check('[name="motion"]')
    page.locator("dialog .primary").click()
    page.wait_for_selector("html.reduced")
    assert changes("tab:0") == 0
    assert not errors, errors
    browser.close()
    print("Tap feedback passed for touch, keyboard, redraw, repeat, hold, disabled, scroll and both reduced-motion settings.")
