// View adapters for the offline phone. Do not feed private content into the recipe.
import {iconSvg} from '../icons';
declare const pfDB: Storage,topicDB:Storage;
declare function pfKey(k:string):string;
declare function genToast(message:string):void;
const byId=(id:string)=>document.getElementById(id);
type Counter={key:string,topic?:boolean,title:string,unit:string};
const counters:Record<string,Counter>={
  memo:{key:'gen_memos',title:'灵感手帐',unit:'篇备忘'},
  todo:{key:'gen_todos',topic:true,title:'待办进度',unit:'项已完成'},
  'worldbook-app':{key:'gen_worldbook',topic:true,title:'设定集',unit:'条设定'},
  mood:{key:'gen_app_mood',topic:true,title:'心情轨迹',unit:'次记录'},
  music:{key:'gen_music',title:'私人唱片架',unit:'首收藏'},
  forum:{key:'gen_forum',title:'话题广场',unit:'篇帖子'},
  album:{key:'gen_album',title:'光影收藏',unit:'张照片'},
  calendar:{key:'gen_calendar_notes',title:'日程手帐',unit:'个标记日'},
  workshop:{key:'gen_workshop',title:'创作空间',unit:'份作品'}
};
function read(store:Storage,k:string){
  try{return JSON.parse(store.getItem(k)||'null')}catch{return null}
}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,text=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;
}
function decorate(el:HTMLElement){
  const image=document.querySelector<HTMLImageElement>('#home .hero-art img');
  if(image){const art=node('img','pf-art');art.alt='';art.src=image.src;el.append(art)}
  else{const glyph=node('span','pf-art pf-alt');glyph.innerHTML=iconSvg('sparkle',48);el.append(glyph)}
}
function buildCounter(page:HTMLElement,spec:Counter){
  const panel=node('div','pf-scene');
  const label=node('div','pf-label',spec.title);
  const value=node('strong','pf-value');
  panel.append(label,value);decorate(panel);
  page.querySelector('.app-head')?.after(panel);
  return value;
}
function refresh(id:string){
  const spec=counters[id];
  const page=byId('page-'+id);
  if(!page||!spec)return;
  const symbol=page.querySelector('.app-head-icon svg');
  if(symbol)page.querySelectorAll('.empty-icon').forEach(x=>x.replaceChildren(symbol.cloneNode(true)));
  const value=page.querySelector('.pf-value')||buildCounter(page,spec);
  const data=read(spec.topic?topicDB:pfDB,spec.key);
  const items:{done?:boolean}[]=Array.isArray(data)?data:Array.isArray(data?.data)?data.data:[];
  const count=id==='calendar'?Object.keys(data||{}).length:items.length;
  const done=id==='todo'?items.filter(x=>x?.done).length:0;
  value.textContent=(id==='todo'?done+' / ':'')+count+' '+spec.unit;
  if(id==='todo')value.parentElement?.style.setProperty('--done',(count?done/count*100:0)+'%');
}
function mountProfile(page:HTMLElement){
  const profile=node('details','pf-profile');
  const summary=node('summary','pf-scene'),name=node('strong','pf-user'),bio=node('div','pf-bio'),stats=node('div','pf-stats');
  summary.append(name,bio,stats);decorate(summary);
  const editor=node('form','pf-profile-edit');
  editor.innerHTML='<label>我的昵称<input maxlength="28" name="nickname" placeholder="我"></label><label>个性签名<input maxlength="80" name="signature" placeholder="想记住的一句话"></label><small>仅存本机，随私人备份迁移。聊天不会自动发送这两项。</small><div class="btn-row"><button type="submit" class="primary-btn">保存名片</button><button type="button" class="ghost-btn">取消</button></div>';
  const inputs=editor.querySelectorAll('input');
  function reset(){
    const data=read(pfDB,'gen_card');
    inputs[0].value=typeof data?.name==='string'?data.name:'';
    inputs[1].value=typeof data?.signature==='string'?data.signature:'';
    name.textContent=inputs[0].value||'我的名片';
    bio.textContent=inputs[1].value||'点这里编辑昵称和签名';
  }
  editor.onsubmit=e=>{
    e.preventDefault();
    const data={name:inputs[0].value.trim().slice(0,28),signature:inputs[1].value.trim().slice(0,80)};
    try{pfDB.setItem('gen_card',JSON.stringify(data))}
    catch{genToast('保存失败，请检查存储空间');return}
    reset();profile.open=false;genToast('已保存名片');
  };
  editor.querySelector<HTMLButtonElement>('[type=button]')!.onclick=()=>{reset();profile.open=false};
  reset();profile.append(summary,editor);(byId('pf-settings-rescue')||page.querySelector('.app-head'))?.after(profile);
  return ()=>{
    if(!profile.open)reset();
    const a=byId('chatlog')?read(topicDB,'gen_chat'):null;
    const t=new Date(a?.[0]?.time),now=new Date();
    const day=(d:Date)=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
    const days=1+(day(now)-day(t))/86400000;
    stats.textContent=Array.isArray(a)&&a.length?
      ((days>0&&days<100000?'相识第 '+days+' 天   ·   ':'')+'当前话题 '+a.length+' 条消息'):'本机资料   ·   可编辑';
  };
}
let active='',profileUpdate:(()=>void)|undefined;
export function enter(id:string){
  active=id;
  if(id==='settings')profileUpdate?.();
  if(Object.hasOwnProperty.call(counters,id))refresh(id);
}
export function leave(){active=''}
let queued=false;
export function changed(k:string){
  const spec=counters[active];
  if(!spec||queued||k!==(spec.topic?pfKey(spec.key):spec.key))return;
  queued=true;
  queueMicrotask(()=>{queued=false;if(active&&counters[active])refresh(active)});
}
export function install(){
  const settings=byId('page-settings');
  if(settings)profileUpdate=mountProfile(settings);
  const chat=byId('chatlog');if(!chat)return;
  const head=byId('page-chat-core')!.querySelector<HTMLElement>('.app-head')!;
  const title=head.querySelector('.app-head-title')!;
  const avatar=byId('chat-avatar')!, name=byId('chat-name')!,sign=byId('chat-sign')!;
  title.before(avatar);title.querySelector('h2')!.replaceChildren(name);
  title.querySelector('small')!.replaceChildren(sign);
  const topic=document.querySelector('.chat-head-main small');if(topic)title.append(topic);
  head.append(byId('chat-clear')!);
  const art=node('div','pf-chat-art');decorate(art);
  const empty=()=>chat.querySelector('.empty-icon')?.replaceChildren(art);
  empty();new MutationObserver(empty).observe(chat,{childList:true});
  const mic=byId('chat-voice-btn')!;mic.dataset.idleIcon=iconSvg('mic',21);mic.innerHTML=mic.dataset.idleIcon;
  const stop=byId('chat-stop-voice')!;
  stop.setAttribute('aria-label','停止朗读');stop.title='停止朗读';
  stop.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor"/></svg>';
  const emoji=byId('chat-emoji-btn')!,photo=byId('chat-img-btn')!;
  emoji.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M7 14q5 7 10 0M9 9v2m6-2v2"/></svg>';
  photo.firstChild?.remove();photo.insertAdjacentHTML('afterbegin',iconSvg('image',21));photo.setAttribute('aria-label','添加图片');
}
