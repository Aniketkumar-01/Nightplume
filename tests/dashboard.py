"""Offline production flows and a responsive smoke test of the bundled demo."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright
from profile import launch, save

def action(p,k):
    return p.locator('[data-a="'+k+'"]').first

def tap(p,k):
    action(p,k).click()

def field(p,k,value):
    p.locator('dialog [name='+k+']').fill(str(value))

def state(p):
    return p.evaluate("JSON.parse(localStorage.getItem('CapacitorStorage.nightplume-v2')).data")

def layout(p,n):
    p.evaluate("document.fonts.ready")
    assert p.evaluate("document.body.scrollWidth <= innerWidth"), n
    assert p.evaluate("Array.from(document.querySelectorAll('nav button span')).every(s=>s.scrollWidth<=s.parentElement.clientWidth+1)"), n
    assert p.evaluate("Array.from(document.querySelectorAll('nav button')).every(b=>b.offsetHeight>=44 && b.scrollWidth<=b.offsetWidth+1)"), n
    assert p.evaluate("!document.querySelector('dialog[open]') || document.querySelector('dialog').scrollWidth<=innerWidth"), n
    if os.getenv("SCREEN_DIR"):
        p.screenshot(path=Path(os.environ["SCREEN_DIR"])/(n+".png"))

with sync_playwright() as pw, TemporaryDirectory() as folder:
    with launch(pw.chromium,folder) as p:
        assert len(state(p)['tasks'])==3 and not state(p)['plans']
        tap(p,'server');save(p)
        tap(p,'task:tasks-1');tap(p,'task:tasks-1')
        assert not state(p)['checks']
        tap(p,'editTasks');tap(p,'up:tasks-1');tap(p,'hide:tasks-0');tap(p,'editTasks')
        expect(p.locator('.meter')).to_contain_text('0 of 2')
        tap(p,'routine:This week');tap(p,'taskEdit');field(p,'name','Finish week');save(p)
        p.get_by_role('button',name='Finish week').click()
        tap(p,'routine:Today');tap(p,'resources');field(p,'value',128);field(p,'city',200);save(p)
        assert state(p)['pixels']['value']==128 and state(p)['city']['value']==200
        tap(p,'tab:1');tap(p,'editEvent');field(p,'name','Test deadline');save(p)
        uid=state(p)['calendar'][0]['id']
        key='mine/'+uid
        tap(p,'calendar');tap(p,'event:'+key);tap(p,'alert:'+key);save(p)
        assert state(p)['reminders'][key]['enabled']
        tap(p,'event:'+key);tap(p,'editEvent:'+uid);field(p,'name','Revised deadline');save(p)
        tap(p,'event:'+key);save(p);assert state(p)['calendar'][0]['finished']
        tap(p,'section:Pull plan');tap(p,'balance');field(p,'a',1520);field(p,'d',3);save(p)
        expect(action(p,'balance')).to_contain_text('12 pulls')
        tap(p,'goal');field(p,'name','Next');field(p,'count',20);save(p)
        expect(p.locator('main')).to_contain_text('Choose a future deadline')
        tap(p,'patch:Next patch');tap(p,'editScenario');field(p,'days',21);save(p)
        assert list(state(p)['plansByPatch'].values())[0]['days']==21
        tap(p,'tab:2');p.fill('#search','black');tap(p,'character:Blackbird')
        tap(p,'favorite');tap(p,'level');field(p,'level',70);save(p)
        tap(p,'info:Materials')
        if action(p,'materialGoal').count():
            tap(p,'materialGoal')
            expect(p.locator('[name=from]')).to_have_value('70')
            p.check('dialog [name=pinned]');save(p)
            tap(p,'stock:0');field(p,'earned',30);save(p)
            assert state(p)['stock']['0']==30
            p.locator('button[data-a^="finish:"]').click();p.locator('dialog .primary').click()
            expect(p.locator('dialog [role=alert]')).to_contain_text('missing')
            tap(p,'close')
        assert p.evaluate("window.nightplumeBack()")
        expect(p.locator('#search')).to_have_value('black')
        tap(p,'tab:3');tap(p,'newBuild');field(p,'name','Blackbird');field(p,'label','Test current')
        field(p,'atk',2280);field(p,'rate',64.5);field(p,'hp',0);field(p,'notes','SECRET_VALUE')
        save(p)
        first=state(p)['plans'][0]['id']
        tap(p,'duplicate:'+first);field(p,'atk',2210);field(p,'rate',75.2);save(p)
        tap(p,'buildSection:Compare')
        expect(p.locator('table')).to_contain_text('+10.7 pp')
        expect(p.locator('table')).to_contain_text('-70')
        tap(p,'sharePair')
        p.uncheck('dialog [name=atk]')
        visible=p.locator('.share').get_attribute('aria-label')
        assert 'SECRET_VALUE' not in visible and 'ATK' not in visible and '10.7 pp' in visible
        p.evaluate("""Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('Cancelled','AbortError'))});Object.defineProperty(navigator,'canShare',{value:()=>true})""")
        p.locator('dialog .primary').click()
        expect(p.locator('dialog button.primary')).to_be_enabled()
        expect(p.locator('dialog .share')).to_be_visible()
        tap(p,'close');tap(p,'tab:4');tap(p,'reminders');tap(p,'alert:daily');save(p)
        expect(p.locator('main')).to_contain_text('In-app reminders only')
        tap(p,'quiet');p.check('dialog [name=on]');save(p)
        assert state(p)['quiet']['enabled']
        tap(p,'tab:4');tap(p,'archive');tap(p,'place');field(p,'name','Test');field(p,'percent',95);save(p)
        assert state(p)['places'][0]['percent']==95
        tap(p,'tab:4');tap(p,'edit');field(p,'nickname','Unsaved')
        p.once("dialog",lambda dialog:dialog.dismiss())
        p.evaluate("window.nightplumeBack()");expect(p.locator('[name=nickname]')).to_have_value('Unsaved')
        p.once("dialog",lambda dialog:dialog.accept())
        p.evaluate("window.nightplumeBack()");expect(p.locator('dialog')).not_to_be_visible()
        assert len(state(p)['plans'])==2
        print("Production guest, tasks, materials, backup-ready records, comparison, cancel, reminders and Back passed")

    b=pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),args=['--no-sandbox'])
    p=b.new_page(reduced_motion='reduce')
    p.clock.set_fixed_time("2026-12-30T10:00:00Z")
    p.set_default_timeout(4000)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
    p.goto(Path('.preview/Nightplume-Dashboard.html').resolve().as_uri())
    expect(p.locator('.demo')).to_contain_text('Sample data')
    for w,h,size in [(320,568,100),(360,720,100),(390,844,100),(430,932,100),(820,390,100),(768,1024,100),(360,760,135)]:
        p.set_viewport_size({"width":w,"height":h})
        p.evaluate("v=>document.documentElement.style.fontSize=v",str(size)+'%')
        for i in range(5):
            tap(p,'tab:'+str(i))
            layout(p,f"{w}-{size}-{i}")
            if i==1:
                tap(p,'section:Pull plan');layout(p,f"{w}-{size}-goal")
                tap(p,'section:Events')
            if i==2:
                tap(p,'character:Blackbird');layout(p,f"{w}-{size}-detail");tap(p,'back')
                expect(p.locator('#search')).to_be_visible()
            if i==3:
                tap(p,'buildSection:Compare');layout(p,f"{w}-{size}-compare")
    tap(p,'tab:1');tap(p,'event:1.6/banner-nitsa');tap(p,'goal:1.6/banner-nitsa');save(p)
    expect(p.locator('.pullTrack')).to_be_visible()
    tap(p,'breakdown');tap(p,'event:1.6/anomaly-rumble')
    field(p,'a',160);p.select_option('[name=how]','add');save(p)
    expect(action(p,'balance')).to_contain_text('13 pulls')
    tap(p,'undoClaim');expect(action(p,'balance')).to_contain_text('12 pulls')
    assert not errors,errors
    assert p.evaluate("localStorage.getItem('CapacitorStorage.nightplume-v2')===null")
    b.close()
    print('Demo isolation, banner, claim, undo, 7 viewport and font combinations passed')
