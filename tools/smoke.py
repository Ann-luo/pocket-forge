"""Optional. Run from checkout after npm run build, with Playwright Chromium."""
import os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw, tempfile.TemporaryDirectory() as td:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-features=FontationsFontBackend,FontationsFontBackendDefault,FontationsFontBackendUseRust','--disable-gpu','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':390,'height':830},is_mobile=True,has_touch=True)
 p.set_default_timeout(10000)
 errs=[]
 p.on('pageerror', lambda e:errs.append(str(e)))
 p.goto(Path('dist/generator.html').resolve().as_uri())
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程').click()
 p.locator('#phone-name').fill('晴天')
 p.locator('.draftbar button').first.click()
 assert p.locator('#phone-name').input_value()=='我的小手机'
 p.locator('#phone-name').fill('雨天')
 p.get_by_label('搜索模块').fill('心情手记')
 p.get_by_role('switch',name='心情手记',exact=True).click()
 p.reload()
 assert p.locator('#phone-name').input_value()=='雨天'
 def tab(i):p.locator('.tabs button').nth(i).click()
 for n in range(2):
  tab(2);p.wait_for_timeout(180)
  assert p.locator('.phone-frame iframe').evaluate('e=>e.style.transform').startswith('scale')
  f=p.frame_locator('.phone-frame iframe')
  f.locator('[data-open=mood]').first.click()
  f.locator('.pf-mount textarea').fill('仅预览')
  f.locator('.pf-mount .primary-btn').click()
  tab(0)
 tab(3)
 phones=[]
 for i in range(2):
  with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
  phone=Path(td)/('demo'+str(i)+'.html')
  dl.value.save_as(phone);phones.append(phone)
 assert phones[0].read_bytes()!=phones[1].read_bytes()
 assert '仅预览' not in phones[0].read_text()
 for i,phone in enumerate(phones):
  p.goto(phone.as_uri())
  p.locator('[data-open=mood]').first.click()
  assert not p.locator('.pf-mount .past .memo-card').count()
  p.locator('.pf-mount textarea').fill('记录'+str(i))
  p.locator('.pf-mount .primary-btn').click()
  p.reload()
  p.locator('[data-open=mood]').first.click()
  assert p.locator('.pf-mount .past p').text_content()=='记录'+str(i)
  for width in [320,390,430]:
   p.set_viewport_size({'width':width,'height':720})
   for app in ['chat-core','memory-engine','mood','settings','todo','clock','memo','calculator']:
    p.evaluate('(id)=>genOpen(id)',app)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,app)
 p.evaluate('genOpen("settings")')
 p.locator('button.transfer').click()
 p.locator('#rescue').wait_for(state='visible')
 p.on('dialog',lambda d:d.accept())
 sample=b'{"type":"pent-memory-all","topics":[{"conv":"agent::x","memories":[{"id":"1","text":"red"}]},{"conv":"agent::y","memories":[{"id":"1","text":"blue"}]}]}'
 with p.expect_event('load'):
  p.locator('#rescue input').first.set_input_files({'name':'memory.json','mimeType':'application/json','buffer':sample})
 for room,word in [('agent::x','red'),('agent::y','blue')]:
  p.evaluate('genOpen("memory-engine")')
  assert p.evaluate('pfCurrent')==room
  assert word in p.locator('#mem-list').text_content()
  if room=='agent::x':
   p.evaluate('genOpen("settings")')
   with p.expect_event('load'):p.locator('#page-settings .pf-topics select').select_option('agent::y')
 print('ROOMS_OK import, reload and switch')
 assert not errs,errs
 print('BROWSER_OK draft, undo, reload, preview, export x2, storage, 3 widths x 8 pages, transfer')
 b.close()
