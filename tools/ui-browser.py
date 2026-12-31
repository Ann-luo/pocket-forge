"""0.7.3 视觉与状态回归：移动屏幕、真实导出、五主题全部 App、模拟本地操作（无 API）。"""
import os,json,tempfile,re,io,wave
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('PF_UI_OUTPUT',tempfile.mkdtemp(prefix='pf-ui-')));OUT.mkdir(parents=True,exist_ok=True)
def check(p):return p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
def draft(p):return p.evaluate("JSON.parse(localStorage.getItem('pf_design_v7')).recipe")
def report(s):print('PASS',s,flush=True)
def theme_files():
 import subprocess
 subprocess.run(['node','--input-type=module','-e',"""
import fs from 'node:fs';import {packRecipe} from './dist/core/pack.js';import {presetRecipe} from './dist/core/meta.js';import {FEATURE_PRESETS} from './dist/core/features.js';
for(const t of ['cherry','moonlight','matcha','pixel','mist']){
 const r=presetRecipe(t,'演示小手机');const p=FEATURE_PRESETS.at(-1);
 r.modules=[...p.modules,'mood','lockscreen-pin'];r.features=[...p.features,'mood-note'];
 r.customApps=[{id:'note',name:'小便签',kind:'note',icon:'⭐',body:'今天也慢慢来。'},{id:'count',name:'计数',kind:'counter',icon:'⭐',body:'收藏小小的进步'}];
 fs.writeFileSync(process.argv[1]+'/'+t+'.html',packRecipe(r,'pfui_'+t+'_'));
}""",str(OUT)],cwd=ROOT,check=True)
theme_files()
themes=['cherry','matcha','moonlight','pixel','mist']
apps=['chat-core','memory-engine','clock','calculator','memo','calendar','todo','music','album','forum','workshop','mood','worldbook-app','settings','custom-note','custom-count','lockscreen-pin']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(5000)
 p.goto((ROOT/'dist/generator.html').resolve().as_uri())
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 def tab(i):p.locator('.tabs button').nth(i).click();p.wait_for_timeout(120)
 preset=p.locator('[data-feature-preset=full-fun]');preset.click()
 assert preset.get_attribute('aria-pressed')=='true'
 p.locator('[data-density-preset=roomy]').click()
 assert p.locator('[data-density-preset=roomy]').get_attribute('aria-pressed')=='true'
 tab(1);tab(2);tab(0)
 assert p.locator('[data-feature-preset=full-fun]').get_attribute('aria-pressed')=='true'
 assert p.locator('[data-density-preset=roomy]').get_attribute('aria-pressed')=='true'
 p.reload()
 assert p.locator('[data-feature-preset=full-fun]').get_attribute('aria-pressed')=='true'
 assert p.locator('[data-density-preset=roomy]').get_attribute('aria-pressed')=='true'
 report('功能与密度预设选中状态跨 Tab 和刷新保留')
 p.locator('[data-feature-preset=full-fun]').scroll_into_view_if_needed();p.screenshot(path=str(OUT/'generator-presets.png'))
 p.get_by_label('默认列数').evaluate("(e)=>{e.value='3';e.dispatchEvent(new Event('input',{bubbles:true}))}")
 assert p.locator('[data-density-preset=custom]').get_attribute('aria-pressed')=='true'
 p.get_by_label('搜索模块').fill('心情手记')
 p.get_by_role('switch',name='心情手记',exact=True).click()
 assert p.locator('[data-feature-preset][aria-pressed=true]').count()==0
 assert p.get_by_text('自定义功能',exact=True).count()>0
 tab(2);tab(0)
 assert p.locator('[data-density-preset=custom]').get_attribute('aria-pressed')=='true'
 p.get_by_label('默认行数').scroll_into_view_if_needed();p.screenshot(path=str(OUT/'generator-density.png'))
 p.reload()
 assert p.locator('[data-density-preset=custom]').get_attribute('aria-pressed')=='true'
 assert p.get_by_text('自定义功能',exact=True).count()>0
 report('改动模块/行列数后正确显示自定义，返回、刷新仍可见')
 expected=draft(p)
 tab(3)
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 product=OUT/'编辑器UI真实导出.html';dl.value.save_as(product)
 html=product.read_text()
 rec=json.loads(re.search(r'<script type="application/json" id="pf-recipe">([\s\S]*?)</script>',html).group(1))['recipe']
 assert rec['desktop']==expected['desktop']
 p.locator('input[type=file][accept*=".html"]').first.set_input_files(str(product));p.wait_for_timeout(250);tab(0)
 assert p.locator('[data-density-preset=custom]').get_attribute('aria-pressed')=='true'
 assert p.get_by_text('自定义功能',exact=True).count()>0
 report('真实导出并重导入，预设自定义状态由配方真实内容回显')
 for theme in themes:
  q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.set_default_timeout(4000)
  q.goto((OUT/(theme+'.html')).resolve().as_uri())
  # No API configuration, offline chat sample via actual UI
  q.evaluate('genOpen("chat-core")')
  q.locator('#chatin').fill('你好，今天想整理一下学习计划。');q.locator('#chat-send').click();q.wait_for_timeout(550)
  assert q.locator('#chatlog .bubble').count()>=1
  q.locator('#chatin').fill('谢谢，今天慢慢来。');q.locator('#chat-send').click();q.wait_for_timeout(550)
  q.screenshot(path=str(OUT/(theme+'-chat.png')))
  for width,height in [(320,640),(390,844),(430,932)]:
   q.set_viewport_size({'width':width,'height':height})
   for a in apps:
    q.evaluate('(id)=>genOpen(id)',a)
    # some lock modules don't expose runtime page; actual available pages covered below
    if not q.locator('#page-'+a).count():
     assert a=='lockscreen-pin';continue
    assert q.locator('#page-'+a).is_visible(),(theme,width,a)
    assert q.locator('#page-'+a+' .app-head-title h2').is_visible(),(theme,width,a)
    assert check(q),(theme,width,a,'overflow')
    assert q.locator('#page-'+a).evaluate("""e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('button,input,textarea,select')].filter(x=>x.getClientRects().length).every(x=>{const b=x.getBoundingClientRect();return b.width<=r.width+1})}"""),(theme,width,a,'control overflow')
    if width==390 and theme in ['mist','matcha','moonlight'] and a in ['memory-engine','clock','calculator','memo','calendar','todo','album','forum','workshop','mood','worldbook-app','settings']:
     q.screenshot(path=str(OUT/(theme+'-'+a+'.png')))
  report(theme+' 320/390/430 宽度全部已注册 App 打开、标题可见、无横向溢出')
  if theme=='mist':
   q.set_viewport_size({'width':390,'height':844});q.evaluate('genOpen("calculator")')
   for k in ['2','+','3','=']:q.locator('#calc-pad [data-key="'+k+'"]').click()
   assert q.locator('#calc-expr').inner_text()=='5'
   q.evaluate('genOpen("memo")');q.locator('#memo-new').click();q.locator('#memo-title').fill('测试笔记');q.locator('#memo-body').fill('这是本地合成样例');q.locator('#memo-save').click();assert '测试笔记' in q.locator('#memo-list').inner_text()
   q.evaluate('genOpen("todo")');q.locator('#todo-input').fill('测试待办');q.locator('#todo-add').click();assert '测试待办' in q.locator('#todo-list').inner_text()
   q.evaluate('genOpen("calendar")');q.locator('#cal-note').fill('测试日程');q.locator('#cal-save').click();assert q.locator('#cal-note').input_value()=='测试日程'
   q.evaluate('genOpen("memory-engine")');q.locator('#mem-input').fill('测试记忆');q.locator('#mem-add').click();assert '测试记忆' in q.locator('#mem-list').inner_text()
   q.evaluate('genOpen("forum")');q.locator('#forum-title').fill('测试帖子');q.locator('#forum-body').fill('合成文字');q.locator('#forum-post').click();assert '测试帖子' in q.locator('#forum-list').inner_text()
   q.evaluate('genOpen("workshop")');q.locator('#ws-name').fill('测试小页');q.locator('#ws-body').fill('本地文字');q.locator('#ws-add').click();assert '测试小页' in q.locator('#ws-list').inner_text()
   q.evaluate('genOpen("album")');png=io.BytesIO();Image.new('RGB',(48,48),'#aabae6').save(png,'PNG');q.locator('#album-file').set_input_files({'name':'dummy.png','mimeType':'image/png','buffer':png.getvalue()});q.locator('#album-grid [data-photo]').wait_for()
   q.evaluate('genOpen("mood")');q.locator('.pf-mount textarea').fill('今日样例');q.locator('.pf-mount .primary-btn').click();assert '今日样例' in q.locator('.pf-mount .past').inner_text()
   q.evaluate('genOpen("clock")');q.locator('[data-ctab=sw]').click();assert q.locator('#sw-toggle').is_visible()
   q.evaluate('genOpen("custom-count")');q.locator('[data-cnt="1"]').click();assert q.locator('.counter-num').inner_text()=='1'
   report('美化后本地聊天、计算、备忘、待办、日历、记忆、论坛、工坊、相册、心情、时钟、计数器操作成功')
  q.close()
 assert not errors,errors
 print('UI_BROWSER_PASS',flush=True);b.close()
# Actual screenshots, no image generation needed for evidence.
for group,names in [('themes',[t+'-chat.png' for t in themes]),('apps',['mist-'+a+'.png' for a in ['memory-engine','clock','calculator','memo','calendar','todo','album','forum','workshop','mood','worldbook-app','settings']])]:
 cols=5 if group=='themes' else 4;w=288;h=624
 rows=(len(names)+cols-1)//cols
 im=Image.new('RGB',(cols*(w+14)+14,rows*(h+35)+14),'#eceaf0');d=ImageDraw.Draw(im)
 for j,n in enumerate(names):
  x=14+(j%cols)*(w+14);y=14+(j//cols)*(h+35)
  shot=Image.open(OUT/n).convert('RGB').resize((w,h));im.paste(shot,(x,y+20));d.text((x,y),n.replace('.png',''),fill='#393346')
 im.save(OUT/(group+'-actual.jpg'),quality=88)
