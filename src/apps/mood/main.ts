import {element,panel,action,empty} from '../../framework/ui';
import type {App} from '../../framework/sdk';
type Entry={at:number, mood:string, text:string};
const choices=['开心','平静','期待','疲惫','低落'];
const app:App<Entry[]>={
  validate:a=>Array.isArray(a)&&a.every(x=>x&&Number.isFinite(x.at)&&choices.includes(x.mood)&&typeof x.text==='string'),
  mount(ctx){
    const {root}=ctx;
    let entries=ctx.read()??[], mood=choices[1];
    const note=element('textarea');
    note.rows=3;note.maxLength=280;note.placeholder='留一句给今天的自己';
    note.hidden=!ctx.enabled('mood-note');
    const options=element('div','btn-row mood-options'), past=element('div','past');
    const button=action('记下此刻',()=>{
      save([{at:Date.now(),mood,text:note.hidden?'':note.value.trim()},...entries]);note.value='';ctx.toast('已记下');
    });
    root.append(panel('此刻，你的心情如何？',options,note,button),past);
    const draw=()=>{
      options.replaceChildren(...choices.map(label=>{
        const b=document.createElement('button');b.className='chip-btn';b.textContent=label;
        b.setAttribute('aria-pressed',String(label===mood));b.onclick=()=>{mood=label;draw()};return b;
      }));
      if(!entries.length){past.replaceChildren(empty('记下第一条心情，它会留在当前话题里。'));return}
      past.replaceChildren(...entries.slice(0,Number(ctx.setting('mood-count'))||7).map(item=>{
        const card=document.createElement('div');card.className='memo-card';
        const h=document.createElement('b');h.textContent=item.mood+' · '+new Date(item.at).toLocaleString('zh-CN');
        const p=document.createElement('p');p.textContent=item.text;
        const del=document.createElement('button');del.className='ghost-btn';del.textContent='删除';
        del.onclick=()=>{if(confirm('删除这条手记？'))save(entries.filter(x=>x!==item))};
        card.append(h,p,del);return card;
      }));
    };
    const save=(next:Entry[])=>{ctx.write(next);entries=next;draw()};
    draw();
  }
};
export default app;
