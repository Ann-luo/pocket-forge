"""Real browser long-press and touch dragging. Network blocked; no model calls."""
import json,os,tempfile,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('PF_EDIT_OUTPUT',tempfile.mkdtemp(prefix='pf-edit-')));OUT.mkdir(parents=True,exist_ok=True)
def report(s):print('PASS',s,flush=True)
def gesture(p,el,target=None,duration=550):
 s=p.context.new_cdp_session(p);el.scroll_into_view_if_needed();b=el.bounding_box();x=b['x']+b['width']/2;y=b['y']+b['height']/2
 s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});p.wait_for_timeout(duration)
 if target:
  b=target.bounding_box();tx=b['x']+b['width']/2;ty=b['y']+b['height']/2
  for i in range(1,11):
   s.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(tx-x)*i/10,'y':y+(ty-y)*i/10,'id':1}]});p.wait_for_timeout(25)
 s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});s.detach();p.wait_for_timeout(420)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(6000)
 p.goto((ROOT/'dist/generator.html').as_uri())
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 # Use editor to choose full preset and compact desktop pages to ensure two pages, real export.
 p.locator('[data-feature-preset=full-fun]').click()
 p.locator('[data-density-preset=roomy]').click()
 p.locator('.tabs button').nth(3).click()
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 dest=OUT/'公测真实导出.html';dl.value.save_as(dest)
 q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.set_default_timeout(5000);q.goto(dest.as_uri())
 pages=q.locator('.desk-page');assert pages.count()>1
 tiles=pages.nth(0).locator('.tile[data-open]');a=tiles.nth(0).get_attribute('data-open');d=tiles.nth(1).get_attribute('data-open')
 def tile(id):return q.locator('.desk-page .tile[data-open="'+id+'"]')
 gesture(q,tile(a))
 assert q.locator('#pf-desk-sheet').is_visible(),q.locator('#pf-desk-editbar').is_visible()
 assert q.locator('#pf-desk-editbar').is_visible()
 q.locator('#pf-desk-sheet input').first.fill('测试应用')
 q.get_by_text('保存外观',exact=True).click();assert tile(a).locator('.tile-label').inner_text()=='测试应用'
 report('实际触摸长按进入编辑，修改应用名称并保存')
 gesture(q,tile(a),tile(d),100)
 folder=q.locator('.desk-page .pf-folder')
 assert folder.count()==1,(a,d,q.locator('.desk-page .tile').count())
 assert tile(a).count()==0 and tile(d).count()==0
 q.screenshot(path=str(OUT/'合并文件夹.png'))
 report('编辑模式真实手指拖图标到图标中心合并文件夹')
 q.locator('#pf-desk-done').click();folder.tap();assert q.locator('.pf-folder-list .tile').count()==2
 q.get_by_text('编辑文件夹',exact=True).click()
 q.locator('#pf-desk-sheet input').first.fill('合成文件夹');q.get_by_text('保存外观',exact=True).click()
 q.locator('#pf-desk-done').click();q.reload();assert q.locator('.pf-folder .tile-label').inner_text()=='合成文件夹'
 folder.tap();q.get_by_text('编辑文件夹',exact=True).click()
 q.locator('#pf-desk-sheet select').first.select_option('1')
 q.get_by_text('移动到所选页',exact=True).click()
 assert q.locator('.desk-page').nth(1).locator('.pf-folder').count()==1
 q.screenshot(path=str(OUT/'跨页文件夹.png'))
 q.locator('#pf-desk-done').click()
 # independent backup and full backup from settings
 q.evaluate('genOpen("settings")');assert q.get_by_text('导出整机备份',exact=True).is_visible()
 with q.expect_download() as dl:q.get_by_text('导出桌面布局',exact=True).click()
 layout=OUT/'桌面布局备份.json';dl.value.save_as(layout)
 with q.expect_download() as dl:q.get_by_text('导出整机备份',exact=True).click()
 backup=OUT/'私人备份.json';dl.value.save_as(backup)
 assert 'gen_desktop_edit' in json.loads(backup.read_text())['data']
 report('文件夹重命名、刷新恢复、跨页移动；独立布局与整机备份实际下载')
 q.evaluate('genHome()');q.evaluate('pfDeskPageGo(1,false)');folder.tap();q.get_by_text('编辑文件夹',exact=True).click();q.once('dialog',lambda dialog:dialog.accept());q.get_by_text('拆分文件夹',exact=True).click()
 assert q.locator('.pf-folder').count()==0 and tile(a).count()==1 and tile(d).count()==1
 q.locator('#pf-desk-done').click();q.evaluate('genOpen("settings")');q.once('dialog',lambda dialog:dialog.accept());q.locator('#pf-direct-backup input[type=file]').nth(1).set_input_files(str(layout));q.wait_for_timeout(500)
 q.evaluate('genHome()');q.evaluate('pfDeskPageGo(1,false)');assert folder.count()==1
 report('拆分后无丢失应用，真实导入布局文件恢复文件夹')
 q.evaluate('genOpen("memory-engine")');assert q.get_by_text('导出全部话题',exact=True).is_visible();assert q.get_by_text('导出当前话题',exact=True).is_visible()
 q.locator('#mem-input').fill('测试记忆');q.locator('#mem-add').click()
 with q.expect_download() as dl:q.locator('#mem-export').click()
 mem=OUT/'mem.json';dl.value.save_as(mem);assert json.loads(mem.read_text())['type']=='pent-memory'
 with q.expect_download() as dl:q.locator('#mem-export-all').click()
 allmem=OUT/'allmem.json';dl.value.save_as(allmem);assert json.loads(allmem.read_text())['type']=='pent-memory-all'
 q.evaluate('genOpen("worldbook-app")');q.locator('#world-entry').fill('测试世界');q.locator('#world-save').click()
 with q.expect_download() as dl:q.locator('#world-export').click()
 world=OUT/'world.json';dl.value.save_as(world);assert json.loads(world.read_text())['entries']==['测试世界']
 q.locator('#world-entry').fill('新增世界');q.locator('#world-save').click();q.once('dialog',lambda d:d.accept());q.locator('#world-import').set_input_files(str(world));q.wait_for_timeout(350);assert '新增世界' in q.locator('#world-list').inner_text()
 report('记忆当前/全部话题导出，世界书单独导入导出保留已有条目')
 assert not errors,errors
 print('DESK_EDIT_BROWSER_PASS',flush=True);b.close()
