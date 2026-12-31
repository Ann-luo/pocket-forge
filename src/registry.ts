import type { ModuleManifest } from './types';
// 模块注册表:阶段0只登记契约与第一梯队最小运行时;source 标注本体来源与接入状态,
// 未接入模块不得出现在可选清单里冒充已实现(available=false 的只登记不展示)。
export interface RegistryEntry extends ModuleManifest { available: boolean; }
const esc = (s: string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const REGISTRY: RegistryEntry[] = [
 { id:'core-platform', name:'系统底线(救急/备份/存储)', icon:'🛟', layer:'L0-platform', version:'0.1.0',
   requires:[], optional:[], dataKeys:['gen_backup_meta'], cost:'free', defaultOn:true, removable:false, available:true,
   source:'本体 assets/rescue.html + PStore 思想;阶段0为原创最小实现' },
 { id:'identity-engine', name:'角色与话题', icon:'👤', layer:'L1-engine', version:'0.1.0',
   requires:['core-platform'], optional:[], dataKeys:['gen_agents','gen_rooms'], cost:'free', defaultOn:true, removable:false, available:true,
   source:'本体 js/core/state/* 待抽接口;阶段0仅占位契约' },
 { id:'ai-engine', name:'AI 接口(三格式)', icon:'🤖', layer:'L1-engine', version:'0.1.0',
   requires:['core-platform'], optional:[], dataKeys:['gen_ai_cfg'], cost:'api-optional', defaultOn:false, removable:true, available:true,
   source:'本体 js/provider.js 待抽接口;阶段0仅配置占位,Key 只存成品本地' },
 { id:'chat-core', name:'聊天(最简核心)', icon:'💬', layer:'L2-experience', version:'0.1.0',
   requires:['identity-engine'], optional:['ai-engine','memory-engine'], dataKeys:['gen_chat'], cost:'api-optional',
   defaultOn:true, removable:true, available:true, source:'本体 js/chat/* 待接入;阶段0本地回声验证架构兼容',
   runtime:`<div class="app"><h2>💬 聊天</h2><div id="chatlog" class="log"></div>
     <div class="row"><input id="chatin" placeholder="说点什么…" aria-label="聊天输入"><button onclick="genChatSend()">发送</button></div>
     <p class="muted">未配置 AI 时为本地回声;在成品设置里填自己的 Key 后走模型(阶段1接入)。</p></div>
     <script>function genChatSend(){var i=document.getElementById('chatin'),l=document.getElementById('chatlog');
     if(!i.value.trim())return;l.innerHTML+='<p class="me">'+genEsc(i.value)+'</p><p class="ai">收到啦:'+genEsc(i.value)+'</p>';i.value='';l.scrollTop=1e9;}
     </script>` },
 { id:'memory-engine', name:'记忆引擎', icon:'🧠', layer:'L1-engine', version:'0.1.0',
   requires:['identity-engine'], optional:[], dataKeys:['gen_memory'], cost:'free', defaultOn:false, removable:true, available:false,
   source:'本体 js/memory/* 待分离引擎与宫殿UI(阶段3)' },
 { id:'clock', name:'时钟', icon:'🕐', layer:'L3-tool', version:'0.1.0', requires:['core-platform'], optional:[],
   dataKeys:[], cost:'free', defaultOn:true, removable:true, available:true, source:'第一梯队;阶段0原创最小实现',
   runtime:`<div class="app"><h2>🕐 时钟</h2><div id="genclock" class="big"></div></div>
     <script>setInterval(function(){var e=document.getElementById('genclock');if(e)e.textContent=new Date().toLocaleTimeString();},500);</script>` },
 { id:'calculator', name:'计算器', icon:'🧮', layer:'L3-tool', version:'0.1.0', requires:['core-platform'], optional:[],
   dataKeys:[], cost:'free', defaultOn:true, removable:true, available:true, source:'第一梯队;阶段0原创最小实现',
   runtime:`<div class="app"><h2>🧮 计算器</h2><input id="calc" inputmode="decimal" aria-label="算式" placeholder="如 12*8+3">
     <button onclick="genCalc()">=</button><div id="calcres" class="big"></div></div>
     <script>function genCalc(){var v=document.getElementById('calc').value;
     if(!/^[0-9+\\-*/.() ]+$/.test(v)){document.getElementById('calcres').textContent='只支持数字和 + - * /';return;}
     try{document.getElementById('calcres').textContent=String(Function('return ('+v+')')());}catch(e){document.getElementById('calcres').textContent='算式不对';}}</script>` },
 { id:'memo', name:'备忘录', icon:'📝', layer:'L3-tool', version:'0.1.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_memo'], cost:'free', defaultOn:true, removable:true, available:true, source:'第一梯队;阶段0原创最小实现',
   runtime:`<div class="app"><h2>📝 备忘录</h2><textarea id="memo" rows="8" aria-label="备忘"></textarea></div>
     <script>(function(){var t=document.getElementById('memo');t.value=localStorage.getItem('gen_memo')||'';
     t.oninput=function(){localStorage.setItem('gen_memo',t.value);};})();</script>` },
 { id:'calendar', name:'日历', icon:'📅', layer:'L3-tool', version:'0.1.0', requires:['core-platform'], optional:[],
   dataKeys:[], cost:'free', defaultOn:false, removable:true, available:true, source:'第一梯队;阶段0原创最小实现',
   runtime:`<div class="app"><h2>📅 日历</h2><div id="gencal" class="big"></div></div>
     <script>document.getElementById('gencal').textContent=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'});</script>` },
 // 以下为登记待接入(available=false):只进依赖梳理,不进可选清单
 { id:'music', name:'音乐/一起听', icon:'🎵', layer:'L2-experience', version:'0.0.0', requires:['core-platform'], optional:['ai-engine'],
   dataKeys:['gen_music'], cost:'api-optional', defaultOn:false, removable:true, available:false, source:'本体 js/features/playlist.js 等,阶段5' },
 { id:'cottage', name:'小屋', icon:'🏠', layer:'L2-experience', version:'0.0.0', requires:['identity-engine'], optional:['memory-engine'],
   dataKeys:['gen_cottage'], cost:'free', defaultOn:false, removable:true, available:false, source:'本体高耦合组合包,阶段5' },
 { id:'workshop', name:'自定义工坊', icon:'🧩', layer:'L2-experience', version:'0.0.0', requires:['core-platform'], optional:['ai-engine'],
   dataKeys:['gen_workshop'], cost:'api-optional', defaultOn:false, removable:true, available:false, source:'本体工坊9型/8型/17模板,阶段4' },
];
export const byId = (id: string) => REGISTRY.find(m => m.id === id);
export { esc };
