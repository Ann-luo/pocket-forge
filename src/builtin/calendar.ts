export const CALENDAR_RUNTIME = `
<div class="app cal-app">
  <div class="cal-head"><button type="button" class="ghost-btn" id="cal-prev" aria-label="上个月">‹</button>
  <div id="cal-title" class="cal-title"></div>
  <button type="button" class="ghost-btn" id="cal-next" aria-label="下个月">›</button>
  <button type="button" class="chip-btn" id="cal-today">今天</button></div>
  <div class="cal-week"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
  <div id="cal-grid" class="cal-grid"></div>
  <div class="sub-title" id="cal-sel-label">选一天写备注</div>
  <textarea id="cal-note" rows="3" placeholder="这一天有什么事?"></textarea>
  <div class="btn-row"><button type="button" class="primary-btn" id="cal-save">保存备注</button>
  <button type="button" class="ghost-btn" id="cal-del">删除备注</button></div>
</div>
<script>
(function(){
  var now=new Date(),viewY=now.getFullYear(),viewM=now.getMonth(),sel=null;
  function notes(){try{var a=JSON.parse(pfDB.getItem('gen_calendar_notes')||'{}');
    return a&&typeof a==='object'&&!Array.isArray(a)?a:{};}catch(e){return{};}}
  function key(y,m,d){return y+'-'+(m+1)+'-'+d;}
  function render(){
    document.getElementById('cal-title').textContent=viewY+'年'+(viewM+1)+'月';
    var first=new Date(viewY,viewM,1);var start=(first.getDay()+6)%7;
    var days=new Date(viewY,viewM+1,0).getDate();var ns=notes();var html='';
    for(var i=0;i<start;i++)html+='<span></span>';
    for(var d=1;d<=days;d++){var k=key(viewY,viewM,d);
      var cls='cal-day'+(k===key(now.getFullYear(),now.getMonth(),now.getDate())?' today':'')+(k===sel?' sel':'');
      html+='<button type="button" class="'+cls+'" data-day="'+d+'">'+d+(ns[k]?'<i class="cal-dot"></i>':'')+'</button>';}
    document.getElementById('cal-grid').innerHTML=html;
    document.getElementById('cal-sel-label').textContent=sel?sel+' 的备注':'选一天写备注';
    document.getElementById('cal-note').value=sel?(notes()[sel]||''):'';
  }
  document.getElementById('cal-grid').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-day]');if(!b)return;
    sel=key(viewY,viewM,+b.getAttribute('data-day'));render();});
  document.getElementById('cal-prev').addEventListener('click',function(){viewM--;if(viewM<0){viewM=11;viewY--;}render();});
  document.getElementById('cal-next').addEventListener('click',function(){viewM++;if(viewM>11){viewM=0;viewY++;}render();});
  document.getElementById('cal-today').addEventListener('click',function(){
    viewY=now.getFullYear();viewM=now.getMonth();sel=key(viewY,viewM,now.getDate());render();});
  document.getElementById('cal-save').addEventListener('click',function(){
    if(!sel){genToast('先选一天');return;}
    var ns=notes();var v=document.getElementById('cal-note').value.trim();
    if(v)ns[sel]=v;else delete ns[sel];
    pfDB.setItem('gen_calendar_notes',JSON.stringify(ns));render();genToast('备注已保存');});
  document.getElementById('cal-del').addEventListener('click',function(){
    if(!sel)return;var ns=notes();delete ns[sel];
    pfDB.setItem('gen_calendar_notes',JSON.stringify(ns));render();});
  sel=key(viewY,viewM,now.getDate());render();
})();
</script>`;
