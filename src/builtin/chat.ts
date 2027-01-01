import { VOICE_RUNTIME } from './voice.js';
export const CHAT_RUNTIME = `
<div class="app chat-app">
  <div class="chat-head">
    <div class="avatar" id="chat-avatar">伴</div>
    <div class="chat-head-main"><div class="chat-name" id="chat-name">伙伴</div>
    <div class="chat-sign" id="chat-sign">在小手机里陪你</div></div>
    <button type="button" class="ghost-btn" id="chat-clear">清空</button>
  </div>
  <div id="chatlog" class="chatlog" aria-live="polite"></div>
  <div id="chat-progress" class="pf-feedback" role="status" hidden><span>正在回复…</span><button type="button" class="ghost-btn" id="chat-abort">停止</button></div>
  <div id="chat-failure" class="pf-feedback" role="status" hidden><span id="chat-problem"></span><button type="button" class="ghost-btn" id="chat-retry">重试</button><button type="button" class="ghost-btn" id="chat-dismiss" aria-label="关闭提示">×</button></div>
  <div id="chat-quote" class="muted" hidden></div>
  <div id="chat-emoji" hidden></div>
  <div class="chat-input-row">
    <button type="button" class="ghost-btn" id="chat-emoji-btn" hidden aria-label="表情">😊</button>
    <label class="ghost-btn" id="chat-img-btn" hidden style="display:none;align-items:center">🖼️<input type="file" accept="image/*" hidden id="chat-img"></label>
    <button type="button" class="ghost-btn" id="chat-voice-btn" hidden aria-label="语音">🎤</button>
    <input id="chatin" placeholder="说点什么…" aria-label="聊天输入" enterkeyhint="send">
    <button type="button" class="ghost-btn" id="chat-regen" hidden aria-label="重新生成">重答</button>
    <button type="button" class="primary-btn send-btn" id="chat-send">发送</button>
  </div>
  <div class="btn-row more-chat"><button type="button" class="ghost-btn" id="chat-settings">设置</button>
  <button type="button" class="ghost-btn" id="chat-world" hidden>世界书</button><button type="button" class="ghost-btn" id="chat-read-btn" hidden>朗读</button><button type="button" class="ghost-btn" id="chat-stop-voice" hidden>停止朗读</button></div>
  <div id="chat-world-box" class="ai-box" hidden>
    <div class="sub-title">世界书条目(聊天时注入上下文)</div>
    <div id="chat-world-list"></div>
    <div class="btn-row"><input id="chat-world-in" placeholder="比如:我们住在海边小镇"><button type="button" class="primary-btn" id="chat-world-add">添加</button></div>
  </div>
</div>
<script>
(function(){
  var feats=window.__GEN_FEATURES__||[];
  function has(f){return feats.indexOf(f)>=0;}
  var log=document.getElementById('chatlog'),inp=document.getElementById('chatin');
  var quoteText='',generation=0,pending=null,retry=null;
  var progress=document.getElementById('chat-progress'),failure=document.getElementById('chat-failure');
  function dismiss(){retry=null;failure.hidden=true;}
  document.getElementById('chat-dismiss').onclick=dismiss;
  function cancel(){generation++;var old=pending;pending=null;progress.hidden=true;dismiss();if(old)old.abort()}
  document.getElementById('chat-abort').onclick=function(){
    var action=pending&&pending.retry;cancel();if(action)problem(action,'已停止，原消息仍保留');
  };
  function problem(action,reason){retry=action;document.getElementById('chat-problem').textContent=reason;failure.hidden=false}
  document.getElementById('chat-retry').onclick=function(){if(retry&&!pending)retry()};
  // 草稿只保留在当前话题、当前设备，禁止随私人备份或配方流出。
  inp.value=topicDB.getItem('pf_draft')||'';
  function saveDraft(){try{if(inp.value)topicDB.setItem('pf_draft',inp.value);else topicDB.removeItem('pf_draft')}catch(e){genToast('草稿未保存，空间不足')}}
  inp.addEventListener('input',saveDraft);
  window.addEventListener('pagehide',saveDraft);
  function set(id,d){return window.genSetting?window.genSetting(id):d;}
  function msgs(){try{var a=JSON.parse(topicDB.getItem('gen_chat')||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function save(a){topicDB.setItem('gen_chat',JSON.stringify(a));}
  function render(keepPlace){
    var oldTop=log.scrollTop,reading=keepPlace===true&&log.scrollHeight-oldTop-log.clientHeight>72;
    var name=(pfCurrent!==pfDefault&&pfRooms()[pfCurrent].room.name)||set('role-name','伙伴')||'伙伴';
    document.getElementById('chat-name').textContent=name;
    document.getElementById('chat-avatar').textContent=Array.from(name)[0];
    var sign=topicDB.getItem('gen_chat_sign')||'';
    document.getElementById('chat-sign').textContent=sign||
      ((window.__GEN_AI__&&window.genAiReady&&window.genAiReady())?'已接 AI · '+(set('ai-model','模型')||'模型'):'本地陪聊 · 离线可用');
    var a=msgs().slice(-(set('chat-history',100)||100));
    log.innerHTML=a.length?a.map(function(m,i){
      var body=pfImage(m.img)?'<img src="'+pfImage(m.img)+'" alt="图片" style="max-width:100%;border-radius:12px">':genEsc(m.text);
      var inner=m.inner?'<div class="muted" style="font-style:italic">💭 '+genEsc(m.inner)+'</div>':'';
      var dt=new Date(m.time),stamp=Number.isFinite(dt.getTime())?dt.toTimeString().slice(0,5):'';
      return '<div class="bubble-row '+(m.role==='me'?'me':'ai')+'"><div class="bubble" data-msg="'+i+'">'+body+inner+'</div>'+(stamp?'<time>'+stamp+'</time>':'')+'</div>';}).join('')
      :'<div class="empty-state"><div class="empty-icon">✦</div><strong>今天想聊点什么？</strong><p>记录保存在本机。'+(has('chat-quote')?'点气泡可以引用。':'')+'</p></div>';
    log.scrollTop=reading?oldTop:1e9;
  }
  function push(role,text,extra,replace){var a=msgs();
    if(replace&&a.length&&a[a.length-1].role==='ai')a.pop();var m={role:role,text:text,id:'pf'+Date.now()+'_'+Math.random().toString(36).slice(2,7),time:Date.now()};
    if(extra)for(var k in extra)m[k]=extra[k];a.push(m);save(a);render(role==='ai');return m;}
  function genHasMemory(){return (window.__GEN_MODULES__||[]).indexOf('memory-engine')>=0;}
  function genPinnedMemories(query){try{if(window.pfRecall){var picked=pfRecall(query,8);return picked.length?'\\n你记得这些事:'+picked.join(';')+'。':''}var a=JSON.parse(topicDB.getItem('gen_memory')||'[]');
    var q=String(query||'');
    var scored=a.filter(function(m){return m&&m.text&&!m.archived;}).map(function(m){
      var rel=q&&String(m.text).split(/[^一-鿿a-zA-Z0-9]+/).some(function(w){
        return w.length>=2&&q.indexOf(w)>=0;})?50:0;
      return{m:m,sc:rel+((m.pin||m.pinned)?40:0)+(m.importance||5)*2+
        (m.status==='open'||m.unresolved?8:0)+
        (m.triggerAt&&m.triggerAt<=Date.now()?15:0)};})
      .sort(function(x,y){return y.sc-x.sc;}).slice(0,8);
    if(scored.length){var ids={};scored.forEach(function(x){ids[x.m.id||x.m.text]=1;});
      topicDB.setItem('gen_memory',JSON.stringify(a.map(function(m){
        return ids[m.id||m.text]?Object.assign({},m,
          {recallCount:(m.recallCount||0)+1,lastRecall:Date.now()}):m;})));}
    return scored.length?'\\n你记得这些事:'+scored.map(function(x){
      return x.m.text;}).join(';')+'。':'';}catch(e){return'';}}
  function hasWorld(){return has('worldbook')||(window.__GEN_MODULES__||[]).includes('worldbook-app')}
  function world(){if(!hasWorld())return'';
    try{var a=JSON.parse(topicDB.getItem('gen_worldbook')||'[]');
    return a.length?'\\n世界设定:'+a.join(';')+'。':'';}catch(e){return'';}}
  function localReply(t){
    if(/你好|hi|hello/i.test(t))return '你好呀,今天想聊点什么?';
    if(/累|难过|不开心/.test(t))return '辛苦了。先歇一会儿,我在这儿陪你。';
    if(/谢谢/.test(t))return '不客气,能陪到你就好。';
    return '收到啦:「'+t+'」。'+(window.__GEN_AI__?'去「设置」填好 AI 接口,我就能真正接话了。':'');
  }
  ${VOICE_RUNTIME}
  async function aiReply(userText,replace){
    if(pending)return;
    var epoch=++generation,ctl=new AbortController(),base=topicDB.getItem('gen_chat');
    pending=ctl;ctl.retry=function(){if(topicDB.getItem('gen_chat')!==base){dismiss();genToast('记录已更新，请重新发送');return}aiReply(userText,replace)};
    dismiss();progress.hidden=false;
    try{
    var name=(pfCurrent!==pfDefault&&pfRooms()[pfCurrent].room.name)||set('role-name','伙伴')||'伙伴';
    var sys='你是'+name+'。'+(set('role-persona','')||'温柔地陪用户聊天,回复简短自然。');
    if(genHasMemory()&&set('memory-to-ai',false))sys+=genPinnedMemories(userText); // 记忆宫殿给API默认关,用户打开才发,本地照常可用
    sys+=world();
    if(has('chat-inner'))sys+='\\n每次回复最后另起一行写 [INNER] 加一句你的内心独白。';
    if(has('chat-signature'))sys+='\\n每次回复最后另起一行写 [SIGN] 加一句符合人设与当前话题的个性签名。';
    var ctx=set('chat-context',12)||12;
    var source=msgs();if(replace&&source.length&&source[source.length-1].role==='ai')source.pop();
    var hist=source.filter(function(m){return !m.img;}).slice(-ctx)
      .map(function(m){return{role:m.role==='me'?'user':'assistant',content:m.text};});
    var txt=await window.genAiCall([{role:'system',content:sys}].concat(hist),undefined,ctl.signal);
    if(epoch!==generation)return;
    if(topicDB.getItem('gen_chat')!==base){genToast('记录已更新，忽略旧回复');render();return}
        var inner='',sign='';
        txt=txt.replace(/\\[INNER\\]\\s*([^\\n]*)/,function(_,x){inner=x.trim();return'';});
        txt=txt.replace(/\\[SIGN\\]\\s*([^\\n]*)/,function(_,x){sign=x.trim();return'';}).trim();
    if(!txt)throw Error('空回复');
    push('ai',txt,inner?{inner:inner}:null,replace);
    if(sign)try{topicDB.setItem('gen_chat_sign',sign);document.getElementById('chat-sign').textContent=sign}catch(e){}
    if(!document.getElementById('page-chat-core').hidden)try{speak(txt)}catch(e){}
    }catch(e){
      if(epoch===generation)problem(ctl.retry,e&&e.name==='QuotaExceededError'?'空间不足，请先备份清理':'回复失败，原消息已保留');
    }finally{if(pending===ctl){pending=null;progress.hidden=true}}
  }
  function maybeAutoMemory(t){
    if(!genHasMemory())return;
    var m=t.match(/^(?:请|帮我|请帮我)?记住[:：]?\\s*(.+)/);
    if(m&&m[1].trim()){try{if(window.pfRemember){pfRemember(m[1].trim(),{source:'explicit',category:'explicit',kind:'fact',importance:8});genToast('已记进记忆宫殿');return}var a=JSON.parse(topicDB.getItem('gen_memory')||'[]');
      var text=m[1].trim().slice(0,500),now=Date.now();
      if(!a.some(function(x){return x.text===text;})){
        a.unshift({id:'mem'+now,text:text,pin:false,pinned:false,ts:now,time:now,
          kind:'fact',layer:'fact',category:'explicit',tier:'must',importance:8,
          why:'用户说记住',tags:[],status:'',unresolved:false,archived:false,
          source:'explicit',sources:[{source:'explicit',count:1,firstAt:now,lastAt:now}],
          confidence:0.95,emotion:'',emotionValence:0,emotionIntensity:0,
          recallCount:0,lastRecall:0,occurrenceCount:1,firstSeen:now,lastSeen:now,
          links:[],conflictWith:[],evidence:[],revisions:[]});
        topicDB.setItem('gen_memory',JSON.stringify(a.slice(0,8000)));}
      genToast('已记进记忆宫殿');}catch(e){}}
  }
  function send(){if(pending){genToast('等本条回复完成再发送');return}
    var t=inp.value.trim();if(!t)return;
    if(quoteText)t='「引用:'+quoteText+'」\\n'+t;
    try{push('me',t)}catch(e){genToast('未能保存，输入已保留，请先备份清理');return}
    dismiss();inp.value='';saveDraft();quoteText='';document.getElementById('chat-quote').hidden=true;
    maybeAutoMemory(t);
    if(window.__GEN_AI__&&window.genAiReady&&window.genAiReady())aiReply(t);
    else {var epoch=generation;setTimeout(function(){if(epoch!==generation)return;var r=localReply(t);push('ai',r);speak(r);},350);}
  }
  document.getElementById('chat-send').addEventListener('click',send);
  inp.addEventListener('keydown',function(e){
    if(!e.isComposing&&e.keyCode!==229&&e.key==='Enter'&&set('chat-enter-send',true))send();});
  document.getElementById('chat-clear').addEventListener('click',function(){if(!msgs().length||!confirm('清空当前话题的聊天记录？'))return;cancel();topicDB.removeItem('gen_chat_sign');quoteText='';document.getElementById('chat-quote').hidden=true;save([]);render();});
  document.getElementById('chat-settings').addEventListener('click',function(){
    if(window.genOpen)window.genOpen('settings');});
  if(has('chat-emoji')){
    var eb=document.getElementById('chat-emoji-btn');eb.hidden=false;
    var panel=document.getElementById('chat-emoji');
    panel.innerHTML=Array.from('😊😂🥰😢😴🤔👍❤🌙⭐🍒🐱').map(function(e){
      return '<button type="button" class="ghost-btn" data-emoji="'+e+'" style="font-size:20px">'+e+'</button>';}).join('');
    eb.addEventListener('click',function(){panel.hidden=!panel.hidden;});
    panel.addEventListener('click',function(ev){
      var b=ev.target.closest('[data-emoji]');if(!b)return;
      inp.value+=b.getAttribute('data-emoji');saveDraft();panel.hidden=true;});
  }
  if(has('chat-quote'))log.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-msg]');if(!b)return;
    var m=msgs().slice(-(set('chat-history',100)||100))[+b.getAttribute('data-msg')];if(!m||m.img)return;
    quoteText=m.text.slice(0,60);
    var q=document.getElementById('chat-quote');
    q.textContent='引用:「'+quoteText+'」(点这里取消)';q.hidden=false;
  });
  document.getElementById('chat-quote').addEventListener('click',function(){
    quoteText='';this.hidden=true;});
  if(has('chat-regen')){
    var rb=document.getElementById('chat-regen');rb.hidden=false;
    rb.addEventListener('click',function(){
      if(pending)return;var a=msgs();var lastUser=null;
      for(var i=a.length-1;i>=0;i--)if(a[i].role==='me'&&!a[i].img){lastUser=a[i].text;break;}
      if(!lastUser){genToast('还没有可重新生成的对话');return;}
      dismiss();if(a[a.length-1].img){genToast('请先发一条文字消息');return}
      if(window.__GEN_AI__&&window.genAiReady&&window.genAiReady())aiReply(lastUser,true);
      else push('ai',localReply(lastUser),null,true);
    });
  }
  if(has('chat-image')){
    var ib=document.getElementById('chat-img-btn');ib.hidden=false;ib.style.display='inline-flex';
    document.getElementById('chat-img').addEventListener('change',function(ev){
      var f=ev.target.files&&ev.target.files[0];ev.target.value='';if(!f)return;
      if(pending){genToast('等本条回复完成再发送');return}var at=generation;
      var img=new Image();var url=URL.createObjectURL(f);
      img.onerror=function(){URL.revokeObjectURL(url);genToast('图片读取失败')};
      img.onload=function(){
        if(at!==generation||pending){URL.revokeObjectURL(url);return}
        dismiss();
        var scale=Math.min(1,800/Math.max(img.width,img.height));
        var cv=document.createElement('canvas');
        cv.width=Math.round(img.width*scale);cv.height=Math.round(img.height*scale);
        cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
        URL.revokeObjectURL(url);
        push('me','[图片]',{img:cv.toDataURL('image/jpeg',0.82)});
        setTimeout(function(){if(at===generation)push('ai','看到你发的图片啦。');},350);
      };
      img.src=url;
    });
  }
  if(hasWorld()){
    var wb=document.getElementById('chat-world');wb.hidden=false;
    var box=document.getElementById('chat-world-box');
    function wlist(){try{return JSON.parse(topicDB.getItem('gen_worldbook')||'[]');}catch(e){return[];}}
    function wrender(){var a=wlist();
      document.getElementById('chat-world-list').innerHTML=a.length?a.map(function(x,i){
        return '<div class="list-row"><span>'+genEsc(x)+'</span><button type="button" class="ghost-btn danger" data-wdel="'+i+'">删</button></div>';}).join('')
        :'<p class="muted">还没有条目。</p>';}
    wb.addEventListener('click',function(){if((window.__GEN_MODULES__||[]).includes('worldbook-app')){genOpen('worldbook-app');return}box.hidden=!box.hidden;wrender();});
    document.getElementById('chat-world-add').addEventListener('click',function(){
      var v=document.getElementById('chat-world-in').value.trim();if(!v)return;
      var a=wlist();a.push(v);topicDB.setItem('gen_worldbook',JSON.stringify(a.slice(0,100)));
      document.getElementById('chat-world-in').value='';wrender();});
    box.addEventListener('click',function(ev){
      var d=ev.target.closest('[data-wdel]');if(!d)return;
      var a=wlist();a.splice(+d.getAttribute('data-wdel'),1);
      topicDB.setItem('gen_worldbook',JSON.stringify(a));wrender();});
  }
  window.__genOnSettings=render;
  render();
  if(has('chat-proactive')&&!msgs().length){
    var today=new Date().toDateString();
    if(topicDB.getItem('gen_proactive_day')!==today&&
       new Date().getHours()>=(set('chat-proactive-hour',9)||9)){
      topicDB.setItem('gen_proactive_day',today);
      setTimeout(function(){if(generation||msgs().length)return;push('ai','早上好呀,今天想做点什么?我在这儿陪你。');},600);
    }
  }
})();
</script>`;
