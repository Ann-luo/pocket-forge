"""Verify full private-backup restore and local scored memory recall, with network blocked."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(os.environ['PF_EDIT_OUTPUT'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
 q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto((root/'公测真实导出.html').as_uri())
 q.evaluate('genOpen("settings")')
 q.once('dialog',lambda d:d.accept())
 with q.expect_navigation():q.locator('#pf-direct-backup input[type=file]').first.set_input_files(str(root/'私人备份.json'))
 assert q.locator('.pf-folder').count()==1
 q.evaluate('pfDeskPageGo(1,false)');assert q.locator('.desk-page').nth(1).locator('.pf-folder .tile-label').inner_text()=='合成文件夹'
 q.evaluate('genOpen("memory-engine")');q.locator('#mem-input').fill('我喜欢海边图书馆');q.locator('#mem-add').click()
 q.locator('#mem-input').fill('今天喝了牛奶');q.locator('#mem-add').click()
 result=q.evaluate('pfRecall("海边图书馆",8)')
 assert result==['我喜欢海边图书馆'],result
 records=q.evaluate("JSON.parse(topicDB.getItem('gen_memory'))")
 assert [x['recallCount'] for x in records if '海边' in x['text']]==[1]
 assert not errors,errors
 print('PASS 整机备份真实恢复桌面位置/文件夹，本地评分召回相关记忆且更新召回次数',flush=True)
 b.close()
