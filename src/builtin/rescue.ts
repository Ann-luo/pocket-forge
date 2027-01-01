// System recovery shell. Included before app scripts in every exported phone.
// It shares only the scoped storage/backup codec, never the desktop runtime.
export const RESCUE_CSS=String.raw`
#rescue{position:fixed;inset:0;z-index:300;overflow:auto;overscroll-behavior:contain;background:#101e35;color:#f7efd9;padding:max(20px,env(safe-area-inset-top)) 16px max(28px,env(safe-area-inset-bottom));font:15px/1.55 system-ui,sans-serif}
#rescue[hidden]{display:none!important}
#rescue .rescue-body{max-width:560px;margin:auto}
#rescue h2{font-size:27px;line-height:1.2;margin:10px 0 8px}
#rescue .rescue-hero{background:linear-gradient(135deg,#243a55,#14243b);border:1px solid #e7c98085;border-radius:22px;padding:18px;margin:0 0 14px}
#rescue .rescue-kicker{font-size:11px;letter-spacing:.22em;color:#ecd18a;font-weight:700}
#rescue .muted,#rescue small{color:#c8d0de;font-size:13px;line-height:1.55}
#rescue .app{margin:12px 0;background:#1c2c44;color:#f7efd9;border:1px solid #41546d;border-radius:16px;padding:16px;box-shadow:none}
#rescue button,#rescue .file-btn{font:inherit;display:flex;align-items:center;justify-content:center;min-height:46px;width:100%;white-space:normal;border:1px solid #6a7a8c;border-radius:12px;background:#273b54;color:#f7efd9;box-shadow:none;margin:7px 0;padding:8px 12px;text-align:center;cursor:pointer}
#rescue .primary-btn{color:#201b12;background:#ead18f;border-color:#ead18f;font-weight:700}
#rescue .danger{border-color:#c78d87;color:#ffd5d0}
#rescue .btn-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#rescue .btn-row>*{min-width:0}
#rescue .rescue-tag{display:inline-block;background:#2d405a;color:#ffe6a6;padding:4px 10px;border-radius:50px;font-size:12px}
#rescue #rescue-msg,#rescue #rescue-status{white-space:pre-wrap;overflow-wrap:anywhere;background:#182841;color:#f7efd9;padding:12px;border-radius:12px;font-size:13px}
#rescue code,.rescue-entry code{font-family:ui-monospace,monospace;overflow-wrap:anywhere}
.rescue-entry{width:100%;display:flex;align-items:center;gap:13px;padding:17px 14px;margin:10px 0 12px;text-align:left;background:linear-gradient(125deg,var(--accent),color-mix(in srgb,var(--accent) 78%,#101e35));color:var(--on-accent);border:0;border-radius:var(--radius);box-shadow:0 6px 16px color-mix(in srgb,var(--accent) 25%,transparent)}
.rescue-entry svg{width:30px;height:30px;flex:none}
.rescue-entry strong{display:block;font-size:18px;line-height:1.35}
.rescue-entry small{display:block;font-size:12px;line-height:1.55;margin-top:4px;color:inherit;opacity:.92}
.rescue-entry span{min-width:0;flex:1}
.pf-safe *, .pf-safe *::before,.pf-safe *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
.pf-safe .pf-visual-lock{display:none!important}
.pf-safe .pf-lock-art,.pf-safe .pf-lock-motif{display:none!important}
#pf-boot-rescue{position:fixed;left:12px;right:12px;bottom:max(24px,env(safe-area-inset-bottom));z-index:299;border:1px solid #ecd18a;border-radius:18px;background:#14243b;color:#f7efd9;padding:16px;box-shadow:0 8px 32px #0005}
#pf-boot-rescue button{background:#ecd18a;color:#201b12;border:0;padding:10px 18px;border-radius:12px;margin-top:10px}
`;
export function rescueMarkup(memory:boolean,lock:boolean){return `
<div id="rescue" hidden role="dialog" aria-label="备份与迁移救急页">
 <div class="rescue-body">
  <button id="rescue-close" type="button" class="ghost-btn">‹ 返回小手机</button>
  <div class="rescue-hero"><span class="rescue-kicker">POCKETFORGE · RECOVERY</span><h2 title="成品小手机内部的数据互通入口">备份救急中心</h2><p class="muted">白屏、卡住、忘密码时不用重装。先导出备份，再选择恢复方式。</p>
   <p class="muted">HTML 直达：把 <code>#rescue</code> 加在同一个 HTML 文件的地址末尾，例如 <code>我的小手机.html#rescue</code>，然后打开。不要另建文件或清除浏览器数据。APK/WebView 无地址栏时，点设置顶部横幅或锁屏救急入口。</p>
   <span class="rescue-tag" id="rescue-safe-tag">正在检查</span>
  </div>
  <div id="rescue-status" role="status"></div><p id="rescue-msg" role="status">先导出备份最稳妥。</p>
  <div class="app"><b>① 先保数据</b><p class="muted">整机私人备份包含本机应用、话题、桌面数据，不含 API/语音密钥和 PIN；私人备份不要分享。</p>
   <button type="button" class="primary-btn" id="rescue-export">一键导出救急备份（不带 Key）</button>
   ${memory?'<button type="button" id="rescue-memory" class="ghost-btn">导出全部话题记忆</button>':''}
   <label class="ghost-btn file-btn">恢复生成版私人备份 / 兼容 JSON<input type="file" id="rescue-import" accept=".json,application/json" hidden></label>
   <p class="muted">先预览并确认，再写入。恢复会替换文件中相应的同名分区。保留恢复前备份。</p>
  </div>
  <div class="app"><b>② 重启与恢复</b><p class="muted">两种重启都保留聊天、相册、记忆、设置和 PIN。</p>
   <button type="button" id="rescue-restart" class="ghost-btn">普通重启 · 重新打开小手机</button>
   <button type="button" id="rescue-safe" class="ghost-btn">安全模式重启 · 暂停动效与开场</button>
   ${lock?'<button type="button" id="rescue-clear-pin" class="ghost-btn danger">忘记密码 · 仅清除锁屏 PIN</button><p class="muted">确认后仅移除本机 PIN，不删除其他数据；安全模式不会绕过已设置的密码。</p>':''}
   <button type="button" id="rescue-diagnostics" class="ghost-btn">复制诊断信息（不含内容和密钥）</button>
   <p class="muted">安全模式可以再次进入救急中心关闭，普通重启保留当前模式。不会回滚版本或自动清空数据。</p>
  </div>
  <details class="app"><summary>③ 小手机（p-ent-phone）部分数据互通</summary>
   <p class="muted"><b>先认清两个手机：</b>现在是「掌间造物生成的小手机」（生成版）；「小手机（p-ent-phone）」是独立项目，不是掌间造物的旧版本。上面的恢复也支持 p-ent-phone 普通未加密备份、记忆包、工坊包。</p>
   <p class="muted">回传时请选择小手机（p-ent-phone）最新完整普通备份作底稿，生成 pent_backup_pocketforge.json。仅追加匹配话题的新文字消息、记忆、待办、备忘；恢复会替换有变化的分区。同编号修改不回传。务必保留原备份。</p>
   <label class="ghost-btn file-btn">生成回传文件（选小手机 p-ent-phone 最新备份）<input type="file" id="rescue-pent-export" accept=".json,application/json" hidden></label>
  </details>
 </div>
</div>`}

