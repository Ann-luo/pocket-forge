export const WORKSHOP_RUNTIME = `
<div class="app workshop-app">
  <div data-requires="workshop-templates">
  <p class="muted">用模板造自己的小页,造好会出现在下方「我的作品」。不运行任何代码,安全放心。</p>
  <label>名字<input id="ws-name" maxlength="20" placeholder="比如:喝水打卡"></label>
  <label>类型<select id="ws-kind"><option value="note">便签页</option><option value="list">清单页(一行一项)</option><option value="counter">计数器</option><option value="link">链接页</option></select></label>
  <label>内容<textarea id="ws-body" rows="3" placeholder="写点什么…"></textarea></label>
  <button type="button" class="primary-btn" id="ws-add">造出来</button>
  </div>
  <div class="sub-title">我的作品</div><div id="ws-list"></div>
</div>
<script>
(function(){
  function works(){try{return JSON.parse(pfDB.getItem('gen_workshop')||'[]');}catch(e){return[];}}
  function save(a){pfDB.setItem('gen_workshop',JSON.stringify(a));}
  function render(){
    var a=works();var el=document.getElementById('ws-list');
    el.innerHTML=a.length?a.map(function(w,i){
      return '<div class="list-row"><span><b>'+genEsc(w.name)+'</b> <span class="muted">'+genEsc(w.kind)+'</span></span>'
        +'<span class="btn-row"><button type="button" class="ghost-btn" data-open-work="'+i+'">打开</button>'
        +'<button type="button" class="ghost-btn danger" data-del-work="'+i+'">删</button></span></div>'
        +'<div id="work-view-'+i+'"></div>';}).join('')
      :'<p class="muted">还没有作品,造一个吧。</p>';
  }
  document.getElementById('ws-add').addEventListener('click',function(){
    var name=document.getElementById('ws-name').value.trim();
    if(!name){genToast('先起个名字');return;}
    var a=works();a.unshift({name:name,kind:document.getElementById('ws-kind').value,
      body:document.getElementById('ws-body').value});save(a);render();genToast('已造好「'+name+'」');
  });
  document.getElementById('ws-list').addEventListener('click',function(ev){
    var o=ev.target.closest('[data-open-work]'),d=ev.target.closest('[data-del-work]');var a=works();
    if(d){if(!confirm('删除这个作品？'))return;a.splice(+d.getAttribute('data-del-work'),1);save(a);render();return;}
    if(o){var i=+o.getAttribute('data-open-work');var w=a[i];
      var view=document.getElementById('work-view-'+i);w.body=String(w.body||'');
      if(w.kind==='list')view.innerHTML=w.body.split('\\n').filter(Boolean).map(function(x){
        return '<label class="check-row"><input type="checkbox"> <span>'+genEsc(x)+'</span></label>';}).join('');
      else if(w.kind==='counter')view.innerHTML='<div class="counter-num" data-wcnt>0</div><div class="btn-row center"><button type="button" class="primary-btn" data-wplus>+1</button></div>';
      else if(w.kind==='link')view.innerHTML=/^https?:\\/\\//i.test(w.body.trim())
        ?'<a class="primary-btn link-btn" href="'+genEsc(w.body.trim())+'" target="_blank" rel="noopener">打开链接</a>'
        :'<p class="muted">链接不是 http/https,已拦截。</p>';
      else view.innerHTML='<p class="note-body">'+genEsc(w.body)+'</p>';
      var plus=view.querySelector('[data-wplus]');
      if(plus){
        var n=view.querySelector('[data-wcnt]');n.textContent=Number(w.count)||0;
        plus.onclick=function(){var list=works();list[i].count=(Number(list[i].count)||0)+1;save(list);n.textContent=list[i].count}
      }
      view.querySelectorAll('input[type=checkbox]').forEach(function(check,index){
        check.checked=!!(w.done&&w.done[index]);
        check.onchange=function(){var list=works();var done=list[i].done||[];done[index]=check.checked;list[i].done=done;save(list)}
      });
    }
  });
  render();
})();
</script>`;
