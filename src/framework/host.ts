// Embedded in an exported phone. Extensions are mounted only while their page is visible.
import type {App, AppContext,Extension,Message} from './sdk';
declare const pfDB:Storage,topicDB:Storage,pfCurrent:string;
declare function genAiReady():boolean;
declare function genAiCall(messages:Message[],maxTokens:number|undefined,signal:AbortSignal):Promise<string>;
declare function genToast(s:string):void;
declare function genSetting(s:string):any;
declare function genOpen(s:string):void;
declare const __GEN_FEATURES__:string[],__GEN_MODULES__:string[];
type Meta=Pick<Extension,'id'|'scope'|'dataVersion'>;
const events=new EventTarget();
const factories=new Map<string,()=>App<unknown>>();
const modules=new Map<string,Meta>();
let active:(()=>void)|undefined;
function register(meta:Meta, make:()=>App<unknown>){
  factories.set(meta.id,make); modules.set(meta.id,meta);
}
function decode(meta:Meta,app:App<unknown>,rec:{v:number,data:unknown}){
  if(!Number.isInteger(rec.v)||rec.v>meta.dataVersion||rec.v<1)throw Error(meta.id+' 存档版本不兼容');
  const value=rec.v===meta.dataVersion?rec.data:app.migrate?.(rec.data,rec.v);
  if(!app.validate(value))throw Error(meta.id+' 存档校验失败');
  return value;
}
function check(key:string,rec:{v:number,data:unknown}){
  const id=key.slice(8).replaceAll('_','-'),meta=modules.get(id),make=factories.get(id);
  if(meta&&make)decode(meta,make(),rec);
}
function close(){const dispose=active; active=undefined;try{dispose?.()}catch(e){console.error(e)}}
function show(id:string){
  close();
  const meta=modules.get(id),make=factories.get(id);
  if(!make||!meta)return;
  const root=document.querySelector<HTMLElement>('#page-'+id+' .pf-mount')!;
  root.replaceChildren();
  const control=new AbortController(), signal=control.signal;
  const store=meta.scope==='topic'?topicDB:pfDB, key='gen_app_'+id.replaceAll('-','_');
  try{
    const app=make();
    const ctx:AppContext<unknown>={
      root,signal,topic:pfCurrent,
      read(){
        const raw=store.getItem(key);if(!raw)return;
        return decode(meta,app,JSON.parse(raw));
      },
      write(value){
        if(signal.aborted)throw Error('页面已关闭');
        if(!app.validate(value))throw Error('数据校验失败');
        try{store.setItem(key,JSON.stringify({v:meta.dataVersion,data:value}))}
        catch(e){genToast('未能保存，请先检查本机空间');throw e}
      },
      ai:{
        ready:()=>!signal.aborted&&genAiReady(),
        async ask(messages,maxTokens){
          if(signal.aborted)throw Error('应用已关闭');
          if(!genAiReady())throw Error('请启用 AI 模块并配置接口');
          if(!confirm('将向配置的 AI 接口发送所选内容，可能产生费用。继续？'))throw Error('已取消');
          return genAiCall(messages,maxTokens,signal);
        }
      },
      setting:genSetting,installed:x=>__GEN_MODULES__.includes(x),enabled:x=>__GEN_FEATURES__.includes(x),
      open:genOpen,toast:genToast,
      on:(name,fn)=>events.addEventListener(name,e=>fn((e as CustomEvent).detail),{signal}),
      emit:(name,detail)=>events.dispatchEvent(new CustomEvent(name,{detail}))
    };
    let dispose:void|(()=>void);
    active=()=>{control.abort();if(typeof dispose==='function')dispose();root.replaceChildren()};
    dispose=app.mount(ctx);
  }catch(e){
    close();console.error(id,e);
    root.textContent='这个应用未能启动，原存档已保留。可以返回桌面，在设置里备份数据。';
  }
}
Object.assign(window,{PFHost:{show,close,register,check}});
