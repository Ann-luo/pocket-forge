// Shared by every standalone phone. Only the design is embedded in the HTML.
export const storageScript = String.raw`
var pfDB=(function(){
  var store,prefix=window.__pfSpace||'';
  try{store=window.localStorage;store.getItem('pf_test');window.pfStorageAvailable=true;}
  catch(e){window.pfStorageAvailable=false;var m=new Map();store={get length(){return m.size},key:i=>Array.from(m.keys())[i],getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
    setTimeout(()=>window.genToast?.('浏览器禁用了存储，请勿关闭或清理现有数据'),500);}
  function keys(){return Array.from({length:store.length},(_,i)=>store.key(i)).filter(k=>k&&k.startsWith(prefix)).map(k=>k.slice(prefix.length));}
  return {getItem:k=>store.getItem(prefix+k),setItem:(k,v)=>{store.setItem(prefix+k,v);try{window.PocketSurfaces?.changed(k)}catch(e){}},removeItem:k=>{store.removeItem(prefix+k);try{window.PocketSurfaces?.changed(k)}catch(e){}},keys};
})();
function pfRead(k,fallback){try{return JSON.parse(pfDB.getItem(k)||'null')??fallback}catch(e){return fallback}}
var pfDefault='pocketforge::default';
function pfRooms(){return Object.assign(Object.create(null),{[pfDefault]:{room:{id:'pocketforge',name:'本机'},topic:{id:'default',name:'默认话题'}}},pfRead('gen_topics',{}))}
var pfCurrent=pfDB.getItem('gen_active');
if(!pfRooms()[pfCurrent])pfCurrent=pfDefault;
function pfKey(k,conv){conv=conv||pfCurrent;return conv===pfDefault?k:k+'@'+encodeURIComponent(conv)}
var topicDB={getItem:k=>pfDB.getItem(pfKey(k)),setItem:(k,v)=>pfDB.setItem(pfKey(k),v),removeItem:k=>pfDB.removeItem(pfKey(k))};
function pfName(t){return [t.room.name,t.topic.name].join(' · ')}
function pfSwitch(conv){
  if(!pfRooms()[conv]||conv===pfCurrent)return;
  pfDB.setItem('gen_active',conv);location.reload();
}
function pfImage(s){return typeof s==='string'&&/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(s)?s:''}
function pfMemoryPack(one){
  var rooms=pfRooms(),topics=[];
  for(var conv of Object.keys(rooms)){
    if(one&&conv!==pfCurrent)continue;
    var memories=pfRead(pfKey('gen_memory',conv),[]);
    if(one||memories.length)topics.push({...rooms[conv],conv,memories});
  }
  var data={version:1,schema:3,exportedAt:new Date().toISOString(),settings:null,
    ...(one?{type:'pent-memory',...topics[0]}:{type:'pent-memory-all',topics})};
  data.checksum=pfCheckMem(data);return data;
}
function pfCheckMem(d){return genChecksum(JSON.stringify({type:d.type,topics:d.topics||null,conv:d.conv||'',memories:d.memories||null,settings:d.settings||null}))}
function pfCommit(staged){
  var keys=Object.keys(staged),old=keys.map(k=>pfDB.getItem(k)),done=0;
  try{for(var k of keys){pfDB.setItem(k,staged[k]);done++}}
  catch(e){
    while(done){var i=--done; old[i]===null?pfDB.removeItem(keys[i]):pfDB.setItem(keys[i],old[i])}
    throw Error('本地空间不足，写入失败已整份回滚。请先导出备份。')
  }
}
`;

