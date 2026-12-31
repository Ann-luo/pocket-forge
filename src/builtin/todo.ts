export const TODO_RUNTIME = `
<div class="app todo-app">
  <div class="btn-row"><input id="todo-input" placeholder="加一件要做的事…" aria-label="新待办">
  <button type="button" class="primary-btn" id="todo-add">添加</button></div>
  <div id="todo-count" class="muted"></div>
  <div id="todo-list"></div>
  <div class="btn-row"><button type="button" class="ghost-btn" id="todo-clear-done">清掉已完成</button></div>
</div>
<script>
(function(){
  function all(){try{var a=JSON.parse(topicDB.getItem('gen_todos')||'[]');
    return Array.isArray(a)?a:[];}catch(e){return[];}}
  function save(a){topicDB.setItem('gen_todos',JSON.stringify(a));}
  function render(){
    var a=all();var left=a.filter(function(t){return !t.done;}).length;
    document.getElementById('todo-count').textContent=a.length?('还剩 '+left+' 件没做'):'';
    document.getElementById('todo-list').innerHTML=a.length?a.map(function(t){
      return '<div class="list-row"><label class="check-row" style="border:0;padding:0;flex:1">'+
      '<input type="checkbox" data-todo-toggle="'+genEsc(t.id)+'"'+(t.done?' checked':'')+'>'+
      '<span'+(t.done?' style="text-decoration:line-through;opacity:.55"':'')+'>'+genEsc(t.text)+'</span></label>'+
      '<button type="button" class="ghost-btn danger" data-todo-del="'+genEsc(t.id)+'">删除</button></div>';}).join('')
      :'<div class="empty-state"><div class="empty-icon">✅</div><p>没有待办,清清爽爽。</p></div>';
  }
  document.getElementById('todo-add').addEventListener('click',function(){
    var inp=document.getElementById('todo-input');var t=inp.value.trim();
    if(!t){genToast('先写点什么');return;}
    var a=all();a.unshift({id:'todo'+Date.now(),text:t.slice(0,120),done:false,ts:Date.now()});
    save(a);inp.value='';render();});
  document.getElementById('todo-list').addEventListener('click',function(ev){
    var del=ev.target.closest('[data-todo-del]');if(!del)return;
    save(all().filter(function(t){return t.id!==del.getAttribute('data-todo-del');}));render();});
  document.getElementById('todo-list').addEventListener('change',function(ev){
    var tg=ev.target.closest('[data-todo-toggle]');if(!tg)return;
    save(all().map(function(t){return t.id===tg.getAttribute('data-todo-toggle')?
      Object.assign({},t,{done:tg.checked}):t;}));render();});
  document.getElementById('todo-clear-done').addEventListener('click',function(){
    save(all().filter(function(t){return !t.done;}));render();genToast('已清掉完成的');});
  render();
})();
</script>`;
