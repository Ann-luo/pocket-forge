export const ALBUM_RUNTIME = String.raw`
<div class="app album-app">
  <div class="btn-row" data-requires="album-import">
    <label class="ghost-btn file-btn">导入照片<input type="file" accept="image/*" multiple hidden id="album-file"></label>
    <button class="ghost-btn" type="button" id="album-camera">拍照</button>
    <label class="ghost-btn file-btn">恢复相册包<input type="file" accept=".json,application/json" hidden id="album-import-pack"></label>
  </div>
  <div class="btn-row"><button class="ghost-btn" id="album-select">多选</button><button class="ghost-btn" id="album-backup">导出相册 JSON</button><button class="ghost-btn" id="album-html">导出相册网页</button></div>
  <p class="muted" id="album-status" role="status">照片仅保存在本机，建议定期导出。拍照不会自动写入系统相册。</p>
  <div id="album-selection" hidden class="btn-row"><button class="ghost-btn" id="album-all">全选</button><button class="ghost-btn" id="album-save-selected">下载选中</button><button class="ghost-btn danger" id="album-delete-selected">删除选中</button></div>
  <div id="album-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px"></div>
  <div id="album-pages" class="btn-row"></div>
  <div id="album-view"></div>
</div>
<script>
(function(){
  var $=id=>document.getElementById(id),selected=new Set(),selectMode=false,page=0,current=-1,busy=false;
  function photos(){var raw=pfDB.getItem('gen_album');if(raw===null)return [];var a=JSON.parse(raw);if(!Array.isArray(a)||a.some(p=>!pfImage(p)))throw Error('相册数据无法读取，请先备份');return a}
  function limit(){return Math.max(10,Math.min(2000,+genSetting('album-limit')||200))}
  function status(t){$('album-status').textContent=t;genToast(t)}
  function save(a){pfDB.setItem('gen_album',JSON.stringify(a))}
  function textFile(name,txt,mime){var p=window.parent,token=window.__pentBridgeToken||'';try{if(p!==window)token=p.__pentBridgeToken||token}catch(e){}
    if(window.PentNative&&PentNative.saveTextFile){if(!PentNative.saveTextFile(token,name,mime,txt))throw Error('系统保存失败');return}
    var url=URL.createObjectURL(new Blob([txt],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
  async function filePhoto(p,i){var name='PocketForge-'+Date.now()+'-'+i+'.'+(p.startsWith('data:image/jpeg')?'jpg':p.split('/')[1].split(';')[0]);var token=window.__pentBridgeToken||'';try{token=parent.__pentBridgeToken||token}catch(e){}
    if(window.PentNative?.saveAlbumImage){if(!PentNative.saveAlbumImage(token,name,p))throw Error('系统相册保存失败');return}
    var blob=await (await fetch(p)).blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
  function clearView(){current=-1;$('album-view').replaceChildren()}
  function render(){try{
    var a=photos(),pages=Math.max(1,Math.ceil(a.length/36));page=Math.max(0,Math.min(page,pages-1));
    $('album-grid').innerHTML=a.length?a.slice(page*36,page*36+36).map((p,k)=>{var i=k+page*36;return '<button type="button" data-photo="'+i+'" aria-label="照片 '+(i+1)+'" aria-pressed="'+selected.has(i)+'" style="position:relative;border:0;padding:0;background:transparent"><img loading="lazy" src="'+p+'" alt="照片 '+(i+1)+'" style="display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px">'+(selectMode?'<span style="position:absolute;right:5px;top:5px;background:var(--surface);color:var(--text);padding:4px 8px;border-radius:20px">'+(selected.has(i)?'✓':'○')+'</span>':'')+'</button>'}).join(''):'<p class="muted" style="grid-column:1/-1">还没有照片，试试拍照或导入。</p>';
    $('album-pages').innerHTML=pages>1?'<button class="ghost-btn" data-ap="-1" '+(page===0?'disabled':'')+'>上一页</button>'+ (page+1)+'/'+pages+'<button class="ghost-btn" data-ap="1" '+(page+1===pages?'disabled':'')+'>下一页</button>':'';
    $('album-selection').hidden=!selectMode;$('album-select').textContent=selectMode?'完成（'+selected.size+'）':'多选';
    if(!busy)$('album-status').textContent=a.length+' / '+limit()+' 张 · 仅本地保存，空间不足时不会删除旧照片。';
    if(current>=0&&current<a.length){var v=$('album-view');v.innerHTML='<img src="'+a[current]+'" alt="大图" style="width:100%;border-radius:16px;margin-top:12px"><div class="btn-row"><button class="ghost-btn" data-av="-1" '+(!current?'disabled':'')+'>上一张</button><span>'+ (current+1)+' / '+a.length+'</span><button class="ghost-btn" data-av="1" '+(current>=a.length-1?'disabled':'')+'>下一张</button></div><div class="btn-row"><button class="ghost-btn" id="album-save-one">下载此照片</button><button class="ghost-btn danger" id="album-del">删除此照片</button><button class="ghost-btn" id="album-close">关闭</button></div>'}
  }catch(e){status(e.message)}}
  async function exclusive(fn){if(busy){status('正在处理相册，请稍候');return}busy=true;try{await fn()}catch(e){status('未完成：'+e.message)}finally{busy=false}}
  function compress(file){return new Promise((resolve,reject)=>{if(file.size>20*1024*1024)return reject(Error('单张超过20MB'));var img=new Image(),url=URL.createObjectURL(file);
    img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('无法读取图片'))};img.onload=()=>{try{var sc=Math.min(1,1000/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.width*sc));cv.height=Math.max(1,Math.round(img.height*sc));var ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0,cv.width,cv.height);resolve(cv.toDataURL('image/jpeg',.72))}catch(e){reject(e)}finally{URL.revokeObjectURL(url)}};img.src=url})}
  async function addFiles(files,fromCamera){return exclusive(async()=>{var a=photos(),ok=0,skip=0,full=0;for(var f of files){if(a.length>=limit()){full++;continue}try{var p=await compress(f);if(!pfImage(p))throw Error('图片格式错误');var next=[p,...a];save(next);a=next;ok++}catch(e){skip++}}
    selected.clear();selectMode=false;page=0;clearView();render();status((fromCamera?'拍照':'导入')+'完成：成功 '+ok+' 张'+(skip?'，无效或空间不足 '+skip+' 张':'')+(full?'，已达上限 '+full+' 张':''));if(fromCamera&&ok&&typeof genOpen==='function')genOpen('album')})}
  window.pfAlbumCapture=files=>addFiles(files,true);window.pfRefreshAlbum=()=>{clearView();render()};
  $('album-file').onchange=e=>{var f=Array.from(e.target.files||[]);e.target.value='';addFiles(f,false)};
  $('album-camera').onclick=()=>{if(document.getElementById('page-camera'))genOpen('camera');else{var i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.onchange=()=>addFiles(Array.from(i.files||[]),true);i.click()}};
  $('album-grid').onclick=e=>{var b=e.target.closest('[data-photo]');if(!b||busy)return;var i=+b.dataset.photo;if(selectMode){selected.has(i)?selected.delete(i):selected.add(i);render()}else{current=i;render();$('album-view').scrollIntoView({block:'nearest'})}};
  var timer=null; $('album-grid').addEventListener('pointerdown',e=>{var b=e.target.closest('[data-photo]');if(b&&!busy)timer=setTimeout(()=>{selectMode=true;selected.add(+b.dataset.photo);clearView();render();timer=null},500)});
  ['pointerup','pointercancel','pointermove'].forEach(n=>$('album-grid').addEventListener(n,()=>clearTimeout(timer)));
  $('album-pages').onclick=e=>{var b=e.target.closest('[data-ap]');if(b){page+=+b.dataset.ap;render()}};
  $('album-select').onclick=()=>{if(busy)return;selectMode=!selectMode;selected.clear();clearView();render()};
  $('album-all').onclick=()=>{if(busy)return;selected=new Set(photos().map((p,i)=>i));render()};
  function del(ids){if(!ids.size||!confirm('删除选中的 '+ids.size+' 张照片？'))return;exclusive(async()=>{save(photos().filter((p,i)=>!ids.has(i)));selected.clear();clearView();render();status('已删除 '+ids.size+' 张照片')})}
  $('album-delete-selected').onclick=()=>del(new Set(selected));
  $('album-save-selected').onclick=()=>exclusive(async()=>{var a=photos(),ok=0;for(var i of selected){if(a[i])try{await filePhoto(a[i],i);ok++}catch(e){}}status('已提交下载 '+ok+' / '+selected.size+' 张；浏览器可能要求允许多文件下载')});
  $('album-view').onclick=e=>{var b=e.target.closest('button');if(!b||busy)return;if(b.dataset.av){current+=+b.dataset.av;render()}else if(b.id==='album-close')clearView();else if(b.id==='album-del')del(new Set([current]));else if(b.id==='album-save-one')exclusive(async()=>{await filePhoto(photos()[current],current);status('已提交照片下载')})};
  $('album-backup').onclick=()=>exclusive(async()=>{var a=photos();textFile('掌间造物-相册.json',JSON.stringify({kind:'pocketforge-album',version:1,checksum:genChecksum(JSON.stringify(a)),photos:a}),'application/json');status('已导出 '+a.length+' 张照片的相册包')});
  $('album-html').onclick=()=>exclusive(async()=>{var a=photos();textFile('掌间造物-相册.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>私人相册</title><h1>私人相册 · '+a.length+' 张</h1>'+a.map((p,i)=>'<p><a download="photo-'+(i+1)+'.'+(p.startsWith('data:image/jpeg')?'jpg':p.split('/')[1].split(';')[0])+'" href="'+p+'"><img loading="lazy" style="width:240px;max-width:100%" src="'+p+'"></a></p>').join(''),'text/html');status('已导出可独立查看的相册网页')});
  $('album-import-pack').onchange=e=>{var f=e.target.files[0];e.target.value='';if(!f)return;exclusive(async()=>{if(f.size>32*1024*1024)throw Error('相册包超过32MB');var raw=JSON.parse(await f.text());var incoming=raw.kind==='pocketforge-album'&&raw.version===1?raw.photos:raw.idb?.pent_photos?.map(p=>p.d);if(!Array.isArray(incoming)||incoming.some(p=>!pfImage(p)))throw Error('相册包格式错误');if(raw.kind==='pocketforge-album'&&raw.checksum&&raw.checksum!==genChecksum(JSON.stringify(incoming)))throw Error('相册包校验失败');var a=photos(),unique=[...new Set(incoming)].filter(p=>!a.includes(p));if(a.length+unique.length>limit())throw Error('导入会超过相册上限，请先调整上限');if(!unique.length)return status('没有新增照片');if(!confirm('合并 '+unique.length+' 张新照片？保留原有照片。'))return;save(unique.concat(a));selected.clear();clearView();page=0;render();status('已恢复 '+unique.length+' 张照片')})};render()
})();
</script>`;
export const CAMERA_RUNTIME = String.raw`
<div class="app"><div class="memo-card"><h3>随手拍 · 本地相机</h3><p class="muted">打开设备相机拍照，确认后写入这台小手机相册；浏览器不支持拍照时可能显示系统文件选择器。</p>
<label class="primary-btn file-btn">打开相机<input id="camera-shot" type="file" accept="image/*" capture="environment" hidden></label>
<button class="ghost-btn" type="button" data-open="album">查看相册</button></div></div>
<script>document.getElementById('camera-shot').onchange=function(e){var f=Array.from(e.target.files||[]);e.target.value='';if(f.length&&window.pfAlbumCapture)pfAlbumCapture(f)};</script>`;