export const transferScript = String.raw`
function genSafeKey(k){var root=k.split('@')[0];return /^gen_[a-z0-9_-]+$/i.test(root)&&k!=='gen_ai_cfg'&&k!=='gen_lock_pin'&&
    !/(?:^|_)(?:key|secret|token|pin|ai_cfg|password|pent)(?:_|$)/i.test(root)&&!/(?:apiKey|(?:tts|stt)[_-]?key|password|secret|accessToken)/i.test(root)}
function genCollect(){var data={};for(var k of pfDB.keys())if(genSafeKey(k)){
    var value=pfDB.getItem(k);
    if(k==='gen_settings'){
      var prefs=pfClean(pfRead(k,{}));
      for(var name of Object.keys(prefs))if(name.startsWith('ai-')||name.startsWith('voice-'))delete prefs[name];
      value=JSON.stringify(prefs)
    }
    data[k]=value;
  }
  return data}
function genDownload(name,obj){var txt=JSON.stringify(obj,null,2);
  var token=window.__pentBridgeToken||'';try{token=parent.__pentBridgeToken||token}catch(e){}
  if(window.PentNative&&PentNative.saveTextFile){if(!PentNative.saveTextFile(token,name,'application/json',txt))throw Error('系统保存失败');return;}
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function genRescueExport(){if(window.pfStorageAvailable===false)throw Error('本地存储无法读取，不能导出空备份');var data=genCollect();genDownload('掌间造物-私人备份.json',{kind:'pocketforge-backup',version:1,checksum:genChecksum(JSON.stringify(data)),data})}
function pfCheckBase(d){
  if(!d||![1,2,3].includes(d.v??1)||!(d.ls||d.idb)||d.encrypted)throw Error('请在小手机（p-ent-phone）导出普通未加密 JSON 备份，再选择该文件。加密备份请先在小手机（p-ent-phone）恢复。');
  var ls=d.ls||{},idb=d.idb||{};
  if([ls,idb].some(x=>Array.isArray(x)||typeof x!=='object'))throw Error('备份结构不正确');
  if(d.checksum!==undefined&&d.checksum!==genChecksum(JSON.stringify({ls,idb})))throw Error('备份校验和不匹配');
  return {ls,idb}
}
function pfArray(a){if(typeof a==='string')a=JSON.parse(a);if(!Array.isArray(a))throw Error('应为列表的数据格式有误');return a}
function pfObject(x){return x&&typeof x==='object'&&!Array.isArray(x)}
function pfList(a){a=pfArray(a);if(!a.every(pfObject))throw Error('列表含无效条目');return a}
function pfConv(s){if(typeof s!=='string'||!/^[^:]{1,90}::[^:]{1,90}$/.test(s)||/[\x00-\x1f]/.test(s))throw Error('话题编号异常');return s}
function pfClean(o){return JSON.parse(JSON.stringify(o),(k,v)=>/^(?:__proto__|prototype|constructor|password|pinHash|api[_-]?key|(?:tts|stt)[_-]?key|authorization|secret|token|access_token)$/i.test(k)?undefined:v)}
function pfRoomPairs(ls,idb){
  var pairs=new Map(),agents=idb.agents_list||ls.pent_agents_list||[];
  if(typeof agents==='string')agents=JSON.parse(agents);
  function add(a,t){var k=a+'::'+t;if(!pairs.has(k))pairs.set(k,{conv:k,room:{id:a,name:String((Array.isArray(agents)&&agents.find(x=>x.id===a)||{}).name||a)},topic:{id:t,name:t}});return pairs.get(k)}
  for(var key of Object.keys(idb))if(key.startsWith('rooms_')&&Array.isArray(idb[key]))
    for(var t of idb[key])if(t&&t.id)add(key.slice(6),String(t.id)).topic.name=String(t.name||t.id);
  for(var key of Object.keys(ls))if(/^pent_mem3_(?!extract_).+::.+/.test(key)){var [a,t]=key.slice(10).split('::');add(a,t)}
  var known=new Set(Array.from(pairs.values(),x=>'room_'+x.room.id+'_'+x.topic.id));
  for(var key of Object.keys(idb))if(key.startsWith('room_')&&!known.has(key)&&key.indexOf('_',5)>5){
    var idx=key.indexOf('_',5);add(key.slice(5,idx),key.slice(idx+1))}
  return pairs;
}
function pfWork(w,i){return {id:w.id||'pfw'+i,name:String(w.name||'小页'),kind:['check','list','habit'].includes(w.type)?'list':w.type==='counter'?'counter':'note',
 body:Array.isArray(w.items)&&w.items.length?w.items.map(x=>x.text).join('\n'):String(w.content||w.url||w.body||'')}}
function genStageImport(raw){
  var staged={},notes=[],rooms=pfRooms(),added=0,skipped=0,first='',isPF=false,clean=false;
  function put(k,v){staged[k]=JSON.stringify(v)}
  function list(k){return pfList(staged[k]??pfDB.getItem(k)??'[]')}
  function merge(k,arr,sig,prepend=true){
    var cur=list(k), seen=new Set(cur.map(sig)), extra=[];
    for(var x of pfList(arr)){var s=sig(x);if(seen.has(s)){skipped++;continue}seen.add(s);extra.push(x)}
    if(!extra.length)return;added+=extra.length;put(k,prepend?extra.concat(cur):cur.concat(extra))
  }
  function room(t){
    var c=pfConv(t.conv||(t.room&&t.topic?t.room.id+'::'+t.topic.id:pfCurrent));
    var [a,b]=c.split('::');
    rooms[c]=rooms[c]||{room:{id:a,name:String(t.room?.name||a).slice(0,80)},topic:{id:b,name:String(t.topic?.name||b).slice(0,80)}};
    if(Object.keys(rooms).length>201)throw Error('最多支持 200 个导入话题，请分开备份');
    return c
  }
  function mem(t){
    var c=room(t),key=pfKey('gen_memory',c),cur=list(key),seen=new Set(cur.map(m=>String(m.id))),texts=new Set(cur.map(m=>m.text)),extra=[];
    for(var m of pfList(t.memories)){
      if(typeof m.text!=='string'||!m.text.trim()||m.text.length>20000||m.sources&&!Array.isArray(m.sources))throw Error('记忆条目不完整或过长');
      if(m.id&&seen.has(String(m.id))||(!m.id&&texts.has(m.text))){skipped++;continue}
      var item=window.pfNorm?pfNorm(m):m;
      if(!item.id)item.id='imp'+genChecksum(m.text);
      seen.add(item.id);texts.add(item.text);extra.push(item)
    }
    if(!extra.length)return;
    if(extra.length+cur.length>(+genSetting('memory-limit')||8000))throw Error('超出记忆条数上限，请调高上限或分话题导入');
    if(!first)first=c;put(key,extra.concat(cur));added+=extra.length
  }
  function workshop(a){merge('gen_workshop',pfList(a).map(pfWork),x=>x.id||x.name)}
  if(!raw||typeof raw!=='object')throw Error('无效文件');
  if(raw.kind==='pocketforge-backup'||Object.keys(raw).length&&Object.keys(raw).every(k=>k.startsWith('gen_'))){
    isPF=true;var d=raw.data||raw;
    if(raw.kind&&(raw.version!==1||raw.checksum!==genChecksum(JSON.stringify(d))))throw Error('校验和不匹配或版本不支持');
    if(!pfObject(d))throw Error('私人备份内容格式错误');
    for(var [k,v] of Object.entries(d)){
      if(!genSafeKey(k)||typeof v!=='string')continue;
      var root=k.split('@')[0];
      if(['gen_chat','gen_memory','gen_todos','gen_memos','gen_forum','gen_workshop','gen_alarms','gen_calc_hist','gen_music','gen_album','gen_worldbook'].includes(root)){
        var arr=pfArray(v);
        if(root==='gen_album'){if(arr.some(s=>!pfImage(s)))throw Error('相册格式错误')}
        else if(root!=='gen_worldbook'){
          pfList(arr);
          if(['gen_chat','gen_memory','gen_todos'].includes(root)&&arr.some(x=>typeof x.text!=='string'))throw Error('缺少文字内容')
          if(root==='gen_memory'&&arr.some(x=>x.sources&&!Array.isArray(x.sources)))throw Error('记忆来源异常');
          if(root==='gen_forum'&&arr.some(x=>x.replies&&!Array.isArray(x.replies)))throw Error('回帖格式错误')
        }
      }
      if(root==='gen_card'){var card=JSON.parse(v);if(!pfObject(card)||typeof card.name!=='string'||typeof card.signature!=='string'||card.name.length>28||card.signature.length>80)throw Error('个人名片格式错误');v=JSON.stringify({name:card.name,signature:card.signature})}
      if(root==='gen_topics'){var meta=JSON.parse(v);if(!pfObject(meta))throw Error('话题信息无效');for(var c in meta){pfConv(c);if(!meta[c]?.room||!meta[c]?.topic)throw Error('话题信息缺失')}}
      if(['gen_settings','gen_calendar_notes'].includes(root)&&!pfObject(JSON.parse(v)))throw Error('设置格式错误');
      if(root==='gen_settings'){
        var next=pfClean(JSON.parse(v)),local=pfRead('gen_settings',{});
        for(var name of Object.keys(next))if(name.startsWith('ai-')||name.startsWith('voice-'))delete next[name];
        for(var name of Object.keys(local))if(name.startsWith('ai-')||name.startsWith('voice-'))next[name]=local[name];
        v=JSON.stringify(next)
      }
      if(root.startsWith('gen_app_')){
        var rec=JSON.parse(v);
        if(!pfObject(rec)||!Number.isInteger(rec.v)||rec.v<1||!('data'in rec))throw Error('应用存档格式错误');
        if(!window.PFHost)throw Error("扩展应用尚未初始化，请先安全模式重启后恢复此备份");PFHost.check(root,rec)
      }
      staged[k]=v;
    }
    notes.push('恢复本机备份将替换文件中的同名数据。本机的 AI 配置、密钥和 PIN 保持不变。')
  }else if(Array.isArray(raw)||['pent-memory','pent-memory-all'].includes(raw.type)){
    if(raw.checksum!==undefined&&raw.checksum!==pfCheckMem(raw))throw Error('记忆包校验和不匹配,已整份拒绝');
    var d=pfClean(raw);if(Array.isArray(d))mem({conv:pfCurrent,memories:d});
    else if(d.type==='pent-memory-all')pfList(d.topics).forEach(mem);else mem(d);
  }else if(raw.kind==='pent-custom'){
    var expected=genCustomChecksum(JSON.stringify(raw.v>=2?[raw.widgets,raw.apps,raw.lockSettings||{widgets:{},apps:{}}]:[raw.widgets,raw.apps]));
    if(raw.checksum!==expected)throw Error('工坊包校验和不对');
    workshop(pfList(raw.apps).concat(pfList(raw.widgets)));
  }else{
    var {ls,idb}=pfCheckBase(raw);
    for(var [c,t] of pfRoomPairs(ls,idb)){
      var m=ls['pent_mem3_'+c],r=idb['room_'+t.room.id+'_'+t.topic.id];
      if(m)mem({...t,memories:pfClean(pfList(m))});
      if(!r||r._skip)continue;
      var before=added;if(r.messages||r.todos)room(t);
      if(r.messages)merge(pfKey('gen_chat',c),pfList(r.messages).filter(x=>typeof x.text==='string'&&x.text).map(x=>({id:x.id,time:x.time,role:x.role==='user'?'me':'ai',text:x.text})),x=>x.id||[x.time,x.text,x.role].join('|'),false);
      if(r.todos){
        var tasks=pfClean(pfList(r.todos));
        if(tasks.some(t=>typeof t.text!=='string'))throw Error('待办缺少文字');
        merge(pfKey('gen_todos',c),tasks,x=>x.id||x.text)
      }
      if(!first&&before<added)first=c;
    }
    if(ls.pent_memos)merge('gen_memos',pfClean(pfList(ls.pent_memos)),x=>x.id||x.t+'|'+x.b);
    if(ls.pent_custom_apps)workshop(ls.pent_custom_apps);
    if(ls.pent_mem_imported)mem({conv:pfDefault,memories:pfList(ls.pent_mem_imported)});
    var posts=idb.pent_forum_posts||ls.pent_forum_posts;
    if(posts&&!posts._skip)merge('gen_forum',pfList(posts).map(p=>({id:p.id,title:p.title,body:p.content||p.body||'',author:p.authorName||p.author,replies:(p.replies||[]).map(r=>String(r.content||r))})),p=>p.id||p.title+'|'+p.body);
    notes.push('仅迁移记忆、文字聊天、待办、备忘、论坛文字和工坊内容。媒体、密钥及其余字段请保留原备份。')
  }
  if(!isPF&&first&&added){put('gen_topics',rooms);staged.gen_active=first;notes.push('切换到 '+pfName(rooms[first]))}
  if(!isPF)notes.unshift('新增 '+added+' 条，跳过重复/无效 '+skipped+' 条。已有同编号记录优先。');
  var apps={gen_memory:['memory-engine','记忆宫殿'],gen_chat:['chat-core','聊天'],gen_todos:['todo','待办'],gen_memos:['memo','备忘录'],gen_forum:['forum','论坛'],gen_workshop:['workshop','工坊']};
  for(var [k,[id,label]] of Object.entries(apps))if(!__GEN_MODULES__.includes(id)&&Object.keys(staged).some(x=>x.split('@')[0]===k))notes.push('没装「'+label+'」，该项已保留不丢弃，可在本机备份中带走。');
  return {staged,notes,isPF,first}
}
function genRescueImport(input,statusId){
  var f=input.files?.[0],el=document.getElementById(statusId||'rescue-msg');if(!f)return;
  input.value='';if(window.pfStorageAvailable===false){el.textContent='本地存储不可用，未导入。';return}if(f.size>32*1024*1024){el.textContent='文件超过 32 MB，请分开导入';return}
  f.text().then(txt=>{
    var {staged,notes,isPF}=genStageImport(JSON.parse(txt));
    if(!Object.keys(staged).length){el.textContent=notes.join(' ')+' 没有新内容。';return}
    if(!confirm(notes.join('\n')+'\n确认导入并重新打开？')){el.textContent='已取消，数据未改动。';return}
    pfCommit(staged);if(window.pfRescueRestart)pfRescueRestart();else{location.hash='';location.reload()}
  }).catch(e=>el.textContent='导入失败，未写入。'+e.message)
}
function pfReturn(base){
  var {ls,idb}=pfCheckBase(base),out={v:3,schema:3,app:'p-ent-phone',t:Date.now(),ls:{},idb:{}},count=0;
  function extend(arr,newArr,sig){
    var seen=new Set(arr.map(sig)),more=newArr.filter(x=>!seen.has(sig(x)));
    count+=more.length;return arr.concat(more)
  }
  var pairs=pfRoomPairs(ls,idb);
  for(var [conv,t] of pairs){
    var rk='room_'+t.room.id+'_'+t.topic.id,r=idb[rk],mk='pent_mem3_'+conv;
    var prev=count,mem=extend(pfList(ls[mk]||[]),pfRead(pfKey('gen_memory',conv),[]),x=>x.id||x.text);
    if(prev<count)out.ls[mk]=JSON.stringify(mem);
    if(!r||r._skip)continue;
    prev=count;
    var msgs=extend(pfList(r.messages||[]),pfRead(pfKey('gen_chat',conv),[]).filter(m=>!m.img).map(m=>({id:m.id,time:m.time,role:m.role==='me'?'user':'ai',text:m.text})),x=>x.id||[x.time,x.text,x.role].join('|'));
    var todos=extend(pfList(r.todos||[]),pfRead(pfKey('gen_todos',conv),[]).map(x=>({...x,createdAt:x.createdAt||x.ts})),x=>x.id||x.text);
    if(prev<count)out.idb[rk]={...r,messages:msgs,todos};
  }
  var n=count,memos=extend(pfList(ls.pent_memos||[]),pfRead('gen_memos',[]),x=>x.id||x.t+'|'+x.b);
  if(count>n)out.ls.pent_memos=JSON.stringify(memos);
  if(!count)throw Error('没有匹配话题的新内容。独立记忆可在记忆宫殿单独导出。');
  out.checksum=genChecksum(JSON.stringify({ls:out.ls,idb:out.idb}));return {out,count}
}
function genRescueExportPent(input){
  var f=input.files?.[0];if(!f)return;input.value='';
  f.text().then(txt=>{var {out,count}=pfReturn(JSON.parse(txt));
    if(confirm('匹配到 '+count+' 条新增内容。只输出有变化的分区，含原文件私人数据。恢复会替换这些分区，请先备份小手机（p-ent-phone），确保选择的是该项目最新备份。回传文件只能在小手机（p-ent-phone）恢复。'))genDownload('pent_backup_pocketforge.json',out)
  }).catch(e=>document.getElementById('rescue-msg').textContent=e.message)
}
`;
