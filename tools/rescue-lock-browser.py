"""Real exported-phone recovery routes and independent shell; no live model calls."""
import os,json,tempfile,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as t,sync_playwright() as pw:
 tmp=Path(t)
 subprocess.run(['node','--input-type=module','-e',"""import {packRecipe} from './dist/core/pack.js';import {presetRecipe} from './dist/core/meta.js';import {writeFileSync} from 'node:fs';
 const dir=process.argv[1];for(const theme of ['cherry','moonlight','matcha','pixel','mist']){const r=presetRecipe(theme);r.design.lockscreen={enabled:true,style:'art'};r.modules.push('lockscreen-pin','memory-engine','todo','album');writeFileSync(dir+'/'+theme+'.html',packRecipe(r))}
""",t],cwd=root,check=True)
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
 p=c.new_page();p.on('dialog',lambda d:d.accept());errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 for theme,w in [('cherry',320),('moonlight',390),('matcha',430),('pixel',390),('mist',320)]:
  p.set_viewport_size({'width':w,'height':780});url=(tmp/(theme+'.html')).as_uri();p.goto(url)
  p.locator('#lockscreen').wait_for();assert p.locator('body').get_attribute('data-skin')==theme
  assert p.locator('#lockscreen .pf-lock-motif').count()==3
  assert p.locator('#lockscreen .pf-lock-motif.one').evaluate("(e)=>getComputedStyle(e).animationName")!='none'
  assert p.locator('#lockscreen .lock-time').inner_text()!='--:--'
  assert p.locator('#lockscreen button').bounding_box()['width']<=w
  p.locator('#lockscreen button').click();p.evaluate("genOpen('settings')")
  banner=p.locator('#pf-settings-rescue');banner.wait_for();assert banner.bounding_box()['height']>=60 and '#rescue' in banner.inner_text()
  banner.click();p.locator('#rescue').wait_for();assert '安全模式重启' in p.locator('#rescue-safe').inner_text()
  p.click('#rescue-close');p.locator('#rescue').wait_for(state='hidden')
  print('PASS',theme,w,'主题锁屏、时间、设置大横幅、救急返回',flush=True)
 url=(tmp/'moonlight.html').as_uri();p.goto(url)
 p.locator('#lockscreen button').click();p.evaluate("pfDB.setItem('gen_memos',JSON.stringify([{id:'x',t:'珍贵',b:'内容'}]));pfDB.setItem('gen_ai_cfg',JSON.stringify({key:'secret-demo'}));genLock.setPin('2468');genLock.lockNow()")
 p.locator('#pinlock').wait_for();p.click('#pin-forgot');p.locator('#rescue').wait_for();p.click('#rescue-close')
 assert p.locator('#pinlock').is_visible()
 p.goto(url+'#rescue');p.locator('#rescue').wait_for()
 with p.expect_download() as d:p.click('#rescue-export')
 backup=tmp/'private.json';d.value.save_as(backup);data=json.loads(backup.read_text())['data']
 assert 'gen_memos' in data and 'gen_ai_cfg' not in data and 'gen_lock_pin' not in data
 p.click('#rescue-safe');p.wait_for_function("document.documentElement.classList.contains('pf-safe') && window.pfBooted")
 assert p.locator('#pinlock').is_visible()
 assert p.locator('#pinlock .pf-lock-motif').first.evaluate("(e)=>getComputedStyle(e).animationName")== 'none'
 assert p.evaluate("pfDB.getItem('gen_memos').includes('珍贵') && genLock.hasPin()")
 p.fill('#pin-input','2468');p.click('#pin-unlock');p.evaluate("genOpen('settings')");p.click('#pf-settings-rescue')
 assert '退出安全模式' in p.inner_text('#rescue-safe')
 p.click('#rescue-safe');p.wait_for_function("!document.documentElement.classList.contains('pf-safe') && window.pfBooted")
 assert p.locator('#pinlock').is_visible()
 p.click('#pin-forgot');p.click('#rescue-clear-pin');assert p.evaluate("!genLock.hasPin()")
 p.click('#rescue-restart');p.wait_for_function("window.pfBooted && document.getElementById('rescue').hidden")
 assert p.evaluate("pfDB.getItem('gen_memos').includes('珍贵') && !genLock.hasPin()")
 p.evaluate("pfDB.setItem('gen_memos','[]');pfOpenRescue()")
 p.locator('#rescue-import').set_input_files(backup)
 p.wait_for_function("window.pfBooted && pfDB.getItem('gen_memos').includes('珍贵') && document.getElementById('rescue').hidden")
 print('PASS 直达 #rescue、锁屏返回仍需 PIN、备份排除 Key/PIN、两种重启与退出安全模式、清 PIN、恢复',flush=True)
 # Deliberately strip every main-interface script and markup after independent early shell.
 orig=(tmp/'moonlight.html').read_text();mark=orig.index('// Main-app failures must not take down');end=orig.index('</script>',mark)+len('</script>');broken=tmp/'broken.html';broken.write_text(orig[:end]+'</body></html>')
 p.goto(broken.as_uri()+'#rescue');p.locator('#rescue').wait_for();assert not p.evaluate('!!window.pfBooted')
 p.evaluate("pfDB.setItem('gen_memos','[{\"id\":\"survive\",\"t\":\"还在\",\"b\":\"数据\"}]');pfOpenRescue(true)")
 with p.expect_download() as d:p.click('#rescue-export')
 dest=tmp/'broken-backup.json';d.value.save_as(dest);assert '还在' in json.loads(dest.read_text())['data']['gen_memos']
 assert not errors,errors
 print('PASS 去掉主界面所有脚本和 DOM，#rescue 仍独立读取和导出备份',flush=True)
 b.close()
