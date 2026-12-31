export const MEMO_RUNTIME = `
<div class="app memo-app">
  <div class="btn-row"><input id="memo-search" placeholder="搜备忘…" aria-label="搜备忘">
  <button type="button" class="primary-btn" id="memo-new">新建</button></div>
  <div id="memo-editor" hidden>
    <input id="memo-title" placeholder="标题" maxlength="60">
    <textarea id="memo-body" rows="6" placeholder="写点什么…"></textarea>
    <div class="btn-row"><button type="button" class="primary-btn" id="memo-save">保存</button>
    <button type="button" class="ghost-btn" id="memo-cancel">取消</button></div>
  </div>
  <div id="memo-list"></div>
</div>
<script>
(function(){
  var editingId=null;
  function all(){
    try{var a=JSON.parse(pfDB.getItem('gen_memos')||'null');
      if(Array.isArray(a))return a;
      var old=pfDB.getItem('gen_memo');
      if(old){var seed=[{id:'m-old',t:'旧备忘',b:old,pin:false,ts:0}];
        pfDB.setItem('gen_memos',JSON.stringify(seed));return seed;}
      return[];}catch(e){return[];}}
  function save(a){pfDB.setItem('gen_memos',JSON.stringify(a));}
  function render(){
    var q=document.getElementById('memo-search').value.trim();
    var a=all().slice().sort(function(x,y){return (genSetting('memo-sort')==='new'?0:(y.pin?1:0)-(x.pin?1:0))||(y.ts||0)-(x.ts||0);});
    if(q)a=a.filter(function(m){return (m.t+m.b).indexOf(q)>=0;});
    document.getElementById('memo-list').innerHTML=a.length?a.map(function(m){
      return '<div class="memo-card"><div class="memo-card-head"><b>'+(m.pin?'📌 ':'')+genEsc(m.t||'无标题')+'</b>'+
      '<span><button type="button" class="ghost-btn" data-memo-pin="'+genEsc(m.id)+'">'+(m.pin?'取消置顶':'置顶')+'</button>'+
      '<button type="button" class="ghost-btn" data-memo-edit="'+genEsc(m.id)+'">编辑</button>'+
      '<button type="button" class="ghost-btn danger" data-memo-del="'+genEsc(m.id)+'">删除</button></span></div>'+
      '<p>'+genEsc(m.b)+'</p></div>';}).join('')
      :'<div class="empty-state"><div class="empty-icon">📝</div><p>还没有备忘,点「新建」写一条。</p></div>';
  }
  function openEditor(m){editingId=m?m.id:null;
    document.getElementById('memo-title').value=m?m.t:'';
    document.getElementById('memo-body').value=m?m.b:'';
    document.getElementById('memo-editor').hidden=false;}
  document.getElementById('memo-new').addEventListener('click',function(){openEditor(null);});
  document.getElementById('memo-cancel').addEventListener('click',function(){
    document.getElementById('memo-editor').hidden=true;editingId=null;});
  document.getElementById('memo-save').addEventListener('click',function(){
    var t=document.getElementById('memo-title').value.trim();
    var b=document.getElementById('memo-body').value.trim();
    if(!t&&!b){genToast('写点什么再保存');return;}
    var a=all();
    if(editingId){a=a.map(function(m){return m.id===editingId?{id:m.id,t:t,b:b,pin:m.pin,ts:Date.now()}:m;});}
    else a.unshift({id:'m'+Date.now(),t:t,b:b,pin:false,ts:Date.now()});
    save(a);document.getElementById('memo-editor').hidden=true;editingId=null;render();genToast('备忘已保存');});
  document.getElementById('memo-search').addEventListener('input',render);
  document.getElementById('memo-list').addEventListener('click',function(ev){
    var pin=ev.target.closest('[data-memo-pin]'),edit=ev.target.closest('[data-memo-edit]'),del=ev.target.closest('[data-memo-del]');
    var a=all();
    if(pin){a=a.map(function(m){return m.id===pin.getAttribute('data-memo-pin')?Object.assign({},m,{pin:!m.pin}):m;});save(a);render();}
    else if(edit){openEditor(a.find(function(m){return m.id===edit.getAttribute('data-memo-edit');}));}
    else if(del){save(a.filter(function(m){return m.id!==del.getAttribute('data-memo-del');}));render();}
  });
  render();
})();
</script>`;
