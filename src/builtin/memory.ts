export const MEMORY_RUNTIME = `
<div class="app memory-app">
  <div id="palace-cover">
    <svg viewBox="0 0 160 115" aria-hidden="true">
    <g fill="none" stroke="currentColor" opacity=".45"><ellipse cx="81" cy="50" rx="60" ry="25" transform="rotate(-23 81 50)"/><circle cx="81" cy="52" r="39" stroke-dasharray="2 5"/><circle cx="123" cy="19" r="4"/></g>
    <path d="M82 8Q85 28 101 31Q85 35 82 52Q78 35 63 31Q78 28 82 8M43 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3M115 37l2 6 6 2-6 2-2 6-2-6-6-2 6-2" fill="currentColor"/>
    <g stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path fill="var(--accent)" d="M18 60l62 12 62-12v34q-36-4-62 11-25-15-62-11z"/><path fill="var(--surface)" d="M25 51q32 0 55 14 21-14 55-14v37q-30-1-55 12-25-13-55-12z"/><path fill="none" d="M80 65v35M35 63q19 1 34 10M35 72q19 2 27 7M125 63q-19 1-34 10M125 72q-19 2-27 7"/></g></svg>
  <div id="mem-today"></div></div><div class="pf-topics"></div>
  <div class="btn-row"><input id="mem-search" placeholder="搜索内容、标签或心情" aria-label="搜记忆宫殿"></div>
  <div class="btn-row"><input id="mem-input" maxlength="500" placeholder="写一条新记忆…" aria-label="新记忆">
  <button type="button" class="primary-btn" id="mem-add">记住</button></div>
  <details class="pf-fold"><summary>分类、标签与提醒</summary><small>分层　 /　 类别　 /　 重要度（1–10）</small>
  <div class="btn-row">
    <select id="mem-kind" aria-label="分层" style="flex:1;min-width:0"><option value="episode">经历</option><option value="fact">事实</option><option value="feel">感受</option><option value="plan">计划</option></select>
    <select id="mem-cat" aria-label="类别" style="flex:1.4;min-width:0"><option value="identity">身份</option><option value="preference">偏好禁忌</option><option value="event" selected>重要事件</option><option value="promise">承诺约定</option><option value="relationship">关系变化</option><option value="explicit">用户交代</option><option value="daily">日常琐事</option><option value="emotion">情绪</option><option value="meme">梗</option></select>
    <input id="mem-imp" type="number" min="1" max="10" value="5" aria-label="重要度" style="max-width:76px">
  </div>
  <div class="btn-row"><input id="mem-why" placeholder="为什么记(可选)" aria-label="为什么记" style="flex:1;min-width:0">
  <input id="mem-tags" placeholder="标签,逗号分开(可选)" aria-label="标签" style="flex:1;min-width:0"></div>
  <div class="btn-row"><label class="muted">到期浮现 <input id="mem-trigger" type="date" aria-label="到期浮现日期"></label></div>
  </details><details class="pf-fold"><summary>整理与导入导出</summary>
  <div class="btn-row">
    <button type="button" class="ghost-btn" id="mem-dream">🌙 做梦整理</button>
    <button type="button" class="ghost-btn" id="mem-try">🔎 试召回</button>
    <button type="button" class="ghost-btn" id="mem-consolidate">🧩 整理巩固</button>
  </div></details>
  <div class="memo-card"><div class="sub-title">记忆宫殿 · 数据互通</div><div class="btn-row">
    <button type="button" class="ghost-btn" id="mem-export">导出当前话题</button>
    <label class="ghost-btn" style="display:inline-flex;align-items:center">导入记忆宫殿<input type="file" id="mem-import" accept=".json,application/json" hidden></label>
    <button type="button" class="ghost-btn" id="mem-export-all">导出全部话题</button>
    <button type="button" class="ghost-btn" id="mem-obsidian">🪨 导出 Obsidian</button>
  </div>
  <p class="muted">支持与独立项目「小手机（p-ent-phone）」互传 pent-memory / pent-memory-all 记忆包及旧记忆数组。两个项目各自在记忆宫殿导出或导入。记忆保存在本机，发送给 AI 需在设置中开启。</p></div>
  <div class="memo-card" id="mem-edit-panel" hidden>
    <div class="sub-title">编辑完整记忆</div>
    <label>原文<textarea id="mem-edit-text" rows="4" maxlength="20000"></textarea></label>
    <div class="btn-row"><label>重要度<input id="mem-edit-imp" type="number" min="1" max="10"></label><label>到期浮现<input id="mem-edit-date" type="date"></label></div>
    <div class="btn-row"><label>分层<select id="mem-edit-kind"><option value="episode">经历</option><option value="fact">事实</option><option value="feel">感受</option><option value="plan">计划</option></select></label><label>类别<select id="mem-edit-cat"></select></label></div>
    <label>为什么记<input id="mem-edit-why" maxlength="300"></label><label>标签（逗号分隔）<input id="mem-edit-tags"></label>
    <label>情绪<input id="mem-edit-emotion" maxlength="40"></label>
    <div class="btn-row"><label>情绪倾向（-1 至 1）<input id="mem-edit-valence" type="number" min="-1" max="1" step=".1"></label><label>情感强度（0 至 1）<input id="mem-edit-intensity" type="number" min="0" max="1" step=".1"></label></div>
    <label>手动关联同话题记忆<select id="mem-edit-links" multiple size="4"></select></label>
    <p class="muted">编辑会保留修订记录，仅改变当前话题，不调用模型。</p>
    <div class="btn-row"><button class="primary-btn" id="mem-edit-save">保存修改</button><button class="ghost-btn" id="mem-edit-cancel">取消</button></div>
  </div>
  <details class="pf-fold" id="mem-chat-pick"><summary>从当前话题聊天收藏记忆（本地）</summary><p class="muted">仅显示最近 30 条自己的文字消息，勾选后保存原文和来源，不会自动提炼或调用 AI。</p><div id="mem-chat-choices"></div><button type="button" class="ghost-btn" id="mem-chat-save">保存选中消息</button></details>
  <div id="mem-out" class="muted" aria-live="polite"></div>
  <div class="btn-row" id="mem-views">
    <button type="button" class="ghost-btn" data-mem-view="list">列表</button>
    <button type="button" class="ghost-btn" data-mem-view="timeline">时间线</button>
    <button type="button" class="ghost-btn" data-mem-view="calendar">日历</button>
    <button type="button" class="ghost-btn" data-mem-view="star">星图</button>
  </div>
  <div class="btn-row">
    <select id="mem-filter" aria-label="筛选" style="flex:1;min-width:0"><option value="">全部类别</option><option value="must">⭐必须记</option><option value="optional">🍃看情况</option><option value="pinned">📌钉选核心</option><option value="open">⏳未解决</option><option value="archived">🗄️已归档</option><optgroup label="具体类别"><option value="identity">身份</option><option value="preference">偏好禁忌</option><option value="event">重要事件</option><option value="promise">承诺约定</option><option value="relationship">关系变化</option><option value="explicit">用户交代</option><option value="daily">日常琐事</option><option value="emotion">情绪</option><option value="meme">梗</option></optgroup></select>
    <select id="mem-sort" aria-label="排序" style="flex:1;min-width:0"><option value="time">最近记录</option><option value="importance">重要度</option><option value="strength">当前强度</option><option value="recall">想起次数</option><option value="emotion">情感强度</option></select>
  </div>
  <details class="pf-ledger"><summary>近七天</summary><div id="mem-ledger" class="muted"></div></details>
  <div id="mem-extra"></div>
  <div id="mem-list"></div><div id="mem-pages" class="btn-row center"></div>
</div>
<script>
(function(){
  var CATS={identity:'身份',preference:'偏好禁忌',event:'重要事件',promise:'承诺约定',
    relationship:'关系变化',explicit:'用户交代',daily:'日常琐事',emotion:'情绪',meme:'梗'};
  var MUST=['identity','preference','event','promise','relationship','explicit'];
  var KINDS={episode:'经历',fact:'事实',feel:'感受',plan:'计划'};
  var HALF={identity:3650,explicit:1080,preference:720,relationship:540,promise:365,
    event:365,meme:90,daily:45,emotion:21};
  var SRC={manual:'手动记下',explicit:'你说「记住」',import:'导入','import-legacy':'旧版导入',
    legacy:'旧版迁移',chat:'聊天','extract-chat':'主聊天提炼','extract-sms':'短信提炼',
    extract:'对话提炼',flat:'核心档案',interaction:'互动记录',forum:'论坛',moments:'朋友圈',game:'游戏'};
  var view='list',filterDate='',starById={},monthOffset=0,page=0,editingId='';
  function num(v,d,lo,hi){var n=typeof v==='number'?v:parseFloat(v);if(!isFinite(n))n=d;
    return Math.max(lo,Math.min(hi,n));}
  function kindOf(m){if(m&&KINDS[m.kind])return m.kind;
    var l=m&&(m.layer||'');if(l==='event')return 'episode';if(l==='feeling')return 'feel';
    if(KINDS[l])return l;var c=m&&m.category;
    if(c==='promise')return 'plan';if(c==='emotion')return 'feel';
    if(c==='identity'||c==='preference'||c==='explicit')return 'fact';return 'episode';}
  function norm(m){
    m=m&&typeof m==='object'?m:{};
    var now=Date.now(),text=String(m.text||'').slice(0,20000);
    var cat=CATS[m.category]?m.category:'';var imp=num(m.importance,5,1,10);
    var tier=(m.tier==='must'||m.tier==='optional')?m.tier:
      (MUST.indexOf(cat)>=0?'must':(cat?'optional':(imp>=7?'must':'optional')));
    if(!cat)cat=tier==='must'?'event':'daily';if(MUST.indexOf(cat)>=0)tier='must';
    var kind=kindOf(m),pin=!!(m.pin||m.pinned);
    var time=num(m.time||m.ts,now,946684800000,now+86400000);
    var status=m.status==='open'||m.status==='done'?m.status:
      (m.unresolved?'open':(m.resolved?'done':''));
    var conflictWith=Array.isArray(m.conflictWith)?m.conflictWith.slice(0,8):
      (m.conflict?['legacy-conflict']:[]);
    var tags=Array.isArray(m.tags)?m.tags.map(function(x){return String(x).slice(0,24);})
      .filter(Boolean).slice(0,8):[];
    var out=Object.assign({},m,{id:String(m.id||('mem'+time+'-'+Math.abs(text.split('')
      .reduce(function(a,c){return (a*31+c.charCodeAt(0))|0;},7)))),
      text:text,pin:pin,pinned:pin,ts:time,time:time,layer:kind==='episode'?'event':
      (kind==='feel'?'feeling':kind),kind:kind,category:cat,tier:tier,importance:imp,
      why:String(m.why||'').slice(0,300),tags:tags,
      unresolved:status==='open',resolved:status==='done',status:status,
      archived:!!m.archived,conflict:conflictWith.length>0,conflictWith:conflictWith,
      triggerAt:m.triggerAt?num(m.triggerAt,0,0,now+86400000*3650):0,
      recallCount:num(m.recallCount,0,0,1e9),lastRecall:num(m.lastRecall,0,0,now+86400000),
      occurrenceCount:num(m.occurrenceCount,1,1,1e9),
      firstSeen:num(m.firstSeen,time,946684800000,now+86400000),
      lastSeen:num(m.lastSeen,time,946684800000,now+86400000),
      source:String(m.source||'manual').slice(0,40),
      confidence:num(m.confidence,0.7,0,1),
      emotion:String(m.emotion||'').slice(0,40),
      emotionValence:num(m.emotionValence,0,-1,1),
      emotionIntensity:num(m.emotionIntensity,0,0,1),
      links:Array.isArray(m.links)?m.links.map(String).slice(0,8):[],
      evidence:Array.isArray(m.evidence)?m.evidence.slice(0,4):[],
      revisions:Array.isArray(m.revisions)?m.revisions.slice(-20):[],
      mergedCount:num(m.mergedCount,0,0,1e9),
      consolidateCount:num(m.consolidateCount,0,0,1e9),digested:!!m.digested});
    if(Array.isArray(out.sources)){var map=new Map();out.sources.filter(x=>x&&typeof x==='object').forEach(x=>{var k=String(x.source||'manual').slice(0,40),old=map.get(k),v={source:k,count:num(x.count,1,1,1e9),firstAt:num(x.firstAt,time,946684800000,now+86400000),lastAt:num(x.lastAt,time,946684800000,now+86400000)};if(old){old.count=Math.min(1e9,old.count+v.count);old.firstAt=Math.min(old.firstAt,v.firstAt);old.lastAt=Math.max(old.lastAt,v.lastAt)}else map.set(k,v)});out.sources=Array.from(map.values()).slice(0,30);}if(!Array.isArray(out.sources)||!out.sources.length)
      out.sources=[{source:out.source,count:1,firstAt:time,lastAt:time}];
    return out;}
  window.pfNorm=norm;window.pfRemember=addMemory;window.pfRefreshMem=render;
  function all(){try{var a=JSON.parse(topicDB.getItem('gen_memory')||'[]');
    return Array.isArray(a)?a.map(norm).filter(function(m){return m.text.trim();}):[];}
    catch(e){return[];}}
  function value(m,now){return (m.pinned?1000:0)+(m.tier==='must'?300:0)+
    (m.status==='open'?200:0)+(m.kind==='plan'&&m.status!=='done'?150:0)+
    m.importance*20+strength(m,now)*50+(m.archived?-80:0);}
  function save(a){
    a=a.map(norm);var lim=window.genSetting?+window.genSetting('memory-limit')||8000:8000;
    if(a.length>lim&&a.length>all().length){genToast('记忆已达上限，请先导出或调高上限');throw Error('记忆已达上限')}
    topicDB.setItem('gen_memory',JSON.stringify(a));}
  function strength(m,now){if(m.pinned)return 1;now=now||Date.now();
    var days=Math.max(0,(now-(m.lastSeen||m.time))/86400000);
    var s=Math.pow(0.5,days/(HALF[m.category]||365));
    s*=0.55+0.45*(m.importance/10);
    s+=Math.min(0.25,(m.recallCount||0)*0.02);
    if(m.archived)s*=0.35;return Math.max(0.02,Math.min(1,s));}
  function decayTxt(m,now){var s=strength(m,now);
    return m.pinned?'钉选核心·永不衰减':s>0.8?'记得很牢':s>0.55?'还清楚':
      s>0.32?'有点淡了':'快淡忘了';}
  function tokens(s){var out={},str=String(s||'').toLowerCase();
    str.split(/[^\\u4e00-\\u9fa5a-z0-9]+/).forEach(function(w){
      if(w.length>=2)out[w]=1;
      for(var i=0;i+1<w.length;i++)if(/[\\u4e00-\\u9fa5]/.test(w[i]))out[w.slice(i,i+2)]=1;});
    return Object.keys(out);}
  function sim(a,b){var A=tokens(a),B=tokens(b);if(!A.length||!B.length)return 0;
    var hit=A.filter(function(w){return B.indexOf(w)>=0;}).length;
    return hit/Math.max(A.length,B.length);}
  function linksOf(m,a){var stored=(m.links||[]).map(function(id){
      return a.find(function(x){return x.id===id;});}).filter(Boolean);
    var auto=a.filter(function(x){return x.id!==m.id&&
      ((x.tags||[]).some(function(t){return (m.tags||[]).indexOf(t)>=0;})||
       sim(m.text,x.text)>=0.28);});
    var seen={},out=[];stored.concat(auto).forEach(function(x){
      if(!seen[x.id]&&out.length<4){seen[x.id]=1;out.push(x);}});return out;}
  function backlinks(m,a){return a.filter(function(x){return x.id!==m.id&&
    (x.links||[]).indexOf(m.id)>=0;}).slice(0,4);}
  function scoreParts(m,q,now){var qt=tokens(q),mt=tokens(m.text+' '+(m.tags||[]).join(' '));
    var hit=qt.filter(function(w){return mt.indexOf(w)>=0;}).length;
    var rel=qt.length?hit/qt.length*50:0;
    var mood=0;if(/难过|伤心|焦虑|累|开心|高兴|喜欢/.test(q))
      mood=Math.abs(m.emotionValence)*10;
    var due=m.triggerAt&&m.triggerAt<=now?15:0;
    var parts={相关:Math.round(rel),重要:Math.round(m.importance*2),
      强度:Math.round(strength(m,now)*20),钉选:m.pinned?15:0,
      未解决:m.status==='open'?8:0,到期浮现:due,心境共鸣:Math.round(mood),
      归档:m.archived?-20:0};
    parts.总分=Object.keys(parts).reduce(function(s,k){return s+parts[k];},0);
    return parts;}
  // 与试召回使用同一评分，聊天不再另用简化关键词规则；只有开启 memory-to-ai 时才调用。
  window.pfRecall=function(query,limit){var a=all(),now=Date.now(),q=String(query||''),max=Math.max(1,Math.min(16,Number(limit)||8));
    var hits=a.filter(m=>!m.archived).map(m=>({m,p:scoreParts(m,q,now)})).filter(x=>x.p.相关>0||x.m.pinned||x.p.到期浮现>0||x.m.status==='open')
      .sort((x,y)=>y.p.总分-x.p.总分).slice(0,max);
    var ids=new Set(hits.map(x=>x.m.id));if(ids.size){save(a.map(m=>ids.has(m.id)?Object.assign({},m,{recallCount:m.recallCount+1,lastRecall:now}):m))}
    return hits.map(x=>x.m.text.slice(0,600));
  };
  function dateKey(ts){if(!ts)return '';var d=new Date(ts);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+
      String(d.getDate()).padStart(2,'0');}
  function fmt(ts){return ts?dateKey(ts)+' '+new Date(ts).toTimeString().slice(0,5):'未知';}
  function esc(s){return genEsc(s);}
  function filtered(a){var q=document.getElementById('mem-search').value.trim().toLowerCase();
    var f=document.getElementById('mem-filter').value;
    var sort=document.getElementById('mem-sort').value,now=Date.now();
    var out=a.filter(function(m){
      if(filterDate&&dateKey(m.time)!==filterDate)return false;
      if(f==='pinned'&&!m.pinned)return false;
      else if(f==='archived'&&!m.archived)return false;
      else if(f==='open'&&m.status!=='open')return false;
      else if(f&&['pinned','archived','open'].indexOf(f)<0&&m.tier!==f&&m.category!==f)return false;
      if(f!=='archived'&&m.archived&&!q)return false;
      if(q&&(m.text+' '+(m.tags||[]).join(' ')+' '+m.emotion+' '+
        (CATS[m.category]||'')+' '+(SRC[m.source]||m.source)).toLowerCase().indexOf(q)<0)
        return false;return true;});
    var by={time:function(x,y){return (y.lastSeen||y.time)-(x.lastSeen||x.time);},
      importance:function(x,y){return y.importance-x.importance||y.time-x.time;},
      strength:function(x,y){return strength(y,now)-strength(x,now);},
      recall:function(x,y){return y.recallCount-x.recallCount;},
      emotion:function(x,y){return y.emotionIntensity-x.emotionIntensity;}};
    return out.sort(by[sort]||by.time);}
  function card(m,a,now){var st=Math.round(strength(m,now)*100);
    var links=[],backs=[];
    var src=(m.sources||[]).map(function(s){return (SRC[s.source]||s.source)+
      (s.count>1?'×'+s.count:'');}).join('、')||SRC[m.source]||m.source;
    return '<div class="memo-card"><div class="memo-card-head"><span>'+
      (m.pinned?'📌 ':'')+esc(m.text)+'</span><span>'+
      '<button type="button" class="ghost-btn" data-mem-edit="'+esc(m.id)+'">编辑</button>'+
      '<button type="button" class="ghost-btn" data-mem-recall="'+esc(m.id)+'">复习</button>'+
      '<button type="button" class="ghost-btn" data-mem-pin="'+esc(m.id)+'">'+
        (m.pinned?'取消钉选':'钉选')+'</button>'+
      '<button type="button" class="ghost-btn" data-mem-open="'+esc(m.id)+'">'+
        (m.status==='open'?'标已解决':'标未解决')+'</button>'+
      '<button type="button" class="ghost-btn" data-mem-arch="'+esc(m.id)+'">'+
        (m.archived?'取消归档':'归档')+'</button>'+
      '<button type="button" class="ghost-btn danger" data-mem-del="'+esc(m.id)+'">删除</button>'+
      '</span></div>'+
      (m.conflict?'<div class="muted">⚠️ 与另一条记忆有出入,已标记不覆盖,请人工核对两条原文</div>':'')+
      (m.why?'<div class="muted">为什么记:'+esc(m.why)+'</div>':'')+
      '<details data-mem-detail="'+esc(m.id)+'"><summary>'+esc(CATS[m.category])+' · '+dateKey(m.time)+' · 强度 '+st+'%</summary><div class="muted"></div>'+
      '<div class="muted">'+(m.tier==='must'?'⭐必须记':'🍃看情况')+' · '+
        esc(CATS[m.category]||m.category)+' · '+esc(KINDS[m.kind]||'经历')+
        (m.status==='open'?' · ⏳未解决':m.status==='done'?' · ✅已解决':'')+
        (m.archived?' · 🗄️已归档':'')+
        (m.triggerAt?' · ⏰'+dateKey(m.triggerAt)+'浮现':'')+
        ' · 重要度 '+m.importance+'/10 · 置信度 '+Math.round(m.confidence*100)+'%<br>'+
        '来源:'+esc(src)+' · 记录于 '+fmt(m.time)+
        ' · 情感:'+esc(m.emotion||'无')+'('+m.emotionValence.toFixed(2)+
        ',强度 '+Math.round(m.emotionIntensity*100)+'%)'+
        (m.tags.length?' · 标签 '+m.tags.map(function(t){return '#'+esc(t);}).join(' '):'')+
        '<br>想起过 '+m.recallCount+' 次 · 最近想起 '+fmt(m.lastRecall)+
        ' · 出现 '+m.occurrenceCount+' 次'+
        (m.mergedCount?' · 巩固并入 '+m.mergedCount+' 条':'')+
        (m.revisions.length?' · 纠正/合并留痕 '+m.revisions.length+' 次':'')+'</div>'+
      (links.length?'<div class="muted">🔗 双链联想:'+links.map(function(x){
        return esc(x.text);}).join(' / ')+'</div>':'')+
      (backs.length?'<div class="muted">↩️ 反向链接:'+backs.map(function(x){
        return esc(x.text);}).join(' / ')+'</div>':'')+
      (m.evidence.length?'<details><summary>来源证据 · '+m.evidence.length+' 条</summary>'+m.evidence.filter(e=>e&&typeof e==='object').map(e=>'<p class="muted">'+esc(e.text||'')+'</p>').join('')+'</details>':'')+
      (m.revisions.length?'<details><summary>修订原文 · '+m.revisions.length+' 次</summary>'+m.revisions.map(r=>'<p class="muted">'+esc(r.text||'')+' · '+fmt(r.at)+'</p>').join('')+'</details>':'')+
      '<div class="muted">当前强度 '+st+'% · '+decayTxt(m,now)+'</div>'+
      '<div style="height:5px;border-radius:3px;background:rgba(128,128,128,.25);overflow:hidden">'+
      '<div style="width:'+st+'%;height:100%;background:var(--accent,#7a9e7e)"></div></div></details></div>';}
  function renderExtra(a,list,now){
    var extra=document.getElementById('mem-extra');
    if(view==='calendar'){
      var counts={};a.forEach(function(m){var k=dateKey(m.time);counts[k]=(counts[k]||0)+1;});
      var d=new Date();d.setDate(1);d.setMonth(d.getMonth()+monthOffset);var y=d.getFullYear(),mo=d.getMonth();
      var first=new Date(y,mo,1).getDay(),days=new Date(y,mo+1,0).getDate(),cells='';
      for(var i=0;i<first;i++)cells+='<span></span>';
      for(var day=1;day<=days;day++){var k=y+'-'+String(mo+1).padStart(2,'0')+'-'+
        String(day).padStart(2,'0');
        cells+='<button type="button" class="ghost-btn" data-mem-date="'+k+'" '+
          'style="padding:6px 2px;'+(filterDate===k?'outline:2px solid var(--accent);':'')+'">'+
          day+(counts[k]?'<br><small>'+counts[k]+'条</small>':'')+'</button>';}
      extra.innerHTML='<div class="btn-row center"><button class="ghost-btn" data-month="-1">‹</button>'+y+' 年 '+(mo+1)+' 月<button class="ghost-btn" data-month="1">›</button></div>'+
        '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">'+cells+'</div>'+
        (filterDate?'<button type="button" class="ghost-btn" data-mem-date="">清除日期筛选</button>':'');
    }else if(view==='star'){
      starById={};var cats=Object.keys(CATS),pts=list.slice(0,120).map(function(m,i){
        var ci=Math.max(0,cats.indexOf(m.category)),ang=ci/cats.length*Math.PI*2;
        var seed=0;String(m.id).split('').forEach(function(c){seed=(seed*31+c.charCodeAt(0))%997;});
        var rad=42+(seed%72);starById[m.id]=m;
        return{m:m,x:Math.max(16,Math.min(344,180+Math.cos(ang)*rad+((seed%29)-14))),
          y:Math.max(16,Math.min(284,150+Math.sin(ang)*rad*0.72+((seed%23)-11)))};});
      var lines='',stars='';
      pts.forEach(function(p,i){pts.slice(i+1).forEach(function(q){
        if(p.m.category===q.m.category||(p.m.tags||[]).some(function(t){
          return (q.m.tags||[]).indexOf(t)>=0;}))
          lines+='<line x1="'+p.x+'" y1="'+p.y+'" x2="'+q.x+'" y2="'+q.y+
            '" stroke="var(--accent,#7a9e7e)" stroke-opacity=".16"/>';});});
      stars=pts.map(function(p){var r=3+p.m.importance*0.7;
        var col=p.m.emotionValence>0.05?'#e8a33d':p.m.emotionValence<-0.05?'#6a8caf':'#9b8ec4';
        return '<g data-mem-star="'+esc(p.m.id)+'" style="cursor:pointer" role="button" aria-label="打开记忆原文">'+
          '<circle cx="'+p.x+'" cy="'+p.y+'" r="'+Math.max(16,r+10)+'" fill="transparent"/>'+
          '<circle cx="'+p.x+'" cy="'+p.y+'" r="'+r+'" fill="'+col+'" fill-opacity="'+
          (0.25+strength(p.m,now)*0.75)+'"><title>'+esc(p.m.text)+'</title></circle></g>';}).join('');
      extra.innerHTML='<div class="memo-card"><svg viewBox="0 0 360 300" style="width:100%;height:auto" role="img" aria-label="记忆星图">'+
        lines+stars+'</svg><div class="muted">✨ 星越大越重要,越亮记得越牢;同类别/同标签连线。点星看原文,最多120颗。</div>'+
        '<div id="mem-star-detail" class="muted"></div></div>';
    }else extra.innerHTML='';
    document.querySelectorAll('[data-mem-view]').forEach(function(b){
      b.setAttribute('aria-pressed',b.getAttribute('data-mem-view')===view);});}
  function render(){var a=all(),now=Date.now(),list=filtered(a);
    var due=a.filter(function(m){return m.triggerAt&&m.triggerAt<=now&&!m.archived;});
    var open=a.filter(function(m){return m.status==='open'&&!m.archived;});
    var old=a.filter(function(m){return !m.archived&&now-m.time>30*86400000;});
    var serendipity=old.length?old[Math.floor(now/86400000)%old.length]:null;
    document.getElementById('mem-today').innerHTML='<small>MEMORY　/　'+dateKey(now)+'</small><b>今日浮现</b><div class="muted">'+
      '共 '+a.length+' 条 · 钉选 '+a.filter(function(m){return m.pinned;}).length+
      ' · 未解决 '+open.length+' · 到期 '+due.length+
      (due.length?'<br>⏰ '+due.slice(0,3).map(function(m){return esc(m.text);}).join(' / '):'')+
      (serendipity?'<br>✨ 随机浮现旧事:'+esc(serendipity.text):'')+'</div>';
    var ledger=[];for(var i=6;i>=0;i--){var k=dateKey(now-i*86400000);
      var c=a.filter(function(m){return dateKey(m.time)===k;});
      ledger.push(k.slice(5)+' 记'+c.length+
        (c.some(function(m){return m.tier==='must';})?'(⭐)':''));}
    document.getElementById('mem-ledger').textContent='📅 每日小账:'+ledger.join(' · ');
    renderExtra(a,list,now);
    var pages=Math.ceil(list.length/12);page=Math.max(0,Math.min(page,pages-1));
    document.getElementById('mem-pages').innerHTML=pages>1?'<button class="ghost-btn" data-pg="-1" '+(!page?'disabled':'')+'>上一页</button>'+(page+1)+' / '+pages+'<button class="ghost-btn" data-pg="1" '+(page+1>=pages?'disabled':'')+'>下一页</button>':'';
    var shown=list.slice(page*12,page*12+12),html='',lastDay='';
    shown.forEach(function(m){
      if(view==='timeline'){var k=dateKey(m.time);
        if(k!==lastDay){lastDay=k;html+='<div class="sub-title">🕰️ '+esc(k||'日期未知')+'</div>';}}
      html+=card(m,a,now);});
    document.getElementById('mem-list').innerHTML=html||
      '<div class="empty-state"><div class="empty-icon">🧠</div><p>'+
      (a.length?'没有匹配的记忆,换个关键词或清掉筛选。':'记忆宫殿还空着,记一条吧。')+'</p></div>';}
  document.getElementById('mem-pages').onclick=function(e){var b=e.target.closest('[data-pg]');if(!b)return;page+=Number(b.dataset.pg);render();document.getElementById('mem-views').scrollIntoView({block:'center'})};
  var pickList=[];
  document.getElementById('mem-chat-pick').addEventListener('toggle',function(){
    if(!this.open)return;
    var rows;try{rows=JSON.parse(topicDB.getItem('gen_chat')||'[]')}catch(e){rows=[]}
    pickList=Array.isArray(rows)?rows.filter(m=>m&&m.role==='me'&&!m.img&&typeof m.text==='string'&&m.text.trim()).slice(-30).reverse():[];
    document.getElementById('mem-chat-choices').innerHTML=pickList.length?pickList.map((m,i)=>'<label class="check-row"><input type="checkbox" value="'+i+'"><span>'+esc(m.text.slice(0,500))+'<br><small>'+fmt(m.time)+'</small></span></label>').join(''):'<p class="muted">当前话题暂无可收藏文字。</p>';
  });
  document.getElementById('mem-chat-save').onclick=function(){
    var choices=Array.from(document.querySelectorAll('#mem-chat-choices input:checked')).map(x=>pickList[+x.value]).filter(Boolean);
    if(!choices.length)return genToast('先勾选要收藏的消息');
    var a=all(),count=0,now=Date.now();
    choices.forEach(m=>{if(a.some(x=>x.text===m.text||(x.evidence||[]).some(e=>e&&e.messageId&&e.messageId===m.id)))return;
      a.unshift(norm({id:'mem'+now+'-'+Math.random().toString(36).slice(2,10),text:m.text,time:m.time||now,source:'chat',kind:'episode',category:'event',importance:5,why:'用户从聊天手动收藏',evidence:[{messageId:m.id||'',text:m.text.slice(0,500),at:m.time||now}]}));count++});
    if(!count)return genToast('所选消息已经收藏');
    try{save(a)}catch(e){return genToast('收藏失败，原聊天未改动：'+e.message)}
    document.getElementById('mem-chat-pick').open=false;page=0;render();genToast('已收藏 '+count+' 条聊天消息');
  };
  function addMemory(text,opts){opts=opts||{};var a=all();
    var conflict=a.filter(function(m){
      return m.text.replace(/不|没|没有/g,'')===text.replace(/不|没|没有/g,'')&&m.text!==text;});
    var dup=a.find(function(m){return m.text===text;});
    if(dup){dup.occurrenceCount++;dup.lastSeen=Date.now();
      dup.sources=[{source:opts.source||'manual',count:1,firstAt:Date.now(),lastAt:Date.now()}]
        .concat(dup.sources||[]);save(a);return{dup:true,conflict:false};}
    var m=norm(Object.assign({id:'mem'+Date.now()+'-'+Math.random().toString(36).slice(2,10),text:text,time:Date.now(),
      source:'manual',confidence:0.95},opts,{conflictWith:conflict.map(function(x){return x.id;})}));
    m.links=linksOf(m,a).map(function(x){return x.id;});
    conflict.forEach(x=>{x.conflictWith=Array.from(new Set((x.conflictWith||[]).concat(m.id))).slice(0,8);x.conflict=true});
    a.unshift(m);save(a);return{dup:false,conflict:conflict.length>0};}
  document.getElementById('mem-add').addEventListener('click',function(){
    var inp=document.getElementById('mem-input'),t=inp.value.trim();
    if(!t){genToast('先写点什么');return;}
    var trig=document.getElementById('mem-trigger').value;
    var r;try{r=addMemory(t,{kind:document.getElementById('mem-kind').value,
      category:document.getElementById('mem-cat').value,
      importance:+document.getElementById('mem-imp').value||5,
      why:document.getElementById('mem-why').value.trim(),
      tags:document.getElementById('mem-tags').value.split(/[,，]/)
        .map(function(x){return x.trim();}).filter(Boolean),
      triggerAt:trig?new Date(trig+'T09:00:00').getTime():0,
      status:document.getElementById('mem-kind').value==='plan'?'open':''});}catch(e){genToast('保存失败，输入已保留：'+e.message);return}
    page=0;filterDate='';document.getElementById('mem-search').value='';document.getElementById('mem-filter').value='';document.getElementById('mem-trigger').value='';inp.value='';document.getElementById('mem-why').value='';
    document.getElementById('mem-tags').value='';render();
    genToast(r.dup?'已经记过啦,出现次数+1':r.conflict?'记住了,并标记可能矛盾':'记住了');});
  document.getElementById('mem-dream').addEventListener('click',function(){
    var a=all(),now=Date.now();
    var byCat={};a.forEach(function(m){byCat[m.category]=(byCat[m.category]||0)+1;});
    var top=Object.keys(byCat).sort(function(x,y){return byCat[y]-byCat[x];})
      .slice(0,3).map(function(k){return CATS[k]+byCat[k]+'条';}).join('、');
    var fading=a.filter(function(m){return !m.pinned&&!m.archived&&strength(m,now)<0.32;});
    a.forEach(function(m){m.digested=true;});save(a);
    document.getElementById('mem-out').textContent='🌙 做梦小结:共 '+a.length+' 条,'+
      '钉选 '+a.filter(function(m){return m.pinned;}).length+',未解决 '+
      a.filter(function(m){return m.status==='open';}).length+',已归档 '+
      a.filter(function(m){return m.archived;}).length+',快淡忘 '+fading.length+
      ' 条。最近在意:'+(top||'暂无')+'。本地整理,没花 API。';render();});
  document.getElementById('mem-try').addEventListener('click',function(){
    var q=document.getElementById('mem-search').value.trim()||'记忆',now=Date.now();
    var scored=all().filter(m=>!m.archived).map(function(m){return{m:m,p:scoreParts(m,q,now)};}).filter(x=>x.p.相关>0||x.m.pinned||x.p.到期浮现>0||x.m.status==='open')
      .sort(function(x,y){return y.p.总分-x.p.总分;}).slice(0,4);
    document.getElementById('mem-out').textContent='🔎 试召回「'+q+'」:'+
      (scored.length?scored.map(function(x){return x.m.text+'('+x.p.总分+'分='+
        Object.keys(x.p).filter(function(k){return k!=='总分'&&x.p[k];})
        .map(function(k){return k+x.p[k];}).join('+')+')';}).join(' / '):'暂无记忆');});
  document.getElementById('mem-consolidate').addEventListener('click',function(){
    var a=all(),merged=0,keep=[];if(!confirm('合并完全重复的记忆？原文会保留在修订记录中，建议先导出。'))return;
    a.sort(function(x,y){return value(y,Date.now())-value(x,Date.now());});
    a.forEach(function(m){var hit=keep.find(function(k){return k.category===m.category&&k.archived===m.archived&&!k.conflict&&!m.conflict&&k.status===m.status&&k.kind===m.kind&&k.text.trim()===m.text.trim();});
      if(hit){hit.occurrenceCount+=m.occurrenceCount;hit.mergedCount+=1+m.mergedCount;
        hit.consolidateCount++;hit.links=Array.from(new Set((hit.links||[]).concat(m.links||[]))).filter(x=>x!==hit.id&&x!==m.id).slice(0,8);hit.evidence=(hit.evidence||[]).concat(m.evidence||[]).slice(0,4);hit.firstSeen=Math.min(hit.firstSeen,m.firstSeen);hit.lastSeen=Math.max(hit.lastSeen,m.lastSeen);hit.recallCount+=m.recallCount;hit.lastRecall=Math.max(hit.lastRecall,m.lastRecall);hit.pinned=hit.pinned||m.pinned;hit.pin=hit.pinned;
        hit.importance=Math.max(hit.importance,m.importance);
        hit.tags=Array.from(new Set((hit.tags||[]).concat(m.tags||[]))).slice(0,8);
        hit.revisions=(hit.revisions||[]).concat([{text:m.text,at:Date.now(),reason:'consolidate'}]).slice(-20);
        hit.sources=(hit.sources||[]).concat(m.sources||[]);merged++;}
      else keep.push(m);});
    save(keep);render();
    genToast(merged?'整理巩固完成:合并 '+merged+' 条重复,原文留痕':'没有重复可合并');});
  function memChecksum(data){var str=JSON.stringify({type:data.type,topics:data.topics||null,
      conv:data.conv||'',memories:data.memories||null,settings:data.settings||null});
    var h1=0x811c9dc5,h2=0x01000193;
    for(var i=0;i<str.length;i++){h1=Math.imul(h1^str.charCodeAt(i),0x01000193)>>>0;
      h2=(Math.imul(h2,31)+str.charCodeAt(i))>>>0;}
    return h1.toString(16)+'-'+h2.toString(16)+'-'+str.length;}
  function download(name,text,type){var token=window.__pentBridgeToken||'';try{token=parent.__pentBridgeToken||token}catch(e){};if(window.PentNative?.saveTextFile){if(!PentNative.saveTextFile(token,name,type||'application/json',text))throw Error('系统保存失败');return}var blob=new Blob([text],{type:type||'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);},2000);}
  document.getElementById('mem-export').addEventListener('click',function(){
    var data=pfMemoryPack(true);
    download('掌间造物-记忆宫殿.json',JSON.stringify(data,null,2));
    genToast('记忆宫殿已导出,可在小手机（p-ent-phone）记忆宫殿导入');});
  document.getElementById('mem-export-all').addEventListener('click',function(){genDownload('掌间造物-全部话题记忆.json',pfMemoryPack(false));genToast('全部话题记忆已导出')});
  document.getElementById('mem-obsidian').addEventListener('click',function(){
    var md='# 记忆宫殿\\n\\n'+all().map(function(m){
      return '## '+(m.pinned?'📌 ':'')+m.text+'\\n\\n- 类别:'+(CATS[m.category]||m.category)+
        ' / '+(KINDS[m.kind]||'')+'\\n- 重要度:'+m.importance+'/10\\n- 记录于:'+fmt(m.time)+
        (m.why?'\\n- 为什么记:'+m.why:'')+
        (m.tags.length?'\\n- 标签:'+m.tags.map(function(t){return '#'+t;}).join(' '):'')+
        '\\n';}).join('\\n');
    download('记忆宫殿.md',md,'text/markdown');genToast('Obsidian Markdown 已导出');});
  document.getElementById('mem-import').addEventListener('change',function(ev){
    var f=ev.target.files&&ev.target.files[0];if(!f)return;
    if(f.size>32*1024*1024){genToast('文件太大(最多32MB),已拒绝');ev.target.value='';return;}
    f.text().then(function(text){
      var raw=JSON.parse(text);if(!Array.isArray(raw)&&!['pent-memory','pent-memory-all'].includes(raw.type))throw Error('请导入记忆包。全量备份请在设置中导入');
      var res=genStageImport(raw);if(!Object.keys(res.staged).length){genToast(res.notes[0]);return}
      if(!confirm(res.notes.join(' ' )+' 确认合并？'))return;
      pfCommit(res.staged);if(res.first&&res.first!==pfCurrent){location.reload();return}render();pfTopics();genToast(res.notes[0]);
    }).catch(function(e){genToast('导入失败,现有记忆未改动:'+e.message);})
      .finally(function(){ev.target.value='';});});
  ['mem-search','mem-filter','mem-sort'].forEach(function(id){
    document.getElementById(id).addEventListener('input',render);
    document.getElementById(id).addEventListener('change',render);});
  document.getElementById('mem-views').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-mem-view]');if(!b)return;
    view=b.getAttribute('data-mem-view');filterDate='';page=0;render();});
  document.getElementById('mem-extra').addEventListener('click',function(ev){
    var nav=ev.target.closest('[data-month]');if(nav){monthOffset+=Number(nav.dataset.month);filterDate='';render();return}
    var d=ev.target.closest('[data-mem-date]');
    if(d){filterDate=d.getAttribute('data-mem-date');render();return;}
    var s=ev.target.closest('[data-mem-star]');
    if(s){var m=starById[s.getAttribute('data-mem-star')];
      var box=document.getElementById('mem-star-detail');
      if(m&&box)box.textContent='✨ '+m.text+' · 重要度 '+m.importance+
        '/10 · 强度 '+Math.round(strength(m,Date.now())*100)+'% · 想起过 '+
        m.recallCount+' 次'+(m.why?' · 为什么记:'+m.why:'');}});
  function editForm(item,a){
    var $=id=>document.getElementById(id);editingId=item.id;
    $('mem-edit-text').value=item.text;$('mem-edit-imp').value=item.importance;$('mem-edit-date').value=dateKey(item.triggerAt);
    $('mem-edit-kind').value=item.kind;$('mem-edit-cat').innerHTML=Object.keys(CATS).map(k=>'<option value="'+k+'">'+CATS[k]+'</option>').join('');$('mem-edit-cat').value=item.category;
    $('mem-edit-why').value=item.why;$('mem-edit-tags').value=item.tags.join(', ');$('mem-edit-emotion').value=item.emotion;
    $('mem-edit-valence').value=item.emotionValence;$('mem-edit-intensity').value=item.emotionIntensity;
    $('mem-edit-links').replaceChildren();a.filter(x=>x.id!==item.id).forEach(x=>{var o=new Option(x.text.slice(0,80),x.id);o.selected=item.links.includes(x.id);$('mem-edit-links').append(o)});
    $('mem-edit-panel').hidden=false;$('mem-edit-panel').scrollIntoView({block:'start'});
  }
  document.getElementById('mem-edit-cancel').onclick=function(){editingId='';document.getElementById('mem-edit-panel').hidden=true};
  document.getElementById('mem-edit-save').onclick=function(){
    var $=id=>document.getElementById(id),a=all(),item=a.find(m=>m.id===editingId),text=$('mem-edit-text').value.trim();
    if(!item||!text)return genToast('请填写有效记忆');
    if(item.text!==text)item.revisions=(item.revisions||[]).concat({text:item.text,at:Date.now(),reason:'edit'}).slice(-20);
    item.text=text;item.importance=num($('mem-edit-imp').value,5,1,10);item.kind=$('mem-edit-kind').value;item.category=$('mem-edit-cat').value;item.tier=MUST.includes(item.category)?'must':'optional';
    item.why=$('mem-edit-why').value;item.tags=$('mem-edit-tags').value.split(/[,，]/).map(x=>x.trim()).filter(Boolean);item.triggerAt=$('mem-edit-date').value?new Date($('mem-edit-date').value+'T09:00:00').getTime():0;
    item.emotion=$('mem-edit-emotion').value;item.emotionValence=num($('mem-edit-valence').value,0,-1,1);item.emotionIntensity=num($('mem-edit-intensity').value,0,0,1);
    item.links=Array.from($('mem-edit-links').selectedOptions,o=>o.value).slice(0,8);item.updatedAt=Date.now();
    try{save(a)}catch(e){return genToast('编辑未保存，输入已保留：'+e.message)}$('mem-edit-cancel').click();render();genToast('记忆已更新');
  };
  document.getElementById('mem-list').addEventListener('click' ,function(ev){
    var pin=ev.target.closest('[data-mem-pin]'),del=ev.target.closest('[data-mem-del]'),
      open=ev.target.closest('[data-mem-open]'),arch=ev.target.closest('[data-mem-arch]');
    var a=all();
    function flip(el,attr,fn){var id=el.getAttribute(attr);
      save(a.map(function(m){return m.id===id?fn(norm(m)):m;}));render();}
    var edit=ev.target.closest('[data-mem-edit]');
    if(edit){var item=a.find(m=>m.id===edit.dataset.memEdit);if(item)editForm(item,a);return}
    var review=ev.target.closest('[data-mem-recall]');if(review){try{flip(review,'data-mem-recall',m=>{m.recallCount++;m.lastRecall=Date.now();return m});genToast('已复习，记忆强度更新')}catch(e){genToast('复习记录保存失败')}return}
    if(pin)flip(pin,'data-mem-pin',function(m){m.pinned=!m.pinned;m.pin=m.pinned;return m;});
    else if(open)flip(open,'data-mem-open',function(m){m.status=m.status==='open'?'done':'open';
      m.unresolved=m.status==='open';m.resolved=m.status==='done';return m;});
    else if(arch)flip(arch,'data-mem-arch',function(m){m.archived=!m.archived;return m;});
    else if(del){if(!confirm('删除这条记忆？'))return;var id=del.getAttribute('data-mem-del');
      save(a.filter(function(m){return m.id!==id;}));render();}});
  document.getElementById('mem-list').addEventListener('toggle',function(e){
    if(!e.target.open||!e.target.dataset.memDetail)return;var a=all(),item=a.find(x=>x.id===e.target.dataset.memDetail);if(!item)return;
    var labels=['双链联想','反向链接'];e.target.querySelector('div').textContent=[linksOf(item,a),backlinks(item,a)].map((v,i)=>v.length?labels[i]+' · '+v.map(x=>x.text).join(' / '):'').join(' ');
  },true);
  render();
})();
</script>`;
