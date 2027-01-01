import json,tempfile,os,base64,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
def image(rgb):
 b=io.BytesIO();Image.new('RGB',(80,64),rgb).save(b,format='PNG');return {'name':'photo.png','mimeType':'image/png','buffer':b.getvalue()}
def files(p,n):return p.evaluate("JSON.parse(pfDB.getItem('gen_album')||'[]').length")==n
def release(tag):
 return {'tag_name':tag,'draft':False,'prerelease':False,'assets':[{'name':'pocket-forge-v9.0.0-test.apk','browser_download_url':'https://github.com/Ann-luo/pocket-forge/releases/download/v9.0.0/pocket-forge-v9.0.0-test.apk'},{'name':'pocket-forge-v9.0.0-release.apk','browser_download_url':'https://github.com/Ann-luo/pocket-forge/releases/download/v9.0.0/pocket-forge-v9.0.0-release.apk'},{'name':'pocket-forge-v9.0.0.html','browser_download_url':'https://github.com/Ann-luo/pocket-forge/releases/download/v9.0.0/pocket-forge-v9.0.0.html'}]}
with sync_playwright() as pw,tempfile.TemporaryDirectory() as temp:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
 current=[release('v9.0.0')]
 def route(r):
  if r.request.url.startswith('https://api.github.com/repos/Ann-luo/pocket-forge/releases/latest'):r.fulfill(json=current[0],headers={'Access-Control-Allow-Origin':'*'})
  elif r.request.url.startswith(('file:','blob:','data:')):r.continue_()
  else:r.abort()
 c.route('**/*',route);p=c.new_page();p.on('dialog',lambda d:d.accept());errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((ROOT/'dist/generator.html').as_uri()+'?guide=done')
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 p.locator('[data-feature-preset=full-fun]').click()
 p.locator('.tabs button').nth(3).click();p.get_by_role('button',name='检查 GitHub 更新').click();p.wait_for_function("document.body.innerText.includes('发现新正式版本 v9.0.0')")
 assert p.get_by_text('下载对应正式版本').get_attribute('href').endswith('.html')
 current[0]=release('v0.8.2');p.get_by_role('button',name='检查 GitHub 更新').click();p.wait_for_function("document.body.innerText.includes('已是最新正式版本')")
 assert p.get_by_text('下载对应正式版本').count()==0
 p.evaluate("""()=>{window.__pentBridgeToken='fake';window.PentNative={isTestBuild:()=>true,checkForUpdate:(t,id)=>{setTimeout(()=>window.pfUpdateCallback(id,JSON.stringify({tag_name:'v9.0.0',assets:[{name:'pocket-forge-v9.0.0-release.apk',browser_download_url:'https://github.com/Ann-luo/pocket-forge/releases/download/v9.0.0/pocket-forge-v9.0.0-release.apk'}]}),''),20);return true}}}""")
 p.get_by_role('button',name='检查 GitHub 更新').click();p.wait_for_function("document.body.innerText.includes('不会下载或安装正式 APK')")
 assert p.get_by_text('下载对应正式版本').count()==0
 p.evaluate("PentNative.isTestBuild=()=>false")
 p.get_by_role('button',name='检查 GitHub 更新').click();p.wait_for_function("document.body.innerText.includes('发现新正式版本 v9.0.0')")
 assert p.get_by_text('下载对应正式版本').get_attribute('href').endswith('-release.apk')
 p.evaluate("PentNative.checkForUpdate=(t,id)=>{setTimeout(()=>window.pfUpdateCallback?.(id,'','HTTP 403'),20);return true}")
 p.get_by_role('button',name='检查 GitHub 更新').click();p.wait_for_function("document.body.innerText.includes('检查失败') && !window.pfUpdateCallback")
 assert p.get_by_text('下载对应正式版本').count()==0
 p.evaluate('delete window.PentNative;delete window.__pentBridgeToken')
 print('PASS HTML更新/当前版本/测试仅检测/正式APK资产/失败降级',flush=True)
 with p.expect_download() as d:p.get_by_text('导出小手机 HTML',exact=True).click()
 dest=Path(temp)/'phone.html';d.value.save_as(dest);p.goto(dest.as_uri());p.evaluate("genOpen('album')")
 p.locator('#album-file').set_input_files([image((255,0,0)),image((0,255,0))]);p.wait_for_function("JSON.parse(pfDB.getItem('gen_album')||'[]').length===2")
 p.evaluate("genOpen('camera')");p.locator('#camera-shot').set_input_files(image((0,0,255)));p.wait_for_function("!document.getElementById('page-album').hidden")
 assert files(p,3)
 p.locator('[data-photo]').first.click();p.locator('#album-view img').wait_for()
 with p.expect_download() as d:p.click('#album-save-one')
 assert d.value.suggested_filename.endswith('.jpg')
 p.click('#album-close')
 with p.expect_download() as d:p.click('#album-backup')
 backup=Path(temp)/'album.json';d.value.save_as(backup);assert len(json.loads(backup.read_text())['photos'])==3
 p.click('#album-select');p.click('#album-all');p.click('#album-delete-selected');p.wait_for_function("JSON.parse(pfDB.getItem('gen_album')).length===0")
 p.locator('#album-import-pack').set_input_files(backup);p.wait_for_function("JSON.parse(pfDB.getItem('gen_album')).length===3")
 p.locator('#album-import-pack').set_input_files(backup);p.wait_for_function("document.getElementById('album-status').textContent.includes('没有新增')")
 assert files(p,3)
 with p.expect_download() as d:p.click('#album-html')
 assert d.value.suggested_filename.endswith('.html')
 p.reload();p.evaluate("genOpen('album')");assert files(p,3)
 p.evaluate("window.oldSave=pfDB.setItem;pfDB.setItem=(k,v)=>{if(k==='gen_album')throw Error('模拟满');oldSave(k,v)}")
 p.locator('#album-file').set_input_files(image((123,45,67)));p.wait_for_function("document.getElementById('album-status').textContent.includes('空间不足')")
 assert files(p,3)
 p.evaluate("pfDB.setItem=oldSave")
 print('PASS 相册导入、拍照联动、下载、备份/恢复去重、多选删除、重启、存储失败不丢旧照片',flush=True)
 p.evaluate("genOpen('memory-engine')");p.fill('#mem-input','我喜欢海边');p.click('#mem-add');p.fill('#mem-input','今天去公园');p.click('#mem-add')
 p.locator('[data-mem-edit]').first.click();p.fill('#mem-edit-text','今天去海边公园');p.fill('#mem-edit-imp','9');p.fill('#mem-edit-tags','海边,散步');p.fill('#mem-edit-date','2027-01-02');p.fill('#mem-edit-emotion','开心');p.select_option('#mem-edit-cat','event');p.select_option('#mem-edit-links',index=0);p.click('#mem-edit-save')
 m=p.evaluate("JSON.parse(topicDB.getItem('gen_memory'))[0]");assert m['text']=='今天去海边公园' and m['importance']==9 and m['links'] and m['revisions'][0]['text']=='今天去公园'
 p.locator('[data-mem-recall]').first.click();assert p.evaluate("JSON.parse(topicDB.getItem('gen_memory'))[0].recallCount")==1
 with p.expect_download() as d:p.click('#mem-export-all')
 mem=Path(temp)/'mem.json';d.value.save_as(mem);assert json.loads(mem.read_text())['type']=='pent-memory-all'
 p.reload();p.evaluate("genOpen('memory-engine')");assert p.get_by_text('今天去海边公园',exact=True).count()>0
 p.evaluate("""topicDB.setItem('gen_chat',JSON.stringify([{id:'local-1',role:'me',text:'我想收藏这句',time:Date.now()},{id:'local-2',role:'ai',text:'这句不应自动写入',time:Date.now()}]))""")
 p.locator('#mem-chat-pick summary').click();p.locator('#mem-chat-choices input').first.check();p.click('#mem-chat-save')
 assert p.evaluate("JSON.parse(topicDB.getItem('gen_memory')).some(m=>m.text==='我想收藏这句' && m.evidence[0].messageId==='local-1')")
 assert not p.evaluate("JSON.parse(topicDB.getItem('gen_memory')).some(m=>m.text==='这句不应自动写入')")
 assert not errors,errors
 print('PASS 记忆完整编辑/手动关联/历史/复习/全部导出/重启',flush=True)
 b.close()
