from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--no-sandbox'])
 for demo in [True,False]:
  p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(2800)
  if not demo:
   def serve(route):
    path=route.request.url.split('https://nightplume.test/')[1] or 'index.html'
    route.fulfill(path=Path('dist')/path)
   p.route('https://nightplume.test/**',serve)
  p.goto(Path('.preview/Nightplume-Dashboard.html').absolute().as_uri() if demo else 'https://nightplume.test/')
  def click(name):p.get_by_role('button',name=name,exact=True).first.click()
  def open1(name):p.locator('.tools').get_by_text(name,exact=True).click()
  def home():p.locator('nav [aria-label=Home]').click()
  def fill(k,v):p.fill('[name='+k+']',str(v))
  def check():assert p.evaluate('document.body.scrollWidth<=innerWidth')
  def save():p.locator('dialog .primary').click();p.locator('dialog').wait_for(state='hidden')
  def quick(act):click('Add');p.locator('.quickMenu').get_by_text(act,exact=True).click()
  p.locator('.tools').wait_for()
  assert ('Demo' if demo else 'Local') in p.locator('header').inner_text()
  for w in ([320,360,390,430,768] if not demo else [390]):
   p.set_viewport_size({'width':w,'height':800})
   for t in ['Pulls','Builds','Profile','Home']:
    p.locator('nav [aria-label='+t+']').click();check()
   for t in ['Characters','Calendar','Exploration','Records']:
    open1(t);check();click('Back');p.locator('.tools').wait_for()
  print('responsive passed',demo,flush=True)
  p.set_viewport_size({'width':390,'height':844})
  open1('Characters');assert p.locator('.grid button').count()==27
  p.select_option('[name=type]','Psyche');assert p.locator('.grid button').count()==5
  fill('search','haniel');p.locator('.grid button').click();fill('level',64);save();click('Mine')
  assert '64' in p.locator('#grid').inner_text()
  p.locator('.grid button').click();click('Add build');fill('arc','Test arc');save();click('Back')
  p.locator('.tools').wait_for()
  click('Spend stamina')
  quick('Add task');fill('name','Daily test');save()
  quick('Add pulls');p.select_option('[name=pool]','2');fill('n',5);save()
  assert p.locator('.number').inner_text()==('11' if demo else '5')
  quick('Add build');fill('name','My build');save()
  assert 'Test arc' in p.text_content('main')
  quick('Add event');fill('name','Test event');p.select_option('[name=kind]','Banners');save()
  click('Events');assert 'Test event' not in p.text_content('main')
  click('Banners');p.get_by_text('Test event',exact=True).click();fill('name','Revised banner');save()
  home();open1('Exploration');click('Add area');fill('name','Test area');fill('percent',101)
  assert not p.locator('dialog form').evaluate('(e)=>e.checkValidity()')
  fill('percent',67);save()
  home();open1('Records');click('Add run');fill('name','Run A');fill('score',50000);fill('seconds',82);save()
  click('Start next phase');save();click('Previous')
  assert 'Run A' in p.text_content('main')
  p.wait_for_timeout(180);p.reload();p.locator('.tools').wait_for()
  assert 'Daily test' in p.text_content('main')
  for t,v in [('Exploration','67%'),('Calendar','Revised banner'),('Characters','64'),('Records','Run A')]:
   open1(t)
   if t=='Records':click('Previous')
   assert v in p.text_content('main'),(t,p.text_content('main'))
   home()
  assert not errors,errors
  print('all UI and saved data tests passed',demo,flush=True)
  p.close()
