"""实际导出、三接口选择、模拟麦克风/语音 API、世界书、备份隔离；所有外网请求阻断。"""
import json,os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('PF_VOICE_OUTPUT',tempfile.mkdtemp(prefix='pf-voice-')));OUT.mkdir(parents=True,exist_ok=True)
def report(s):print('PASS',s,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
 external=[]
 def route(r):
  if r.request.url.startswith(('file:','blob:','data:')):r.continue_()
  else:external.append(r.request.url);r.abort()
 c.route('**/*',route)
 # browser API mocks: no credentials/audio leave this page.
 c.add_init_script("""window.voiceTest={sr:0,mic:0,tracks:0,net:[],spoken:0,play:0,deny:false};
 window.SpeechRecognition=class {start(){voiceTest.sr++;this.onstart?.();window.mockSpeech=this}stop(){this.onend?.()}abort(){this.onend?.()}};
 Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){voiceTest.mic++;return voiceTest.deny?Promise.reject(new DOMException('Denied','NotAllowedError')):Promise.resolve({getTracks(){return [{stop(){voiceTest.tracks++}}]}})}}});
 window.MediaRecorder=class {constructor(){this.mimeType='audio/webm';this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['synthetic'],{type:this.mimeType})});this.onstop?.()}};
 window.Audio=class {play(){voiceTest.play++;return Promise.resolve()}pause(){}};
 Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},speak(){voiceTest.spoken++}}});
 const nativeFetch=window.fetch;
 window.fetch=async function(url,o){if(String(url).startsWith('https://voice.invalid/')){voiceTest.net.push({url:String(url),method:o.method,auth:o.headers.Authorization,body:o.body instanceof FormData?{model:o.body.get('model'),file:o.body.get('file').name}:JSON.parse(o.body)});
 return String(url).endsWith('/transcriptions')?new Response(JSON.stringify({text:'模拟识别结果'}),{headers:{'Content-Type':'application/json'}}):new Response(new Blob(['fake audio'],{type:'audio/mpeg'}))}
 if(String(url).startsWith('https://chat.invalid/')){voiceTest.net.push({url:String(url),headers:o.headers,body:JSON.parse(o.body)});let v=String(url).includes(':generateContent')?{candidates:[{content:{parts:[{text:'模拟 Gemini'}]}}]}:String(url).endsWith('/messages')?{content:[{text:'模拟 Claude'}]}:{choices:[{message:{content:'模拟 OpenAI'}}]};return new Response(JSON.stringify(v))}
 return nativeFetch(url,o)};
 """)
 p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(6000)
 p.goto((ROOT/'dist/generator.html').resolve().as_uri())
 if p.locator('.guide-mask').count():p.get_by_text('跳过教程',exact=True).click()
 p.locator('[data-feature-preset=minimal-chat]').click()
 assert p.locator('#ai-quick-entry button').get_attribute('aria-pressed')=='true'
 assert p.locator('[data-feature-preset=minimal-chat]').get_attribute('aria-pressed')=='true'
 p.locator('[data-feature-preset=daily-companion]').click()
 p.get_by_label('搜索模块').fill('世界书')
 assert p.get_by_role('switch',name='世界书',exact=True).get_attribute('aria-checked')=='true'
 p.locator('.tabs button').nth(3).click()
 with p.expect_download() as dl:p.get_by_text('导出小手机 HTML',exact=True).click()
 dest=OUT/'公测实际导出.html';dl.value.save_as(dest)
 q=c.new_page();q.on('pageerror',lambda e:errors.append(str(e)));q.set_default_timeout(5000);q.goto(dest.resolve().as_uri())
 q.evaluate('genOpen("settings")')
 sel=q.locator('[data-set=ai-format]')
 assert sel.is_visible() and q.locator('#set-ai-key').is_visible()
 assert sel.locator('option').all_text_contents()==['OpenAI 兼容','Claude','Gemini']
 assert q.locator('[data-set=voice-stt-mode]').is_visible() and q.locator('[data-set=voice-tts-mode]').is_visible()
 assert q.locator('[data-set=voice-auto]').is_checked()==False
 q.screenshot(path=str(OUT/'AI接口.png'))
 report('实际导出：三格式、密钥、语音设置无需展开即可使用，默认不自动朗读')
 # select format, save & only mock requests (never live).
 def fill(selector,val):
  el=q.locator(selector);el.fill(val);el.press('Tab')
 fill('[data-set=ai-base]','https://chat.invalid/v1');fill('[data-set=ai-model]','dummy');fill('#set-ai-key','fake-chat-key')
 for mode in ('openai','claude','gemini'):
  sel.select_option(mode)
  answer=q.evaluate("genAiCall([{role:'user',content:'测试'}])")
  assert '模拟' in answer
 assert q.evaluate('voiceTest.net.map(x=>x.url)')==['https://chat.invalid/v1/chat/completions','https://chat.invalid/v1/messages','https://chat.invalid/v1/models/dummy:generateContent']
 report('OpenAI / Claude / Gemini 三种请求与响应解析均使用本地假服务通过')
 # Remove AI test credentials to ensure chat stays local
 fill('#set-ai-key','')
 q.evaluate('genOpen("chat-core")');mic=q.locator('#chat-voice-btn')
 mic.click();assert q.evaluate('voiceTest.sr')==1
 mic.click();assert q.evaluate('voiceTest.sr')==1
 mic.click();q.evaluate("mockSpeech.onresult({results:[[{transcript:'系统模拟识别'}]],resultIndex:0});mockSpeech.onend()")
 assert '系统模拟识别' in q.locator('#chatin').input_value()
 q.locator('#chatin').fill('你好');q.locator('#chat-send').click();q.wait_for_timeout(500)
 assert q.evaluate('voiceTest.spoken')==0
 q.locator('#chat-read-btn').click();assert q.evaluate('voiceTest.spoken')==1
 report('系统麦克风：开始/停止/识别填入；按钮重复点击不重复发起；默认不朗读')
 q.evaluate('genOpen("settings")')
 q.locator('[data-set=voice-stt-mode]').select_option('api');q.locator('[data-set=voice-tts-mode]').select_option('api')
 for k,v in {'sttBase':'https://voice.invalid/v1','sttKey':'dummy-stt-secret','sttModel':'whisper-1','ttsBase':'https://voice.invalid/v1','ttsKey':'dummy-tts-secret','ttsModel':'tts-1','ttsVoice':'alloy'}.items():fill('[data-voice-cfg='+k+']',v)
 q.locator('[data-voice-fields=stt]').scroll_into_view_if_needed();q.screenshot(path=str(OUT/'语音API.png'))
 q.evaluate('genOpen("chat-core")')
 q.evaluate('voiceTest.deny=true');mic.click();q.wait_for_timeout(150);assert q.evaluate('voiceTest.mic')==1;assert q.evaluate("voiceTest.net.filter(x=>x.url.includes('transcriptions')).length")==0
 q.wait_for_timeout(350);assert q.evaluate('voiceTest.mic')==1
 q.evaluate('voiceTest.deny=false');mic.click();q.wait_for_timeout(100);mic.click();q.wait_for_timeout(150)
 assert '模拟识别结果' in q.locator('#chatin').input_value();assert q.evaluate('voiceTest.tracks')==1
 q.locator('#chat-read-btn').click();q.wait_for_timeout(100)
 assert q.evaluate("voiceTest.net.filter(x=>x.url.includes('audio/')).map(x=>x.auth)")==['Bearer dummy-stt-secret','Bearer dummy-tts-secret']
 assert q.evaluate('voiceTest.play')==1
 q.locator('#chat-stop-voice').click()
 mic.click();q.wait_for_timeout(100);q.evaluate('genHome()');q.wait_for_timeout(150)
 assert q.evaluate("voiceTest.net.filter(x=>x.url.includes('transcriptions')).length")==1 and q.evaluate('voiceTest.tracks')==2
 backup=q.evaluate('JSON.stringify(genCollect())')
 assert 'dummy-stt-secret' not in backup and 'dummy-tts-secret' not in backup and 'voice.invalid' not in backup and 'voice-stt-mode' not in backup
 assert 'dummy-tts-secret' not in dest.read_text()
 report('模拟权限拒绝无重试；录音停录、API 转文字、独立 TTS 朗读、离开停止、Key/接口配置不进备份')
 q.reload();q.evaluate('genOpen("settings")');assert q.locator('[data-set=voice-stt-mode]').input_value()=='api' and q.locator('[data-voice-cfg=sttKey]').input_value()=='dummy-stt-secret'
 # worldbook shared topic string store and independent app actual click from chat
 q.evaluate('genOpen("chat-core")');q.locator('#chat-world').click()
 assert q.locator('#page-worldbook-app').is_visible()
 q.locator('#world-entry').fill('示例世界：海边小镇');q.locator('#world-save').click()
 assert '海边小镇' in q.locator('#world-list').inner_text()
 q.locator('[data-world-edit="0"]').click();q.locator('#world-entry').fill('示例世界：星空图书馆');q.locator('#world-save').click()
 q.locator('#world-search').fill('星空');assert '星空图书馆' in q.locator('#world-list').inner_text()
 assert q.evaluate("JSON.parse(topicDB.getItem('gen_worldbook'))")==['示例世界：星空图书馆']
 q.locator('#world-search').fill('');q.screenshot(path=str(OUT/'世界书.png'))
 q.evaluate('genOpen("settings")');fill('#set-ai-key','fake-chat-key');q.evaluate('genOpen("chat-core")');q.locator('#chatin').fill('你好');q.locator('#chat-send').click();q.wait_for_timeout(250)
 assert '星空图书馆' in json.dumps(q.evaluate("voiceTest.net.at(-1).body"),ensure_ascii=False)
 q.evaluate('genOpen("worldbook-app")');q.once('dialog',lambda d:d.accept());q.locator('[data-world-del="0"]').click()
 assert q.evaluate("JSON.parse(topicDB.getItem('gen_worldbook'))")==[]
 report('世界书桌面页和聊天入口共用话题数据；增改查删、实际聊天模拟请求注入均通过')
 assert not errors,errors
 assert not external,external
 print('VOICE_BROWSER_PASS',flush=True);b.close()
