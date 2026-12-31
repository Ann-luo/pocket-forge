"""移动触屏滑动动效检查；参数：新成品 HTML [旧成品 HTML]。不联网、不调用模型。"""
import os,sys,json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 for fn in sys.argv[1:]:
  c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','blob:','data:')) else r.abort())
  p=c.new_page();p.goto(Path(fn).resolve().as_uri())
  el=p.locator('.desk-pages');box=el.bounding_box();assert box
  cdp=c.new_cdp_session(p);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
  def metrics():return {m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
  # 4 回合交替，真实 touchMove + page commit；记录帧间隔与布局次数，仅作为仿真参考。
  p.evaluate("""()=>{window.__pfFrames=[];window.__pfTracking=true;function f(t){window.__pfFrames.push(t);if(window.__pfTracking)requestAnimationFrame(f)}requestAnimationFrame(f)}""")
  prior=metrics()
  for n in range(4):
   start=box['x']+box['width']*(.87 if n%2==0 else .13);end=box['x']+box['width']*(.13 if n%2==0 else .87);y=box['y']+box['height']*.55
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':start,'y':y,'id':0}]})
   for i in range(1,14):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':start+(end-start)*i/13,'y':y,'id':0}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(400)
   expected=2 if n%2==0 else 1
   assert int(p.locator('.desk-count').inner_text().split('/')[0])==expected
   assert el.evaluate("""(e,i)=>Math.abs(e.querySelectorAll('.desk-page')[i].getBoundingClientRect().left-e.getBoundingClientRect().left)<2""",expected-1)
   assert p.locator('#home').is_visible()
  final=metrics();ts=p.evaluate('window.__pfTracking=false;window.__pfFrames');dt=[b-a for a,b in zip(ts,ts[1:])]
  report={k:round(final[k]-prior[k],4) for k in ['LayoutCount','RecalcStyleCount','ScriptDuration','LayoutDuration','TaskDuration'] if k in final}
  report.update({'frames':len(dt),'p95_ms':round(sorted(dt)[int(len(dt)*.95)-1],2),'max_gap_ms':round(max(dt),2),'visible_page':p.locator('.desk-count').inner_text(),'composite_track':p.locator('.desk-track').count()})
  print(Path(fn).name,json.dumps(report),flush=True)
  c.close()
 b.close()
