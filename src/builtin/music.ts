export const MUSIC_RUNTIME = `
<div class="app music-app">
  <div class="btn-row"><label class="ghost-btn" style="display:inline-flex;align-items:center">导入音乐<input type="file" accept="audio/*,video/mp4" hidden id="music-file"></label>
  <input id="music-url" placeholder="或粘贴 MP3/MP4 直链"><button type="button" class="primary-btn" id="music-add">添加</button></div>
  <p class="muted">酷狗/抖音/汽水等平台链接无官方内嵌播放器,添加后会标注跳转播放。</p>
  <div id="music-list"></div>
  <div id="music-player"></div>
  <div id="music-listen"></div>
</div>
<script>
(function(){
  var feats=window.__GEN_FEATURES__||[];
  function tracks(){try{return JSON.parse(pfDB.getItem('gen_music')||'[]');}catch(e){return[];}}
  function save(a){pfDB.setItem('gen_music',JSON.stringify(a.slice(0,100)));}
  function isJump(u){return /kugou|kuwo|douyin|qishui|music\\.163|y\\.qq\\.com/i.test(u||'');}
  function render(){
    var a=tracks();var el=document.getElementById('music-list');
    el.innerHTML=a.length?a.map(function(t,i){
      return '<div class="list-row"><span>'+genEsc(t.name)+(t.jump?' <span class="muted">跳转播放</span>':'')+'</span><span class="btn-row">'
        +(t.jump&&/^https?:/i.test(t.url)?'<a class="ghost-btn link-btn" href="'+genEsc(t.url)+'" target="_blank" rel="noopener">去原平台听</a>'
                 :'<button type="button" class="ghost-btn" data-play="'+i+'">播放</button>')
        +'<button type="button" class="ghost-btn danger" data-del="'+i+'">删</button></span></div>';}).join('')
      :'<div class="empty-state"><div class="empty-icon">🎵</div><p>导入一首歌,或粘贴直链。</p></div>';
  }
  function listen(name){
    if(feats.indexOf('music-listen')<0)return;
    var box=document.getElementById('music-listen');
    var api=window.genSetting&&window.genSetting('music-listen-api');
    var local='🎧 一起听:「'+name+'」不错,陪你听完这一首。';
    box.innerHTML='<p class="muted">'+genEsc(local)+'</p>';
    if(api&&window.__GEN_AI__&&window.genAiReady&&window.genAiReady()){
      window.genAiCall([{role:'user',content:'我们正在一起听《'+name+'》,用一句话陪听点评,不要假装听到了具体歌词。'}],120)
        .then(function(t){box.innerHTML='<p class="muted">🎧 '+genEsc(t)+'</p>';})
        .catch(function(){});
    }
  }
  document.getElementById('music-list').addEventListener('click',function(ev){
    var p=ev.target.closest('[data-play]'),d=ev.target.closest('[data-del]');
    var a=tracks();
    if(d){a.splice(+d.getAttribute('data-del'),1);save(a);render();return;}
    if(p){var t=a[+p.getAttribute('data-play')];if(!t)return;
      var isVideo=/\\.mp4(\\?|$)/i.test(t.url||t.name);
      document.getElementById('music-player').innerHTML=isVideo
        ?'<video controls autoplay style="width:100%;border-radius:14px" src="'+genEsc(t.url)+'"></video>'
        :'<audio controls autoplay style="width:100%" src="'+genEsc(t.url)+'"></audio>';
      listen(t.name);}
  });
  document.getElementById('music-add').addEventListener('click',function(){
    var u=document.getElementById('music-url').value.trim();
    if(!/^https?:\\/\\//i.test(u)){genToast('请粘贴 http/https 链接');return;}
    var a=tracks();a.unshift({name:decodeURIComponent(u.split('/').pop()||'在线音乐').slice(0,60),url:u,jump:isJump(u)});
    save(a);document.getElementById('music-url').value='';render();
    genToast(isJump(u)?'已添加:该平台需跳转播放':'已添加,可直接播放');
  });
  document.getElementById('music-file').addEventListener('change',function(ev){
    var f=ev.target.files&&ev.target.files[0];if(!f)return;
    var a=tracks();a.unshift({name:f.name,url:URL.createObjectURL(f),jump:false,local:true});
    save(a.filter(function(t){return !t.local;}));render();
    document.getElementById('music-player').innerHTML=/mp4/i.test(f.type)
      ?'<video controls autoplay style="width:100%;border-radius:14px" src="'+a[0].url+'"></video>'
      :'<audio controls autoplay style="width:100%" src="'+a[0].url+'"></audio>';
    listen(f.name);genToast('本地文件直接播放(不存进备份)');
  });
  render();
})();
</script>`;
