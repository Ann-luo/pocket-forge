export const FORUM_RUNTIME = `
<div class="app forum-app">
  <div data-requires="forum-post">
  <label>标题<input id="forum-title" maxlength="60" placeholder="想聊点什么"></label>
  <label>内容<textarea id="forum-body" rows="3" placeholder="写下你的帖子"></textarea></label>
  <button type="button" class="primary-btn" id="forum-post">发帖</button>
  </div>
  <div id="forum-list" style="margin-top:14px"></div>
</div>
<script>
(function(){
  var writable=__GEN_FEATURES__.includes('forum-post');
  function posts(){try{return JSON.parse(pfDB.getItem('gen_forum')||'[]');}catch(e){return[];}}
  function save(a){pfDB.setItem('gen_forum',JSON.stringify(a));}
  function render(){
    var a=posts();var el=document.getElementById('forum-list');
    el.innerHTML=a.length?a.map(function(p,i){
      return '<div class="memo-card"><b>'+genEsc(p.title)+'</b> <span class="muted">'+genEsc(p.author)+'</span>'
        +'<p>'+genEsc(p.body)+'</p>'
        +(p.replies||[]).map(function(r){return '<p class="muted">↳ '+genEsc(r)+'</p>';}).join('')
        +(writable?'<div class="btn-row"><input data-reply-in="'+i+'" placeholder="回复一句"><button type="button" class="ghost-btn" data-reply="'+i+'">回复</button>'
        +'<button type="button" class="ghost-btn danger" data-delpost="'+i+'">删帖</button></div>':'')+'</div>';}).join('')
      :'<div class="empty-state"><div class="empty-icon">💬</div><p>还没有帖子。</p></div>';
  }
  document.getElementById('forum-post').addEventListener('click',function(){
    var t=document.getElementById('forum-title').value.trim();
    var b=document.getElementById('forum-body').value.trim();
    if(!t||!b){genToast('标题和内容都要写');return;}
    var anon=window.genSetting&&window.genSetting('forum-anon');
    var a=posts();a.unshift({title:t,body:b,author:anon?'匿名':'我',replies:[]});save(a);
    document.getElementById('forum-title').value='';document.getElementById('forum-body').value='';render();
  });
  document.getElementById('forum-list').addEventListener('click',function(ev){
    var r=ev.target.closest('[data-reply]'),d=ev.target.closest('[data-delpost]');var a=posts();
    if(d){a.splice(+d.getAttribute('data-delpost'),1);save(a);render();return;}
    if(r){var i=+r.getAttribute('data-reply');
      var inp=document.querySelector('[data-reply-in="'+i+'"]');
      if(!inp.value.trim())return;
      a[i].replies=a[i].replies||[];a[i].replies.push(inp.value.trim());save(a);render();}
  });
  render();
})();
</script>`;
