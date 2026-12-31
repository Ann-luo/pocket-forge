// Shared mobile surface for legacy pages and apps mounted through the SDK.
export const skin=String.raw`
[hidden]{display:none!important}
*{-webkit-tap-highlight-color:transparent;overflow-wrap:anywhere}
input,textarea,select,button{font-family:inherit;min-width:0;max-width:100%;accent-color:var(--accent)}
button,summary,.file-btn{cursor:pointer;touch-action:manipulation}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
body{--line:color-mix(in srgb,var(--text) 12%,transparent);--wash:color-mix(in srgb,var(--surface) 65%,var(--tile));--soft:color-mix(in srgb,var(--accent) 11%,var(--surface))}
.decor-band{height:6px}
#home,.page{height:calc(100vh - 6px);height:calc(100dvh - 6px)}
#home .status{padding:calc(10px + env(safe-area-inset-top)) 20px 0;letter-spacing:.04em;font-size:12px}
#home .hero{margin:10px 0 12px;gap:0;border-radius:calc(var(--radius) + 4px);background:linear-gradient(110deg,var(--surface),var(--tile));overflow:hidden;isolation:isolate}
.hero-clock,.hero-art{border:0;border-radius:0;background:none}
.hero-clock{padding:8px 4px 8px 20px}.hero-art img{object-position:50% 48%;mask-image:linear-gradient(90deg,transparent,#000 27%)}
.hero-time{font-variant-numeric:tabular-nums;letter-spacing:-.045em}
.hero-name{font-size:13px;margin-top:4px;color:var(--text)}
.desk-page-name{font:500 12px system-ui;color:var(--muted);letter-spacing:.1em;margin-bottom:6px}
.desk-pages{max-height:100%}.desk-pages .desk-page:only-child .desk-page-name{display:none}
.desk-pages.mode-swipe,.desk-pages.mode-swipe .desk-page{touch-action:pan-y}
.desk-pages.mode-swipe .desk-page,.desk-pages.mode-category .desk-page{overflow-y:auto;overflow-x:hidden;scrollbar-width:none}
.desk-page .grid{flex:none;gap:clamp(5px,var(--gap),22px) min(var(--gap),3%);padding-block:9px;grid-template-rows:none;grid-auto-rows:max-content;align-content:start}
.tile-img{flex:none;max-height:none;aspect-ratio:1}
.tile-img svg{max-width:65%;max-height:65%}.tile-label{font-size:12.5px}
.dock-item{min-width:0}.dock-item span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dock{background:var(--dock-bg);box-shadow:0 5px 20px var(--line)}
.desk-dots i{cursor:pointer}.desk-dots i.on{width:17px;border-radius:8px}
#home footer{line-height:1.5;overflow:visible;padding:2px 6px calc(88px + env(safe-area-inset-bottom))}
#home:not(:has(.dock)) footer{padding-bottom:10px}
#home .widgets{overflow:auto;scrollbar-width:none}
.link-rescue{border:none;background:none;text-decoration:underline;text-underline-offset:3px;padding:4px}
[data-desk-mode=scroll] #home .desktop{flex:none;min-height:auto}
[data-layout=list] .tile,[data-layout=minimal] .tile{grid-column:1!important}
[data-layout=list] .tile .tile-img,[data-layout=minimal] .tile .tile-img{width:40px;height:40px}
body[data-layout=cards] .tile{padding:11px 14px;gap:5px}
body[data-layout=cards] .tile .tile-img{width:46px;height:46px}
.page{padding-bottom:calc(36px + env(safe-area-inset-bottom));scroll-padding:72px}
.app-head{box-shadow:none;border-color:var(--line);height:calc(58px + env(safe-area-inset-top));padding-top:env(safe-area-inset-top);flex-shrink:0}
.app-head h2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.app-head-icon{order:3;margin-left:auto;flex:none;border:0;background:var(--soft)}
.back-btn{box-shadow:none;border:0;background:transparent;flex:none;width:36px;padding:0}
.pf-mount{margin-top:16px}
.pf-panel{padding:16px;margin-bottom:14px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius)}
.pf-panel h3{margin:2px 0 14px;font-family:var(--font-display)}
.pf-panel .empty-state,.pf-mount .empty-state{padding:22px 8px;color:var(--muted);font-size:14px}
.pf-panel :is(textarea,input,select){max-width:100%}
.pf-panel .primary-btn{width:100%;margin-top:8px}
.app{border-color:var(--line);box-shadow:0 5px 18px color-mix(in srgb,var(--text) 4%,transparent)}
.app p{line-height:1.65}.btn-row>*{min-width:0}
.app input:not([type=checkbox]),.app textarea,.app select{background:var(--wash);border:1px solid var(--line);color:var(--text)}
input::placeholder,textarea::placeholder{color:var(--muted);opacity:.86;font-size:14px}
.app input:focus,.app textarea:focus{border-color:var(--accent)}
.ghost-btn{border-color:var(--line);padding:0 12px;font-size:14px}
.ghost-btn.danger{color:color-mix(in srgb,var(--text),#df353c)}
.ghost-btn:active,.chip-btn:active{background:var(--soft)}
.list-row{gap:7px}.list-row>span:first-child{flex:1;min-width:0}.list-row .btn-row{flex-shrink:0;max-width:62%}
.list-row .ghost-btn{padding:0 10px}.memo-card-head{flex-wrap:wrap;gap:6px}
.memo-card-head>span:first-child{width:100%;line-height:1.55;white-space:pre-wrap}
.memo-card-head>span:last-child{display:flex;gap:3px;flex-wrap:wrap}
.memo-card-head .ghost-btn{padding:0 6px;font-size:12px;min-height:36px;border:0;background:transparent}
.memo-card{padding:14px;border-color:var(--line)}
.memo-card summary,.pf-ledger summary{color:var(--muted);font-size:12px;padding-block:6px}
.memory-app,.settings-app,.chat-app{padding:0;border:0;background:transparent;box-shadow:none}
#palace-cover{position:relative;overflow:hidden;background:linear-gradient(115deg,var(--surface),var(--soft));border:1px solid var(--line);border-radius:var(--radius);margin-bottom:12px}
#palace-cover svg{position:absolute;width:36%;right:0;top:50%;transform:translateY(-50%);color:var(--icon-ink)}
#mem-today{padding:17px 30% 17px 16px;position:relative}
#mem-today small{color:var(--muted);font-size:10px;letter-spacing:.08em}
#mem-today b{display:block;font-size:22px;letter-spacing:.06em;margin:3px 0 5px;font-family:var(--font-display)}
#mem-today .muted{font-size:12px}
.memory-app>.btn-row{margin:3px 0}.memory-app .btn-row input{min-width:0}
.pf-fold,.manual-app,.set-group{background:var(--surface);border:1px solid var(--line);border-radius:15px;margin:8px 0;padding:0 14px}
.pf-fold>summary,.set-group>summary,.manual-app>summary{list-style:none;padding:14px 0;font-size:14px;font-weight:600}
.pf-fold>summary:after,.set-group>summary:after,.manual-app>summary:after{content:'＋';float:right;color:var(--muted)}
details[open]>summary:after{content:'−'}
#mem-views,.clock-app .seg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));background:var(--soft);border-radius:14px;gap:3px;padding:4px;margin-top:16px}
#mem-views button,.clock-app .seg button{background:transparent;border:0;min-height:37px;padding:0;font-size:14px;border-radius:11px;color:var(--muted)}
#mem-views [aria-pressed=true],.clock-app .seg button.on{background:var(--surface);color:var(--text);box-shadow:0 2px 6px var(--line);font-weight:bold}
#mem-extra svg{border-radius:16px;background:radial-gradient(ellipse at 55% 48%,#323560,#11132c)}
#mem-filter,#mem-sort{font-size:14px}.pf-ledger{padding:4px}
#mem-out:not(:empty),#rescue-msg:not(:empty){background:var(--surface);padding:12px;border-radius:12px}
#page-chat-core{padding-bottom:0;height:calc(var(--pf-height,100dvh) - 6px)}
#page-chat-core .chat-app{margin:0 0 env(safe-area-inset-bottom);padding:0 0 8px;border-radius:0}
.chat-head{padding:10px 2px;border-color:var(--line)}
.chatlog{gap:13px;min-height:64px}.bubble-row{flex:none}.bubble{box-shadow:none;border:1px solid var(--line);max-width:85%}
.chatlog .empty-state{margin:auto;min-width:75%;max-width:100%;border:0;background:none}.chatlog .empty-icon{color:var(--accent)}
.chatlog .empty-state p{font-size:13px}.chatlog .empty-state strong{font-size:18px}
.more-chat{margin:0;padding:3px 0;flex-wrap:nowrap;gap:4px;overflow-x:auto;flex:none;scrollbar-width:none}
.more-chat .ghost-btn{min-width:39px;flex:none;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;background:transparent;border:0;padding:0 8px;font-size:13px;margin:0}
.more-chat svg{width:21px;height:21px;color:var(--icon-ink)}
.chat-input-row{order:10;position:static;flex:none;background:none;border:0;padding:2px 0;gap:8px}
.chat-input-row input{min-width:0;flex:1;width:0!important;height:46px;margin:0!important;background:var(--surface)!important}
#chat-emoji,#chat-world-box,#chat-quote{max-height:25dvh;overflow:auto;flex-shrink:0}
#chat-emoji{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
#chat-emoji button{padding:0}.send-btn{padding:0 18px}
.transfer{display:flex;align-items:center;gap:14px;text-align:left;background:var(--soft);width:100%;padding:16px;color:var(--text);border:1px solid var(--line);border-radius:var(--radius);margin-top:14px;font-size:16px}
.transfer span{flex:1}.transfer small{display:block;color:var(--muted);margin-top:4px;font-size:12px}
.rescue-body{max-width:520px;margin:auto}.file-btn{display:flex;align-items:center;justify-content:center}
.rescue-body .app>.ghost-btn{width:100%;margin:5px 0}
.pf-topics:empty{display:none}.pf-topics select{font-size:14px}
.set-group label{font-size:14px;color:var(--text);margin:0 0 10px}
.set-group .muted{font-size:12px}#gen-settings .check-row{border:0}
.calc-key{box-shadow:none}.calc-key.fn,.calc-key.op{background:var(--soft)}
.clock-app .seg{margin:0}
[data-cpane=clk]{padding:26px 0}
.clock-big{font:600 clamp(31px,9vw,44px) system-ui;font-variant-numeric:tabular-nums;text-align:center;letter-spacing:.02em}
.cal-head{gap:5px}.cal-day{min-width:0;padding:2px}
#todo-count{font-weight:600;color:var(--icon-ink)}
@media(max-height:530px){#home .hero,.status{display:none}.dock{display:none}#home footer{padding-bottom:2px}.chat-head{display:none}.chatlog{min-height:28px}.app-head{height:41px}#page-chat-core .chat-app{overflow:auto}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
export const interactions=String.raw`
function pfTopics(){
  document.querySelectorAll('.pf-topics').forEach(box=>{
    box.replaceChildren();
    var rooms=pfRooms();if(Object.keys(rooms).length<2)return;
    var select=document.createElement('select');select.setAttribute('aria-label','当前房间和话题');
    for(var [conv,t] of Object.entries(rooms)){var opt=new Option(pfName(t),conv);select.add(opt)}
    select.value=pfCurrent;
    select.onchange=()=>{if(confirm('切换话题会重新打开小手机，未保存的输入将丢失。继续？'))pfSwitch(select.value);else select.value=pfCurrent};
    box.append(select)
  });
}
pfTopics();
(function(){
  var find=id=>document.getElementById(id),settings=find('gen-settings');
  if(settings){
    var group;
    for(var el of Array.from(settings.children)){
      if(el.classList.contains('sub-title')){
        group=document.createElement('details');group.className='set-group';
        var title=document.createElement('summary');title.textContent=el.textContent;group.append(title);
        group.open=['AI 接口','语音','角色'].includes(title.textContent);if(title.textContent==='AI 接口')group.dataset.aiGroup='true';el.replaceWith(group);
      }else if(group)group.append(el)
    }
    var aiGroup=settings.querySelector('[data-ai-group]');if(aiGroup){settings.prepend(aiGroup);var test=find('ai-test-box');if(test)aiGroup.append(test)}
    var voiceGroup=Array.from(settings.querySelectorAll('.set-group')).find(g=>g.firstChild.textContent==='语音');if(voiceGroup){if(aiGroup)aiGroup.after(voiceGroup);else settings.prepend(voiceGroup)}
    find('find-settings').oninput=function(){
      var q=this.value.trim().toLowerCase();for(var g of settings.querySelectorAll('.set-group')){
        g.hidden=q&&!g.textContent.toLowerCase().includes(q);g.open=q?!g.hidden:['AI 接口','语音','角色'].includes(g.firstChild.textContent)
      }
    }
  }
  var tools=document.querySelector('.more-chat');
  if(tools){
    for(var id of ['chat-regen','chat-voice-btn','chat-img-btn','chat-emoji-btn'])tools.prepend(find(id));
    var chat=document.querySelector('.chat-head-main');
    if(pfCurrent!==pfDefault){var info=document.createElement('small');info.className='muted';info.textContent=pfRooms()[pfCurrent].topic.name;chat.append(info)}
    if(window.visualViewport){
      var resize=()=>document.documentElement.style.setProperty('--pf-height',visualViewport.height+'px');
      visualViewport.addEventListener('resize',resize);resize()
    }
  }
  window.addEventListener('error',ev=>{if(ev.error?.name==='QuotaExceededError')genToast('保存失败，本地空间不足。请先备份。')});
})();
`;
