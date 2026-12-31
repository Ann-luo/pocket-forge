export const ALBUM_RUNTIME = `
<div class="app album-app">
  <div data-requires="album-import">
  <label class="ghost-btn" style="display:inline-flex;align-items:center">导入照片<input type="file" accept="image/*" multiple hidden id="album-file"></label>
  <p class="muted">照片压缩后只存这台小手机本地。</p>
  </div>
  <div id="album-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px"></div>
  <div id="album-view"></div>
</div>
<script>
(function(){
  function photos(){try{return JSON.parse(pfDB.getItem('gen_album')||'[]');}catch(e){return[];}}
  function save(a){try{pfDB.setItem('gen_album',JSON.stringify(a));}catch(e){genToast('本地空间不够,先删几张');}}
  function render(){
    var a=photos();var el=document.getElementById('album-grid');
    el.innerHTML=a.length?a.map(function(p,i){
      return '<button type="button" data-photo="'+i+'" style="border:0;padding:0;background:transparent"><img src="'+pfImage(p)+'" alt="照片" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px"></button>';}).join('')
      :'<p class="muted">还没有照片。</p>';
  }
  document.getElementById('album-grid').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-photo]');if(!b)return;
    var i=+b.getAttribute('data-photo');var a=photos();
    document.getElementById('album-view').innerHTML='<img src="'+pfImage(a[i])+'" alt="大图" style="width:100%;border-radius:16px;margin-top:12px">'
      +'<div class="btn-row"><button type="button" class="ghost-btn danger" id="album-del">删除这张</button></div>';
    document.getElementById('album-del').addEventListener('click',function(){
      a.splice(i,1);save(a);document.getElementById('album-view').innerHTML='';render();});
  });
  document.getElementById('album-file').addEventListener('change',function(ev){
    var files=[].slice.call(ev.target.files||[]);var limit=(window.genSetting&&window.genSetting('album-limit'))||200;
    files.forEach(function(f){
      var img=new Image();var url=URL.createObjectURL(f);
      img.onload=function(){
        var scale=Math.min(1,900/Math.max(img.width,img.height));
        var cv=document.createElement('canvas');
        cv.width=Math.round(img.width*scale);cv.height=Math.round(img.height*scale);
        cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
        URL.revokeObjectURL(url);
        var a=photos();a.unshift(cv.toDataURL('image/jpeg',0.82));save(a.slice(0,limit));render();
      };
      img.src=url;
    });
  });
  render();
})();
</script>`;
