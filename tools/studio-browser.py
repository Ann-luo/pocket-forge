"""PocketForge 0.8 · real editor -> local HTML, fake network, failure and recovery paths."""
import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(5500)
 p.on('dialog',lambda d:d.accept())
 p.goto((root/'dist/generator.html').as_uri()+'?guide=done')
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 p.locator('[data-feature-preset=full-fun]').click()
 p.fill('#phone-name','森林邮局')
 p.click('.projects-btn');p.click('.project-heading button');p.wait_for_selector('.project-row')
 p.fill('#phone-name','海边');p.reload();p.click('.projects-btn')
 p.get_by_text('载入',exact=True).click()
 p.wait_for_function("document.getElementById('phone-name').value==='森林邮局'")
 assert p.input_value('#phone-name')=='森林邮局'
 p.locator('.draftbar button').first.click()
 assert p.input_value('#phone-name')=='海边'
 p.click('.projects-btn');p.get_by_text('删除',exact=True).first.click()
 p.wait_for_selector('.project-row',state='detached')
 for i in [4,1,6,2,0]:
  p.locator('.jump button').nth(i).click()
  assert 44<=p.locator('#part-'+str(i)).bounding_box()['y']<640,(i,p.locator('#part-'+str(i)).bounding_box())
 p.locator('.tabs button').nth(1).click()
 p.click('[data-look=paper]');p.locator('.theme-card').nth(1).click()
 assert p.get_by_role('button',name='纸感手帐').get_attribute('aria-pressed')=='true'
 p.locator('.tabs button').nth(2).click()
 frame=p.frame_locator('iframe');frame.locator('#home').wait_for()
 p.select_option('.preview-bar select','chat-core');frame.locator('#chatin').fill('preview-only')
 assert p.evaluate('pHandleBack()');frame.locator('#home').wait_for()
 assert p.evaluate('pHandleBack()');p.wait_for_selector('#phone-name')
 print('PASS 作品库另存、刷新、恢复、撤销、删除，目录定位、预览直达与返回',flush=True)
 p.locator('.tabs button').nth(3).click()
 with p.expect_download() as d:p.get_by_text('导出小手机 HTML',exact=True).click()
 dest=Path(tmp)/'phone.html';d.value.save_as(dest)
 assert 'preview-only' not in dest.read_text()
 p.goto(dest.as_uri());p.evaluate("genOpen('chat-core')")
 assert p.locator('body').get_attribute('data-app-style')=='paper'
 assert p.input_value('#chatin')==''
 p.fill('#chatin','一条草稿');p.reload();p.evaluate("genOpen('chat-core')")
 assert p.input_value('#chatin')=='一条草稿'
 assert '一条草稿' not in p.evaluate('JSON.stringify(genCollect())')
 p.evaluate("""()=>{window.genAiReady=()=>true;window.genAiCall=()=>Promise.reject(new Error('fake API failure'))}""")
 p.click('#chat-send');p.wait_for_selector('#chat-retry')
 def messages():return p.evaluate("JSON.parse(topicDB.getItem('gen_chat')||'[]').map(m=>m.text)")
 assert messages()==['一条草稿']
 p.evaluate("()=>{window.genAiCall=()=>Promise.resolve('第一次回复')}")
 p.click('#chat-retry');assert messages()==['一条草稿','第一次回复']
 p.evaluate("()=>{window.genAiCall=()=>Promise.reject(new Error('fake failure'))}")
 p.click('#chat-regen');p.wait_for_selector('#chat-retry');assert messages()[-1]=='第一次回复'
 p.evaluate("()=>{window.genAiCall=()=>new Promise(r=>window.finishOld=r)}")
 p.click('#chat-retry');p.click('#chat-abort')
 p.evaluate("()=>{window.genAiCall=()=>Promise.resolve('重答成功')}")
 p.click('#chat-retry');p.evaluate("finishOld('过期回复')")
 assert messages()==['一条草稿','重答成功']
 p.evaluate("""()=>{window.genAiCall=()=>new Promise(r=>window.resolveLate=r);
 document.getElementById('chatin').value='避免重复';
 for(let i=0;i<10;i++)document.getElementById('chat-send').click()}""")
 assert len(messages())==3
 p.click('#chat-clear');p.evaluate("resolveLate('迟到的回复')");assert messages()==[]
 p.fill('#chatin','存储失败保留')
 p.evaluate("""()=>{window.orig=topicDB.setItem;topicDB.setItem=(k,v)=>{if(k==='gen_chat')throw new DOMException('full','QuotaExceededError');orig(k,v)}}""")
 p.click('#chat-send');assert p.input_value('#chatin')=='存储失败保留' and messages()==[]
 p.evaluate('topicDB.setItem=orig')
 print('PASS 预览存档隔离、草稿恢复、失败重试、重答保留、停止后迟到、10 次连点、清空后迟到、存储写满',flush=True)
 p.evaluate("genOpen('settings')");p.click('.pf-profile summary');p.fill('[name=nickname]','旅行者')
 p.fill('[name=signature]','<svg onload=bad()>');p.click('.pf-profile-edit [type=submit]')
 p.reload();p.evaluate("genOpen('settings')")
 assert p.inner_text('.pf-user')=='旅行者' and p.inner_text('.pf-bio')=='<svg onload=bad()>'
 assert '旅行者' in p.evaluate("genCollect().gen_card")
 p.evaluate("genOpen('todo')");p.fill('#todo-input','买牛奶');p.click('#todo-add')
 p.locator('#todo-list input').first.click()
 assert '1 / 1' in p.inner_text('#page-todo .pf-value')
 assert not errors,errors
 print('PASS 名片安全回显、备份、待办统计自动更新')
 b.close()
