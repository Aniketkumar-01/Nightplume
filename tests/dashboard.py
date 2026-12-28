from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 def click(name):p.get_by_role('button',name=name,exact=True).first.click()
 def open1(name):p.locator('.tools').get_by_text(name,exact=True).click()
 def home():p.locator('nav [aria-label=Home]').click()
 def fill(k,v):p.fill('[name='+k+']',str(v))
 def check():p.wait_for_timeout(210);assert p.evaluate('document.body.scrollWidth<=innerWidth')
 def save():p.locator('dialog .primary').click();p.locator('dialog').wait_for(state='hidden')
 def quick(act):click('Add');p.locator('.quickMenu').get_by_text(act,exact=True).click()
 for demo in [True,False]:
  p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(2800)
  p.route('https://nte.perfectworld.com/**',lambda route:route.abort())
  p.add_init_script("Date.now=()=>Date.parse('2026-12-28T18:00Z')")
  p.route('https://raw.githubusercontent.com/**',lambda route:route.fulfill(path=Path('data/feed.json'),headers={'Access-Control-Allow-Origin':'*'},content_type='application/json'))
  if not demo:
   def serve(route):
    path=route.request.url.split('https://nightplume.test/')[1] or 'index.html'
    route.fulfill(path=Path('dist')/path)
   p.route('https://nightplume.test/**',serve)
  p.goto(Path('.preview/Nightplume-Dashboard.html').absolute().as_uri() if demo else 'https://nightplume.test/')
  p.locator('.tools').wait_for()
  assert ('Demo' if demo else 'Local') in p.locator('header').inner_text()
  for w in ([320,360,390,430,768] if not demo else [390]):
   p.set_viewport_size({'width':w,'height':800})
   for t in ['Pulls','Builds','Profile','Home']:
    p.locator('nav [aria-label='+t+']').click();check()
   for t in ['Characters','Calendar','Exploration','Records','Guides']:
    open1(t);check();click('Back');p.locator('.tools').wait_for()
  print('responsive passed',demo,flush=True)
  p.set_viewport_size({'width':390,'height':844})
  open1('Characters');assert p.locator('.grid button').count()==27
  click('Filters');p.select_option('[name=type]','Psyche');save();assert p.locator('.grid button').count()==5
  fill('search','haniel');p.locator('.grid button').click();fill('level',64);save();click('Mine')
  assert '64' in p.locator('#grid').inner_text()
  p.locator('.grid button').click();click('Add build');fill('arc','Test arc');save();click('Back')
  p.locator('.tools').wait_for()
  click('Spend stamina')
  quick('Add task');fill('name','Daily test');save()
  quick('Plan pulls')
  def pulls():return p.locator('.pullCard strong').inner_text()
  assert pulls()=='82'
  click('Official only');assert pulls()=='13'
  click('No estimates');assert pulls()=='20'
  click('All sources')
  event=p.locator('[data-a="reward:1.6/anomaly-rumble"]').first
  event.click();fill('a',300);save()
  assert 'Left · 300 Annulith' in event.inner_text()
  click('Refresh');p.locator('.feedStatus button').get_by_text('Refresh').wait_for()
  assert 'Left · 300 Annulith' in event.inner_text()
  click('Next patch');click('Edit');fill('days',30);save()
  assert pulls()=='78'
  click('This patch');home();open1('Calendar')
  assert 'Left · 300 Annulith' in event.inner_text()
  event.click();click('Mark all collected')
  assert 'Collected' in event.inner_text()
  home();p.locator('.tools').wait_for()
  quick('Add build');fill('name','My build');fill('rate',62.5);fill('atk',2300);fill('notes','my own notes');save()
  target=p.locator('.buildCard').filter(has_text='My build')
  target.get_by_text('Duplicate',exact=True).click()
  assert p.locator('[name=rate]').input_value()=='62.5'
  assert p.locator('#list-arc option').count()>=55
  fill('rate',71.6);fill('atk',2180);fill('label','Alternate');save()
  target.first.get_by_text('Compare',exact=True).click()
  assert '+9.1 pp' in p.locator('.compare').inner_text()
  assert '-120' in p.locator('.compare').inner_text()
  click('Done')
  target.last.get_by_text('Edit',exact=True).click()
  assert p.locator('[name=notes]').input_value()=='my own notes'
  save()
  assert 'Test arc' in p.text_content('main')
  quick('Add event');fill('name','Test event');p.select_option('[name=kind]','Banners');save()
  click('Events');assert 'Test event' not in p.text_content('main')
  click('Banners');p.get_by_text('Test event',exact=True).click();click('Edit banner');fill('name','Revised banner');save()
  home();open1('Exploration');click('Add area');fill('name','Test area');fill('percent',101)
  assert not p.locator('dialog form').evaluate('(e)=>e.checkValidity()')
  fill('percent',67);save()
  home();open1('Records');click('Add run');fill('name','Run A');fill('score',50000);fill('seconds',82);save()
  click('Start next phase');save();click('Previous')
  assert 'Run A' in p.text_content('main')
  p.wait_for_timeout(180);p.reload();p.locator('.tools').wait_for()
  assert 'Daily test' in p.text_content('main')
  click('Builds');assert target.count()==2
  assert 'Alternate' in target.last.inner_text()
  home()
  for t,v in [('Exploration','67%'),('Calendar','Revised banner'),('Characters','64'),('Records','Run A')]:
   open1(t)
   if t=='Records':click('Previous')
   assert v in p.text_content('main'),(t,p.text_content('main'))
   home()
  quick('Plan pulls')
  assert 'Collected' in event.inner_text()
  click('Next patch');assert pulls()=='78'
  assert not errors,errors
  print('all UI and saved data tests passed',demo,flush=True)
  p.close()
 # Navigation and sheets in an offline, reduced-motion phone viewport.
 p=b.new_page(viewport={'width':360,'height':610},reduced_motion="reduce")
 p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route("https://nte.perfectworld.com/**", lambda route: route.abort())
 p.route("https://raw.githubusercontent.com/**", lambda route:route.abort())
 p.goto(Path('.preview/Nightplume-Dashboard.html').absolute().as_uri())
 p.locator('.daily').wait_for()
 assert not p.locator('.loading').count()
 p.evaluate('window.scrollTo(0,310)')
 y=p.evaluate('scrollY')
 p.locator('.panel [data-a="open:calendar"]').click()
 click("Banners")
 p.locator('.line').first.click()
 assert p.locator('dialog').get_attribute('aria-label')=='Banner details'
 click('Edit banner')
 fill('notes','Rewards <saved> & ready')
 save()
 assert p.locator('[data-a="category:Banners"]').get_attribute("aria-pressed")=="true"
 p.locator('.line').first.click()
 assert 'Rewards <saved> & ready' in p.locator('dialog').inner_text()
 click("Done")
 click('Back')
 p.locator('.daily').wait_for()
 assert p.evaluate('scrollY')==y
 click('Profile')
 click('Edit profile')
 fill('nickname','Raven')
 p.select_option('[name=favorite]','Mint')
 save()
 p.locator('[name=onlineArt]').uncheck()
 home()
 assert p.evaluate('scrollY')==y
 click('Progress')
 assert p.locator('.summary').is_visible()
 click('Today')
 assert p.evaluate('scrollY')==y
 home()
 open1('Characters')
 click('Filters')
 p.select_option('[name=rank]','A')
 p.select_option('[name=type]','Psyche')
 save()
 assert p.locator('.grid button').count()==2
 assert p.locator('img').count()==0
 p.go_back()
 p.locator('.daily').wait_for()
 open1('Characters')
 assert p.locator('.grid button').count()==2
 p.locator('.filter').click()
 click('Reset')
 save()
 assert p.locator('.grid button').count()==27
 click('Profile')
 p.locator('.profileBanner').wait_for()
 p.reload()
 click('Profile')
 assert 'Raven' in p.locator('.profileBanner').text_content()
 assert not p.locator('[name=onlineArt]').is_checked()
 assert not errors, errors
 print('Back, tab memory, filters, sheet, profile, reduced motion and offline tests passed')
