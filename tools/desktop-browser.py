"""实际交互回归（移动浏览器触屏仿真，不调用模型）。构建后 CHROMIUM_PATH=... python tools/desktop-browser.py"""
import os, json, tempfile, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
GEN=(ROOT/'dist/generator.html').resolve().as_uri()
OUT=Path(os.environ.get('PF_TEST_OUTPUT',tempfile.mkdtemp(prefix='pf-desktop-')));OUT.mkdir(parents=True,exist_ok=True)
def report(s):print('PASS',s,flush=True)
def block_network(ctx):
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
def tab(p,n):p.locator('.tabs button').nth(n).click();p.wait_for_timeout(100)
def draft(p):return p.evaluate("JSON.parse(localStorage.getItem('pf_design_v7')).recipe")
def set_range(loc,num):
    # 操作真实 range 元素触发 Vue 输入更新。
    loc.evaluate("(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",num)
def swipe(p,container,forward=True):
    container.scroll_into_view_if_needed()
    b=container.bounding_box()
    assert b and b['width']>100 and b['height']>35,b
    x1=b['x']+b['width']*(.85 if forward else .15)
    x2=b['x']+b['width']*(.15 if forward else .85)
    y=b['y']+min(b['height']*.55, max(18,b['height']-12))
    session=p.context.new_cdp_session(p)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y,'id':0}]})
    for n in range(1,9):
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*n/8,'y':y,'id':0}]})
        p.wait_for_timeout(18)
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    p.wait_for_timeout(550)
    session.detach()
def pageinfo(frame):
    count=frame.locator('.desk-count').inner_text()
    if frame.locator('.desk-track').count():
        # Not only the counter: after the transition the actual page must line up with the viewport.
        i=int(count.split('/')[0])-1
        frame.locator('.desk-pages').evaluate("(e,i)=>new Promise((res,rej)=>{let n=0;function verify(){const p=e.querySelectorAll('.desk-page')[i],b=e.getBoundingClientRect(),r=p.getBoundingClientRect();if(Math.abs(r.left-b.left)<2){res(true);return;}if(++n>50){rej(Error('page did not align '+r.left+' '+b.left));return;}requestAnimationFrame(verify)}verify()})",i)
    return count
def fit(frame):
    return frame.locator('html').evaluate('(e)=>e.scrollWidth<=innerWidth+1')
def inspect(frame):
    return frame.locator('.desk-page').evaluate_all("""es=>es.map(e=>({name:e.dataset.deskName,id:e.dataset.deskId,cols:getComputedStyle(e).getPropertyValue('--cols').trim(),rows:getComputedStyle(e).getPropertyValue('--rows').trim(),gap:getComputedStyle(e).getPropertyValue('--gap').trim(),icon:getComputedStyle(e).getPropertyValue('--icon-size').trim(),pad:getComputedStyle(e).getPropertyValue('--pad').trim(),apps:[...e.querySelectorAll('button[data-open]')].map(x=>x.dataset.open),widgets:[...e.querySelectorAll('[data-desk-component]')].map(x=>x.dataset.deskComponent)}))""")
