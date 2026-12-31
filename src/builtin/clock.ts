export const CLOCK_RUNTIME = `
<div class="app clock-app">
  <div class="seg" role="tablist">
    <button type="button" data-ctab="clk" class="on">时钟</button>
    <button type="button" data-ctab="sw">秒表</button>
    <button type="button" data-ctab="tm">倒计时</button>
    <button type="button" data-ctab="al">闹钟</button>
  </div>
  <section data-cpane="clk"><div id="genclock" class="clock-big">--:--:--</div>
    <div id="genclock-date" class="muted center"></div></section>
  <section data-cpane="sw" hidden><div id="sw-disp" class="clock-big">00:00.0</div>
    <div class="btn-row"><button type="button" class="primary-btn" id="sw-toggle">开始</button>
    <button type="button" class="ghost-btn" id="sw-reset">清零</button></div></section>
  <section data-cpane="tm" hidden><div id="tm-disp" class="clock-big">05:00</div>
    <div class="btn-row"><button type="button" class="chip-btn" data-tm="60">1分钟</button>
    <button type="button" class="chip-btn" data-tm="300">5分钟</button>
    <button type="button" class="chip-btn" data-tm="900">15分钟</button></div>
    <div class="btn-row"><button type="button" class="primary-btn" id="tm-toggle">开始</button>
    <button type="button" class="ghost-btn" id="tm-reset">重置</button></div></section>
  <section data-cpane="al" hidden>
    <div class="btn-row"><input type="time" id="al-time" aria-label="闹钟时间">
    <button type="button" class="primary-btn" id="al-add">加闹钟</button></div>
    <div id="al-list"></div>
    <p class="muted">闹钟只在这台小手机打开时响(本地提醒,不联网)。</p></section>
</div>
<script>
(function(){
  var tabs=document.querySelectorAll('[data-ctab]'),panes=document.querySelectorAll('[data-cpane]');
  tabs.forEach(function(b){b.addEventListener('click',function(){
    tabs.forEach(function(x){x.classList.toggle('on',x===b);});
    panes.forEach(function(p){p.hidden=p.getAttribute('data-cpane')!==b.getAttribute('data-ctab');});});});
  function tick(){var n=new Date();var e=document.getElementById('genclock');if(!e)return;
    e.textContent=n.toLocaleTimeString('zh-CN',{hour12:genSetting('clock-24h')===false});
    document.getElementById('genclock-date').textContent=n.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
    checkAlarms(n);}
  setInterval(tick,500);
  // 秒表
  var sw={run:false,start:0,elapsed:0,raf:null};
  function swFmt(ms){var t=Math.floor(ms/100),s=Math.floor(t/10),m=Math.floor(s/60);s=s%60;
    return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+(t%10);}
  function swLoop(){if(!sw.run)return;
    document.getElementById('sw-disp').textContent=swFmt(sw.elapsed+Date.now()-sw.start);
    sw.raf=(window.requestAnimationFrame||function(fn){return setTimeout(fn,32)})(swLoop);}
  document.getElementById('sw-toggle').addEventListener('click',function(){
    if(sw.run){sw.elapsed+=Date.now()-sw.start;sw.run=false;this.textContent='继续';(window.cancelAnimationFrame||clearTimeout)(sw.raf);}
    else{sw.start=Date.now();sw.run=true;this.textContent='暂停';swLoop();}});
  document.getElementById('sw-reset').addEventListener('click',function(){
    sw.run=false;sw.elapsed=0;(window.cancelAnimationFrame||clearTimeout)(sw.raf);
    document.getElementById('sw-disp').textContent='00:00.0';
    document.getElementById('sw-toggle').textContent='开始';});
  // 倒计时
  var tm={total:300,left:300,run:false,iv:null};
  function tmShow(){document.getElementById('tm-disp').textContent=
    String(Math.floor(tm.left/60)).padStart(2,'0')+':'+String(tm.left%60).padStart(2,'0');}
  document.querySelectorAll('[data-tm]').forEach(function(b){b.addEventListener('click',function(){
    tm.total=tm.left=+b.getAttribute('data-tm');tm.run=false;clearInterval(tm.iv);
    document.getElementById('tm-toggle').textContent='开始';tmShow();});});
  document.getElementById('tm-toggle').addEventListener('click',function(){
    if(tm.run){tm.run=false;clearInterval(tm.iv);this.textContent='继续';return;}
    if(tm.left<=0)tm.left=tm.total;tm.run=true;this.textContent='暂停';
    var btn=this;tm.iv=setInterval(function(){tm.left--;tmShow();
      if(tm.left<=0){clearInterval(tm.iv);tm.run=false;btn.textContent='开始';genRing('倒计时结束');}},1000);});
  document.getElementById('tm-reset').addEventListener('click',function(){
    tm.run=false;clearInterval(tm.iv);tm.left=tm.total;
    document.getElementById('tm-toggle').textContent='开始';tmShow();});
  // 闹钟
  function alarms(){try{var a=JSON.parse(pfDB.getItem('gen_alarms')||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function saveAlarms(a){pfDB.setItem('gen_alarms',JSON.stringify(a));}
  function renderAlarms(){var a=alarms();var el=document.getElementById('al-list');
    el.innerHTML=a.length?a.map(function(x,i){return '<div class="list-row"><b>'+genEsc(x.t)+'</b>'+
      '<button type="button" class="ghost-btn" data-al-del="'+i+'">删除</button></div>';}).join('')
      :'<p class="muted">还没有闹钟。</p>';}
  document.getElementById('al-add').addEventListener('click',function(){
    var v=document.getElementById('al-time').value;if(!v){genToast('先选个时间');return;}
    var a=alarms();if(a.some(function(x){return x.t===v;})){genToast('这个时间已经有了');return;}
    a.push({t:v});a.sort(function(x,y){return x.t<y.t?-1:1;});saveAlarms(a);renderAlarms();genToast('闹钟已加:'+v);});
  document.getElementById('al-list').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-al-del]');if(!b)return;var a=alarms();
    a.splice(+b.getAttribute('data-al-del'),1);saveAlarms(a);renderAlarms();});
  var rung={};
  function checkAlarms(n){var hhmm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
    alarms().forEach(function(a){var key=a.t+'@'+n.toDateString();
      if(a.t===hhmm&&!rung[key]){rung[key]=1;genRing('闹钟 '+a.t+' 时间到');}});}
  renderAlarms();tick();tmShow();
})();
</script>`;
