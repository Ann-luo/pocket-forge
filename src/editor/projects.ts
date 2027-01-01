// Local design library. Store only a validated recipe envelope, never generated phone storage.
import {ref,type Ref} from 'vue';
import {wrapRecipe,unwrapRecipe} from '../compat';
import {validateRecipe} from '../validate';
import type {Recipe} from '../types';

type Entry={id:number,at:number,title:string,theme:string,count:number,source:string};
type Summary=Omit<Entry,'source'>;
function transact<T>(mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>){
  return new Promise<T>((resolve,reject)=>{
    const db=indexedDB.open('pf_studio',1);
    db.onupgradeneeded=()=>db.result.createObjectStore('recipes',{keyPath:'id',autoIncrement:true});
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{
      const link=db.result;
      try{
        const tx=link.transaction('recipes',mode),req=action(tx.objectStore('recipes'));
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=()=>reject(tx.error);
      }catch(e){reject(e)}finally{link.close()}
    };
  })
}
export function useProjects(recipe:Ref<Recipe>,apply:(r:Recipe)=>void,toast:(s:string)=>void){
  const list=ref<Summary[]>([]),busy=ref(false),opened=ref(false);
  const refresh=async()=>{
    const rows:Entry[]=await transact('readonly',s=>s.getAll());
    list.value=rows.map(({source,...rest})=>rest).reverse();
  };
  async function run(job:()=>Promise<void>){
    if(busy.value)return;
    busy.value=true;
    try{await job()}catch{toast('本机作品库操作失败，请到导出页保存配方文件。')}
    finally{busy.value=false}
  }
  const toggle=()=>run(async()=>{opened.value=!opened.value;if(opened.value)await refresh()});
  const save=()=>run(async()=>{
    const r=recipe.value;
    if(validateRecipe(r).some(x=>x.level==='error')){toast('请先修正导出页提示的错误');return}
    const item={at:Date.now(),title:r.name,theme:r.theme.name,count:r.modules.length,source:JSON.stringify(wrapRecipe(r))};
    await transact('readwrite',s=>s.add(item));
    await refresh();toast('已另存，原方案未覆盖');
  });
  const restore=(id:number)=>run(async()=>{
    const item:Entry|undefined=await transact('readonly',s=>s.get(id));
    if(!item){await refresh();toast('该方案已移除');return}
    const r=unwrapRecipe(JSON.parse(item.source));
    if(validateRecipe(r).some(x=>x.level==='error')){toast('此方案与当前版本不兼容');return}
    if(confirm('载入「'+item.title+'」替换当前草稿？本次操作可撤销。')){
      apply(r);opened.value=false;toast('已载入方案');
    }
  });
  const remove=(item:Summary)=>run(async()=>{
    if(!confirm('永久删除「'+item.title+'」这份方案？不会改动当前草稿。'))return;
    await transact('readwrite',s=>s.delete(item.id));await refresh();
  });
  return {list,busy,opened,toggle,save,restore,remove}
}