def check_visible_geometry(p):
    return p.locator('.desk-page:not([hidden]) .grid').evaluate_all("""es=>es.every(e=>{if(!e.getClientRects().length)return true;const r=e.getBoundingClientRect();return [...e.children].every(x=>{const b=x.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1})})""")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
 block_network(ctx); p=ctx.new_page();p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(GEN)
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 p.locator('#phone-name').fill('分页验收样例')
 p.get_by_role('button',name='+ 文字组件',exact=True).scroll_into_view_if_needed()
 p.get_by_text('文字组件内容',exact=True).locator('input').fill('分页组件样例')
 p.get_by_role('button',name='+ 文字组件',exact=True).click()
 p.get_by_text('页名',exact=True).locator('input').fill('示例计数')
 p.locator('select').filter(has=p.locator('option[value=counter]')).select_option('counter')
 p.get_by_role('button',name='加入桌面',exact=True).click()
 for name in ['常用','工具','空白页','临时页']:
    p.get_by_text('新分页名字',exact=True).locator('input').fill(name)
    p.get_by_role('button',name='+ 加一页',exact=True).click()
 pages=p.locator('.desk-page-editor')
 assert pages.count()==4
 # 修改名称、排序、删除。第四页临时名改成新名再删，空页保留。
 pages.nth(3).get_by_label('分页名字').fill('临时改名');pages.nth(3).get_by_label('分页名字').press('Tab')
 assert draft(p)['desktop']['pages'][-1]['name']=='临时改名'
 pages.nth(3).get_by_role('button',name='删页',exact=True).click()
 pages.nth(1).get_by_role('button',name='前移',exact=True).click()
 assert [x['name'] for x in draft(p)['desktop']['pages']]==['工具','常用','空白页']
 report('编辑器新增、命名、排序、删除分页；空页保留')
 d=draft(p); ids={x['name']:x['id'] for x in d['desktop']['pages']}
 for name,target in [('聊天','常用'),('计算器','工具'),('文字组件','工具'),('示例计数','常用'),('设置','常用')]:
    p.get_by_label('移动 '+name+' 到分页',exact=True).select_option(ids[target])
 # Move App and widget across pages explicitly.
 p.get_by_label('移动 计算器 到分页',exact=True).select_option(ids['常用'])
 p.get_by_label('移动 文字组件 到分页',exact=True).select_option(ids['常用'])
 p.get_by_label('移动 文字组件 到分页',exact=True).select_option(ids['工具'])
 set_range(p.get_by_label('默认列数',exact=True),3);set_range(p.get_by_label('默认行数',exact=True),2)
 set_range(p.get_by_label('默认图标大小',exact=True),58);set_range(p.get_by_label('默认图标间距',exact=True),11)
 p.locator('.desk-page-editor').nth(0).get_by_role('button',name='配置本页',exact=True).click()
 p.locator('.desk-page-editor').nth(0).get_by_text('单独设置本页网格',exact=True).locator('input').check()
 set_range(p.get_by_label('工具 每页列数',exact=True),2);set_range(p.get_by_label('工具 每页行数',exact=True),3)
 set_range(p.get_by_label('工具 图标大小 (px)',exact=True),46);set_range(p.get_by_label('工具 图标间距 (px)',exact=True),7);set_range(p.get_by_label('工具 页面留白 (px)',exact=True),9)
 expected=draft(p)['desktop'];print('RECIPE',json.dumps(expected,ensure_ascii=False),flush=True)
 assert expected['pages'][0]['grid']['cols']==2 and expected['pages'][0]['grid']['iconSize']==46
 assert expected['pages'][0]['componentIds'] and 'calculator' in expected['pages'][1]['moduleIds']
 p.reload();assert draft(p)['desktop']==expected
 report('跨页移动内置 App/自定义 App/组件/设置；独立列数、行数、图标、间距、留白；草稿刷新不丢')
 tab(p,2);f=p.frame_locator('.phone-frame iframe');f.locator('.desk-count').wait_for()
 info=inspect(f);print('PREVIEW',json.dumps(info,ensure_ascii=False),flush=True)
 first=info[0];assert first['name']=='工具' and first['cols']=='2' and first['gap']=='7px' and first['icon']=='46px'
 assert 'calculator' in info[1]['apps'] and first['widgets']
 assert info[2]['name']=='空白页'
 assert fit(f)
 f.locator('.desk-count').wait_for()
 assert pageinfo(f).startswith('1 /')
 p.screenshot(path=str(OUT/'before-swipe.png'))
 swipe(p,f.locator('.desk-pages'),True)
 p.screenshot(path=str(OUT/'after-swipe.png'))
 assert pageinfo(f).startswith('2 /'),pageinfo(f)
 swipe(p,f.locator('.desk-pages'),False)
 assert pageinfo(f).startswith('1 /'),pageinfo(f)
 f.locator('[data-desk-go="2"]').click();p.wait_for_timeout(550)
 assert pageinfo(f).startswith('3 /'),pageinfo(f)
 report('390×844 编辑器实时预览：真实触摸左滑/右滑与点按页码，空页可到达')
 p.screenshot(path=str(OUT/'preview-390.png'),full_page=False)
 tab(p,3)
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 product=OUT/'分页演示成品.html';dl.value.save_as(product)
 with p.expect_download() as dl:p.get_by_text('保存配方',exact=True).click()
 recipefile=OUT/'分页演示配方.json';dl.value.save_as(recipefile)
 html=product.read_text();embedded=json.loads(re.search(r'<script type="application/json" id="pf-recipe">([\s\S]*?)</script>',html).group(1))
 assert embedded['recipe']['desktop']==expected
 assert json.loads(recipefile.read_text())['recipe']['desktop']==expected
 report('实际下载 HTML 成品和 JSON 配方；两份分页配置内容与草稿一致')
 # 如终端未联网，成品仍可从文件直接打开。每个尺寸用新的浏览器页面。
 for width,height in [(320,640),(390,844),(430,932)]:
    dest=ctx.new_page();dest.set_viewport_size({'width':width,'height':height});dest.on('pageerror',lambda e:errors.append(str(e)))
    dest.goto(product.resolve().as_uri())
    assert inspect(dest)==info,(width,inspect(dest),info)
    assert fit(dest) and check_visible_geometry(dest),(width,'geometry')
    swipe(dest,dest.locator('.desk-pages'),True);assert pageinfo(dest).startswith('2 /'),(width,pageinfo(dest))
    swipe(dest,dest.locator('.desk-pages'),False);assert pageinfo(dest).startswith('1 /'),(width,pageinfo(dest))
    dest.locator('[data-desk-step="1"]').click();dest.wait_for_timeout(500);assert pageinfo(dest).startswith('2 /')
    dest.locator('.desk-page[data-desk-page="1"] [data-open="calculator"]').click()
    assert dest.locator('#page-calculator').is_visible()
    dest.evaluate('genHome()');dest.wait_for_timeout(300)
    # Open custom counter from second page; verify intact runtime.
    if not pageinfo(dest).startswith('2 /'):
        dest.locator('[data-desk-go="1"]').click();dest.wait_for_timeout(500)
    dest.locator('.desk-page[data-desk-page="1"] [data-open^="custom-"]').click()
    assert dest.locator('[data-cnt="1"]').is_visible()
    before=int(dest.locator('.counter-num').inner_text())
    dest.locator('[data-cnt="1"]').click()
    assert int(dest.locator('.counter-num').inner_text())==before+1
    dest.evaluate('genHome()')
    dest.screenshot(path=str(OUT/f'product-{width}.png'))
    dest.close()
    report(f'{width}×{height} 成品：离线打开、左右滑、上一/下一页、计算器、自定义计数器、无横向溢出')
 # Reimport both HTML and JSON through actual file input in editor and compare state.
 p.goto(GEN);tab(p,3)
 fileinput=p.locator('input[type=file][accept*=".html"]').first
 fileinput.set_input_files(str(product));p.wait_for_timeout(450)
 assert draft(p)['desktop']==expected
 fileinput.set_input_files(str(recipefile));p.wait_for_timeout(450)
 assert draft(p)['desktop']==expected
 report('导入已生成 HTML 与 JSON 后可继续编辑，分页配置完全一致')
 # Switch category mode and check actual tab and touch swipe; then continuous scroll.
 tab(p,0); p.get_by_role('button',name='分类分页',exact=True).click()
 tab(p,2);f=p.frame_locator('.phone-frame iframe');f.locator('.desk-tabs').wait_for()
 f.locator('[data-desk-tab="1"]').click();assert f.locator('[data-desk-page="1"]').is_visible() and not f.locator('[data-desk-page="0"]').is_visible()
 swipe(p,f.locator('.desk-pages'),False);assert pageinfo(f).startswith('1 /')
 tab(p,3)
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 category=OUT/'分类分页成品.html';dl.value.save_as(category)
 dest=ctx.new_page();dest.goto(category.resolve().as_uri());dest.locator('[data-desk-tab="1"]').click()
 assert dest.locator('[data-desk-page="1"]').is_visible()
 swipe(dest,dest.locator('.desk-pages'),False);assert pageinfo(dest).startswith('1 /')
 dest.close()
 report('分类分页：预览/导出成品均可点击分类及触屏滑动，分类正确显隐')
 tab(p,0);p.get_by_role('button',name='单页滚动',exact=True).click()
 tab(p,2);f=p.frame_locator('.phone-frame iframe');f.locator('.desk-pages.mode-scroll').wait_for()
 assert f.locator('.desk-nav').count()==0
 assert f.locator('.desk-page:not([hidden])').count()>=3
 f.locator('#home').evaluate('e=>e.scrollTop=e.scrollHeight')
 assert f.locator('#home').evaluate('e=>e.scrollTop>0')
 tab(p,3)
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 sc=OUT/'单页滚动成品.html';dl.value.save_as(sc)
 dest=ctx.new_page();dest.goto(sc.resolve().as_uri())
 dest.locator('#home').evaluate('e=>e.scrollTop=e.scrollHeight');assert dest.locator('#home').evaluate('e=>e.scrollTop>0') and dest.locator('.desk-nav').count()==0
 report('单页滚动：预览/成品实际滚动、所有分区可访问、不显示横向翻页控件')
 assert not errors,errors
 print('ALL DESKTOP BROWSER CHECKS PASSED',flush=True)
 b.close()