// This script is evaluated immediately after rescue markup, before any app code.
export const RESCUE_SCRIPT=String.raw`
(function(){
 var $=id=>document.getElementById(id),root=$('rescue'),status=$('rescue-status'),msg=$('rescue-msg'),safeKey='pf_safe_mode',lockedEntry=false,bootFailed=false;
 function say(s){msg.textContent=s}
 function usable(){try{return window.pfStorageAvailable===true&&!!window.localStorage}catch(e){return false}}
 function safe(){try{return usable()&&pfDB.getItem(safeKey)==='1'}catch(e){return false}}
 window.pfSafeMode=safe();
 document.documentElement.classList.toggle('pf-safe',window.pfSafeMode);
 function refresh(){
  var keys=0,bytes=0;try{if(!usable())throw Error('浏览器不允许读取本地存储');var data=genCollect();keys=Object.keys(data).length;bytes=new Blob([JSON.stringify(data)]).size;status.textContent='可读取的备份分区：'+keys+' 项 · 约 '+Math.ceil(bytes/1024)+' KB\n安全模式：'+(safe()?'开启':'关闭')+'\n'+(bootFailed?'主界面未正常启动，请先备份。':'本地存储可读取；不会自动上传。')}catch(e){status.textContent='无法读取本地存储，请不要清理浏览器数据：'+e.message}
  $('rescue-safe-tag').textContent=safe()?'安全模式已开启':'普通模式';
  $('rescue-safe').textContent=safe()?'退出安全模式并重启':'安全模式重启 · 暂停动效与开场';
 }
 function lockVisible(){return !!document.querySelector('[data-pf-lock="pin"]:not([hidden])')}
 window.pfOpenRescue=function(fromHash){
  lockedEntry=lockedEntry||lockVisible()||fromHash===true;
  root.hidden=false;root.scrollTop=0;refresh();
  document.getElementById('pf-boot-rescue')?.remove();
  return true
 };
 function removeHash(){if(location.hash==='#rescue'){try{history.replaceState(null,'',location.href.split('#')[0])}catch(e){location.hash=''}}}
 window.pfRescueClose=function(){
  var relock=lockedEntry;lockedEntry=false;removeHash();root.hidden=true;
  if(relock&&window.genLock?.hasPin())genLock.lockNow();
  // A direct recovery URL is never an alternative way to unlock a PIN-protected phone.
  if(relock&&!window.pfBooted){say('主界面没有正常启动，建议安全模式重启');root.hidden=false;}
 };
 function restart(){say('正在重新打开小手机…');removeHash();location.reload()}
 window.pfRescueRestart=restart;
 window.genRescueClearPin=function(){
  if(!usable()){say('无法写入本机存储，未清除密码');return false}
  try{pfDB.removeItem('gen_lock_pin');var pin=document.querySelector('[data-pf-lock="pin"]');if(pin)pin.hidden=true;say('锁屏密码已清除,点重启后直接进入。其他数据未动。');refresh();return true}catch(e){say('清除失败：'+e.message);return false}
 };
 $('rescue-close').onclick=window.pfRescueClose;
 $('rescue-restart').onclick=restart;
 $('rescue-safe').onclick=function(){try{if(!usable())throw Error('本地存储不可写');if(safe())pfDB.removeItem(safeKey);else pfDB.setItem(safeKey,'1');restart()}catch(e){say('安全模式切换失败，未删除数据：'+e.message)}};
 if($('rescue-clear-pin'))$('rescue-clear-pin').onclick=()=>{if(confirm('仅清除本机锁屏 PIN？聊天、相册、记忆和其他数据保留。'))genRescueClearPin()};
 $('rescue-export').onclick=()=>{try{if(!usable())throw Error('本地存储不可读取，不能生成空备份');genRescueExport();say('已提交救急备份下载，打开文件确认保存成功。')}catch(e){say('导出失败，未修改数据：'+e.message)}};
 if($('rescue-memory'))$('rescue-memory').onclick=()=>{try{if(!usable())throw Error('本地存储不可读取');genDownload('全部话题记忆.json',pfMemoryPack(false));say('已提交记忆包下载')}catch(e){say('导出失败：'+e.message)}};
 $('rescue-import').onchange=function(){if(!usable()){say('存储不可用，未导入');this.value='';return}genRescueImport(this)};
 $('rescue-pent-export').onchange=function(){if(!usable()){say('存储不可用');this.value='';return}genRescueExportPent(this)};
 $('rescue-diagnostics').onclick=async function(){
  var txt='PocketForge 生成版救急诊断\n存储可访问：'+(usable()?'是':'否')+'\n安全模式：'+(safe()?'开启':'关闭')+'\n主界面启动：'+(window.pfBooted?'已完成':'未完成')+'\n原生桥：'+(window.PentNative?'有':'无')+'\n浏览器：'+navigator.userAgent+'\n不含聊天内容、文件名、路径、密钥或错误原文。';
  try{await navigator.clipboard.writeText(txt);say('诊断已复制（不含私人内容和 Key）')}catch(e){say(txt)}
 };
 window.addEventListener('hashchange',()=>{if(location.hash==='#rescue')pfOpenRescue(true);else if(!root.hidden)pfRescueClose()});
 if(location.hash==='#rescue')pfOpenRescue(true);
 // Main-app failures must not take down the independent recovery UI.
 setTimeout(()=>{if(window.pfBooted||!root.hidden)return;bootFailed=true;var card=document.createElement('aside');card.id='pf-boot-rescue';card.innerHTML='<b>小手机好像还没启动起来</b><p>可以先打开救急页，导出备份后安全模式重启。</p>';var button=document.createElement('button');button.textContent='打开救急页';button.onclick=()=>pfOpenRescue();card.append(button);document.body.append(card)},8000);
})();
`;
