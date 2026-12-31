// Runtime desktop edits, isolated from design recipe and app data; original DOM nodes are reused.
export const deskEditCss=String.raw`
#pf-desk-editbar{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:3px var(--pad);padding:7px 10px;border:1px solid var(--tile-border);border-radius:12px;background:var(--surface);font-size:11px;flex-shrink:0}
#pf-desk-editbar[hidden],#pf-desk-sheet[hidden]{display:none!important}
#pf-desk-editbar button{border:0;background:var(--accent);color:var(--on-accent);padding:7px 12px;border-radius:9px;white-space:nowrap}
#home.pf-desk-editing .desk-page .tile{touch-action:none;outline:1px dashed var(--accent);outline-offset:1px;border-radius:12px;cursor:grab;-webkit-user-select:none;user-select:none}
#home .desk-page .tile{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#home .pf-drop-target{outline:2px solid var(--accent)!important;background:var(--tile)!important}
#home .pf-drag-source{opacity:.38}
.pf-drag-ghost{position:fixed!important;z-index:245!important;pointer-events:none!important;opacity:.88;transform:translate(-50%,-50%);background:var(--surface);border:1px solid var(--accent);border-radius:14px;padding:7px!important;box-shadow:0 7px 24px #0003;will-change:transform;display:flex;flex-direction:column;align-items:center}
.pf-folder-icon{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:3px;padding:6px}
.pf-folder-icon>span{display:grid;place-items:center;min-width:0;min-height:0;border-radius:6px;background:var(--surface)}
.pf-folder-icon svg{width:80%!important;height:80%!important;max-height:100%!important}
.pf-folder-icon img{width:100%;height:100%;object-fit:cover;border-radius:5px}
#pf-desk-sheet{position:fixed;inset:0;z-index:249;background:#0006;display:flex;align-items:flex-end;justify-content:center;padding:0}
#pf-desk-sheet .pf-sheet-body{width:min(100%,460px);max-height:82dvh;overflow:auto;background:var(--surface);color:var(--text);border-radius:22px 22px 0 0;padding:16px 16px max(20px,env(safe-area-inset-bottom));box-shadow:0 -8px 32px #0002}
#pf-desk-sheet h3{margin:0;font-size:19px}#pf-desk-sheet label{display:block;margin:10px 0;font-size:13px;color:var(--muted)}
#pf-desk-sheet input,#pf-desk-sheet select{width:100%;min-width:0;max-width:100%;min-height:41px;margin-top:4px;border:1px solid var(--tile-border);background:var(--wash);color:var(--text);border-radius:10px;padding:8px;font:inherit}
#pf-desk-sheet .btn-row{flex-wrap:wrap;gap:7px}
#pf-desk-sheet button{min-height:38px;overflow-wrap:anywhere}
#pf-desk-sheet .pf-folder-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}
#pf-desk-sheet .pf-folder-list .tile{width:100%;min-width:0}
#pf-desk-sheet .pf-folder-list .tile-img{width:52px;height:52px}
#pf-desk-sheet .pf-folder-list .tile-img svg{width:70%;height:70%}
#pf-desk-sheet .pf-folder-list .tile-label{white-space:normal;overflow-wrap:anywhere}
`;
export const deskEditScript=String.raw`
(function(){
 var home=document.getElementById('home'),host=home.querySelector('.desk-pages'),sections=Array.from(host.querySelectorAll('.desk-page')),grids=sections.map(p=>p.querySelector('.grid'));
 if(!grids.length)return;var nodes=new Map(),base=[],defaults=new Map(),folderNodes=new Map();
 grids.forEach(g=>{var row=[];Array.from(g.children).forEach(el=>{var id=el.dataset.open?'a:'+el.dataset.open:el.dataset.deskComponent?'c:'+el.dataset.deskComponent:null;if(!id)return;row.push(id);nodes.set(id,el);el.dataset.pfDeskKey=id;defaults.set(id,{label:el.querySelector('.tile-label')?.textContent||id,style:el.querySelector('.tile-img')?.getAttribute('style')||'',size:[...el.classList].find(c=>c.startsWith('size-'))||'size-s'})});base.push(row)});
 var key='gen_desktop_edit',signature=JSON.stringify([sections.map(p=>p.dataset.deskId),base]),state={signature:signature,pages:base.map(a=>a.slice()),folders:{},styles:{}},editing=false,seq=0;
 function safeName(s,f){return typeof s==='string'&&s.trim()?s.trim().slice(0,24):f}
 function own(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
 function normalize(v){
  if(!v||v.signature!==signature||!Array.isArray(v.pages)||v.pages.length!==base.length)return null;
  var folders={},styles={},used=new Set(),fused=new Set(),pages=v.pages.map(row=>Array.isArray(row)?row.filter(id=>typeof id==='string').slice(0,300):[]);
  for(var [id,rec] of Object.entries(v.folders||{})){
   if(!/^f:[a-z0-9_-]{1,60}$/i.test(id)||!rec||!Array.isArray(rec.items)||!pages.some(a=>a.includes(id)))continue;
   var items=rec.items.filter(x=>typeof x==='string'&&x.startsWith('a:')&&nodes.has(x)&&!fused.has(x));items=[...new Set(items)];if(!items.length)continue;items.forEach(x=>fused.add(x));folders[id]={name:safeName(rec.name,'文件夹'),items:items};
  }
  pages=pages.map(row=>row.filter(id=>{if(used.has(id)||(!nodes.has(id)&&!own(folders,id))||fused.has(id))return false;used.add(id);return true}));
  base.forEach((row,i)=>row.forEach(id=>{if(!used.has(id)&&!fused.has(id)){pages[i].push(id);used.add(id)}}));
  Object.entries(v.styles||{}).forEach(([id,s])=>{if(!nodes.has(id)||!id.startsWith('a:')||!s)return;styles[id]={name:safeName(s.name,defaults.get(id).label),shape:['circle','squircle','rounded','square'].includes(s.shape)?s.shape:'',color:/^#[0-9a-f]{6}$/i.test(s.color||'')?s.color:''}});
  return {signature:signature,pages:pages,folders:folders,styles:styles};
 }
 try{var old=normalize(JSON.parse(pfDB.getItem(key)||'null'));if(old)state=old}catch(e){}
 function save(){try{pfDB.setItem(key,JSON.stringify(state));return true}catch(e){genToast('桌面修改未保存，本地空间不足');return false}}
 function label(id){return state.folders[id]?.name||state.styles[id]?.name||defaults.get(id)?.label||'应用'}
 function span(id,section){var cols=Number(section.style.getPropertyValue('--cols'))||4,sz=defaults.get(id)?.size||'size-s';return id.startsWith('c:')?(sz==='size-s'?Math.max(1,Math.ceil(cols/2)):cols):sz==='size-xl'?cols:sz==='size-s'?1:Math.min(2,cols)}
 function styleApp(id,el){if(!id.startsWith('a:'))return;var d=defaults.get(id),s=state.styles[id]||{},im=el.querySelector('.tile-img'),tx=el.querySelector('.tile-label');if(tx)tx.textContent=label(id);el.setAttribute('aria-label','打开'+label(id));if(im){im.setAttribute('style',d.style);if(s.color)im.style.background=s.color;if(s.shape)im.style.borderRadius={circle:'50%',squircle:'32%',rounded:'18px',square:'6px'}[s.shape]}
   var app=el.dataset.open,head=document.getElementById('page-'+app)?.querySelector('.app-head-title h2');if(head)head.textContent=label(id);
   document.querySelectorAll('.dock-item[data-open]').forEach(x=>{if(x.dataset.open===app){var t=x.querySelector('span');if(t)t.textContent=label(id);x.setAttribute('aria-label','打开'+label(id))}});
 }
 function folderNode(id){var f=state.folders[id],el=folderNodes.get(id);if(!f)return null;if(!el){el=document.createElement('button');el.type='button';el.className='tile size-s pf-folder';el.dataset.pfDeskKey=id;el.innerHTML='<span class="tile-img pf-folder-icon"></span><span class="tile-label"></span>';folderNodes.set(id,el)}
  el.querySelector('.tile-label').textContent=f.name;el.setAttribute('aria-label','打开文件夹 '+f.name);var icons=el.querySelector('.pf-folder-icon');icons.replaceChildren();f.items.slice(0,4).forEach(k=>{var cell=document.createElement('span'),icon=nodes.get(k)?.querySelector('.tile-img>*');if(icon)cell.append(icon.cloneNode(true));icons.append(cell)});return el;
 }
 function render(){
   for(var [id,el] of nodes)if(id.startsWith('a:'))styleApp(id,el);
   grids.forEach((g,i)=>{var frag=document.createDocumentFragment();state.pages[i].forEach(id=>{var el=nodes.get(id)||folderNode(id);if(el){el.style.setProperty('--desk-span',span(id,sections[i]));frag.append(el)}});g.replaceChildren(frag);var empty=sections[i].querySelector('.desk-empty');if(!empty){empty=document.createElement('p');empty.className='desk-empty muted';empty.textContent='这一页暂时是空的';sections[i].append(empty)}empty.hidden=state.pages[i].length>0});
 }
 function locate(id){for(var i=0;i<state.pages.length;i++){var index=state.pages[i].indexOf(id);if(index>=0)return {page:i,index:index}}return null}
 function parentFolder(id){return Object.keys(state.folders).find(f=>state.folders[f].items.includes(id))}
 function remove(id){var l=locate(id);if(l){state.pages[l.page].splice(l.index,1);return}var fid=parentFolder(id);if(fid){var f=state.folders[fid];f.items=f.items.filter(x=>x!==id);if(!f.items.length){var fl=locate(fid);if(fl)state.pages[fl.page].splice(fl.index,1);delete state.folders[fid]}}}
 function activePage(){return window.pfDeskActivePage?pfDeskActivePage():0}
 function go(i){if(window.pfDeskPageGo)pfDeskPageGo(i,false);else sections[i]?.scrollIntoView({block:'nearest'})}
 function commit(){save();render()}
 function move(id,page,before){if(!nodes.has(id)&&!state.folders[id]||!grids[page])return;var l=locate(id);if(l&&l.page===page&&before===id)return;remove(id);var arr=state.pages[page],ix=before?arr.indexOf(before):-1;arr.splice(ix>=0?ix:arr.length,0,id);commit();go(page);genToast('已移动')}
 function merge(id,target){
   if(id===target||id.startsWith('c:')||target.startsWith('c:'))return;var l=locate(target);if(!l)return;var items=state.folders[id]?.items.slice()||[id];if(items.some(x=>!nodes.has(x)))return;
   remove(id);if(state.folders[id])delete state.folders[id];
   if(state.folders[target]){state.folders[target].items=[...new Set(state.folders[target].items.concat(items))]}
   else{var i=state.pages[l.page].indexOf(target);if(i<0)return;var f='f:'+Date.now().toString(36)+'-'+(++seq);state.folders[f]={name:'文件夹',items:[target,...items]};state.pages[l.page].splice(i,1,f)}
   commit();genToast('已合并到文件夹，可点文件夹重命名');
 }
 function ungroup(id){var l=locate(id),f=state.folders[id];if(!l||!f)return;state.pages[l.page].splice(l.index,1,...f.items);delete state.folders[id];commit();closeSheet();genToast('文件夹已拆分，应用和数据均保留')}
 var bar=document.createElement('div');bar.id='pf-desk-editbar';bar.hidden=true;bar.innerHTML='<span>编辑模式 · 拖动换位，拖到图标中心合并</span><button type="button" id="pf-desk-done">完成</button>';host.before(bar);
 var sheet=document.createElement('div');sheet.id='pf-desk-sheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','桌面编辑');sheet.innerHTML='<div class="pf-sheet-body"><div class="btn-row" style="justify-content:space-between"><h3 id="pf-sheet-title"></h3><button type="button" class="ghost-btn" id="pf-sheet-close">关闭</button></div><div id="pf-sheet-content"></div></div>';document.body.append(sheet);
 var content=sheet.querySelector('#pf-sheet-content'),title=sheet.querySelector('#pf-sheet-title');
 function closeSheet(){sheet.hidden=true;content.replaceChildren()}sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});sheet.querySelector('#pf-sheet-close').onclick=closeSheet;
 function row(){var d=document.createElement('div');d.className='btn-row';content.append(d);return d}
 function button(parent,t,fn,cls){var b=document.createElement('button');b.type='button';b.textContent=t;b.className=cls||'ghost-btn';b.onclick=fn;parent.append(b);return b}
 function field(text,el){var l=document.createElement('label');l.textContent=text;l.append(el);content.append(l);return el}
 function select(text,options,cur){var s=document.createElement('select');options.forEach(([v,n])=>s.add(new Option(n,v)));s.value=cur||'';return field(text,s)}
 function input(text,v){var el=document.createElement('input');el.value=v;el.maxLength=24;return field(text,el)}
 function edit(id){
   closeSheet();sheet.hidden=false;title.textContent=label(id);var f=state.folders[id],a=id.startsWith('a:'),loc=locate(id),parent=parentFolder(id),pg=loc?.page??locate(parent)?.page??activePage();
   if(a||f){var name=input('名称',label(id)),shape,col;
    if(a){var s=state.styles[id]||{};shape=select('图标形状',[['','原样'],['circle','圆形'],['squircle','圆角方'],['rounded','圆角'],['square','方形']],s.shape);col=document.createElement('input');col.placeholder='留空保持原色，或输入 #RRGGBB';col.value=s.color||'';field('图标颜色',col)}
    button(row(),'保存外观',()=>{var n=safeName(name.value,label(id));if(f)f.name=n;else state.styles[id]={name:n,shape:shape.value,color:/^#[0-9a-f]{6}$/i.test(col.value)?col.value:''};commit();closeSheet()},'primary-btn');
   }
   var to=select('移动到桌面页',sections.map((p,i)=>[String(i),(i+1)+' · '+p.dataset.deskName]),String(pg));
   var r=row();button(r,'移动到所选页',()=>{move(id,Number(to.value));closeSheet()});
   if(loc){button(r,'向前',()=>{var p=state.pages[loc.page];if(loc.index>0)move(id,loc.page,p[loc.index-1]);closeSheet()});button(r,'向后',()=>{var p=state.pages[loc.page];if(loc.index<p.length-1)move(id,loc.page,p[loc.index+2]);closeSheet()})}
   if(a||f){var targets=state.pages.flat().filter(x=>x!==id&&!x.startsWith('c:')&&x!==parent);if(targets.length){var target=select('与应用/文件夹合并',[['','请选择'],...targets.map(x=>[x,label(x)])],'');button(row(),'合并',()=>{if(target.value){merge(id,target.value);closeSheet()}})}
    if(f){button(row(),'查看文件夹',()=>openFolder(id));button(row(),'拆分文件夹',()=>{if(confirm('拆分文件夹？不会删除应用及数据。'))ungroup(id)},'ghost-btn danger')}
    if(parent)button(row(),'移出文件夹',()=>{move(id,pg);closeSheet()})
   }
 }
 function openFolder(id){var f=state.folders[id];if(!f)return;closeSheet();sheet.hidden=false;title.textContent=f.name;button(row(),'编辑文件夹',()=>{setEdit(true);edit(id)});var list=document.createElement('div');list.className='pf-folder-list';content.append(list);f.items.forEach(k=>{var copy=nodes.get(k).cloneNode(true);copy.removeAttribute('data-open');copy.onclick=()=>{closeSheet();setEdit(false);genOpen(k.slice(2))};list.append(copy);if(editing){copy.onclick=()=>edit(k)}})}
 function setEdit(on){editing=on;home.classList.toggle('pf-desk-editing',on);bar.hidden=!on;window.pfDeskEditActive=on;if(on&&window.pfDeskCancelSwipe)pfDeskCancelSwipe();if(!on)closeSheet()}
 bar.querySelector('button').onclick=()=>setEdit(false);
 // Normal clicks still open normal apps. A long press enters edit mode without opening the app.
 var pending=null,gesture=null,suppress=0,ghost=null,over=null,edgeTimer=0,edge=0;
 function clearPending(){if(pending){clearTimeout(pending.timer);pending=null}}
 function cleanup(){clearTimeout(edgeTimer);edge=0;edgeTimer=0;if(ghost){ghost.remove();ghost=null}if(over){over.classList.remove('pf-drop-target');over=null}if(gesture)gesture.el.classList.remove('pf-drag-source');gesture=null}
 function pick(e){var el=e.target.closest('.desk-page .tile[data-pf-desk-key]');return el&&host.contains(el)?el:null}
 host.addEventListener('contextmenu',e=>{if(pick(e)){e.preventDefault()}});
 host.addEventListener('pointerdown',function(e){
  if(!e.isPrimary||e.button>0)return;var el=pick(e);if(!el)return;var id=el.dataset.pfDeskKey;
  if(editing){e.stopPropagation();if(e.cancelable)e.preventDefault();gesture={id:id,el:el,x:e.clientX,y:e.clientY,pointer:e.pointerId,moved:false};try{el.setPointerCapture(e.pointerId)}catch(_){};return}
  clearPending();var p={el:el,id:id,x:e.clientX,y:e.clientY,pointer:e.pointerId,held:false};
  p.timer=setTimeout(()=>{if(pending!==p)return;p.held=true;setEdit(true);suppress=performance.now()+800;try{navigator.vibrate?.(15)}catch(_){}},500);pending=p
 },true);
 document.addEventListener('pointermove',function(e){
  if(pending&&pending.pointer===e.pointerId&&!pending.held&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>10)clearPending();
  if(!gesture||gesture.pointer!==e.pointerId)return;
  if(!gesture.moved&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<8)return;
  gesture.moved=true;if(e.cancelable)e.preventDefault();e.stopPropagation();
  if(!ghost){ghost=gesture.el.cloneNode(true);ghost.removeAttribute('data-open');ghost.removeAttribute('data-pf-desk-key');ghost.classList.add('pf-drag-ghost');ghost.style.width=Math.min(100,gesture.el.getBoundingClientRect().width)+'px';document.body.append(ghost);gesture.el.classList.add('pf-drag-source')}
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  var t=document.elementFromPoint(e.clientX,e.clientY)?.closest('.desk-page .tile[data-pf-desk-key]');if(t===gesture.el)t=null;if(over!==t){if(over)over.classList.remove('pf-drop-target');over=t;if(over)over.classList.add('pf-drop-target')}
  var direction=e.clientX<30?-1:e.clientX>innerWidth-30?1:0;
  if(direction!==edge){clearTimeout(edgeTimer);edge=direction;if(edge&&window.pfDeskPageGo){var d=edge;edgeTimer=setTimeout(()=>{if(gesture&&gesture.moved){go(Math.max(0,Math.min(sections.length-1,activePage()+d))) }},500)}}
 },true);
 document.addEventListener('pointerup',function(e){
   if(pending&&pending.pointer===e.pointerId){var p=pending;clearPending();if(p.held){suppress=performance.now()+420;e.preventDefault();e.stopPropagation();edit(p.id);return}}
   if(!gesture||gesture.pointer!==e.pointerId)return;
   var g=gesture,id=g.id,t=over,point=document.elementFromPoint(e.clientX,e.clientY),dest=point?.closest('.desk-page');cleanup();suppress=performance.now()+300;e.preventDefault();e.stopPropagation();
   if(!g.moved){if(state.folders[id])openFolder(id);else edit(id);return}
   if(t){var target=t.dataset.pfDeskKey,l=locate(target),b=t.getBoundingClientRect();if(!l)return;
     var center=e.clientX>b.left+b.width*.22&&e.clientX<b.right-b.width*.22&&e.clientY>b.top+b.height*.16&&e.clientY<b.bottom-b.height*.16;
     if(center&&!id.startsWith('c:')&&!target.startsWith('c:'))merge(id,target);
     else {var arr=state.pages[l.page];move(id,l.page,e.clientX>b.left+b.width/2?arr[l.index+1]:target)}}
   else if(dest)move(id,Number(dest.dataset.deskPage));else if(window.pfDeskPageGo)move(id,activePage())
 },true);
 document.addEventListener('pointercancel',function(e){if(pending&&pending.pointer===e.pointerId){var p=pending;clearPending();if(p.held){suppress=performance.now()+500;edit(p.id)}}if(gesture&&gesture.pointer===e.pointerId)cleanup()},true);
 host.addEventListener('click',function(e){var el=pick(e);if(!el)return;var id=el.dataset.pfDeskKey;if(performance.now()<suppress||editing||state.folders[id]){e.preventDefault();e.stopImmediatePropagation();if(performance.now()>=suppress){if(state.folders[id])openFolder(id);else edit(id)}}},true);
 window.pfDeskExport=function(){genDownload('桌面布局备份.json',{kind:'pocketforge-desktop',version:1,data:state})};
 window.pfDeskImport=function(input){var f=input.files?.[0];input.value='';if(!f)return;f.text().then(t=>{var j=JSON.parse(t),s=j.kind==='pocketforge-desktop'&&normalize(j.data);if(!s)throw Error('布局不匹配，请使用同一配方生成的手机');if(!confirm('恢复桌面布局？应用数据不受影响。'))return;state=s;commit();genToast('桌面布局已恢复')}).catch(e=>genToast('导入失败：'+e.message))};
 window.pfDeskExit=function(){setEdit(false);cleanup();clearPending()};
 render();
})();
`;
