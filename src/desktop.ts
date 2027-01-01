// 桌面分页的纯数据规划器。编辑器、预览与导出共用，保留现有模块及元模板契约。
import type { Recipe, DesktopGrid, DesktopRecipe, DesktopPage } from './types';
import { byId } from './registry';
import { layoutById, componentById } from './meta';
import { resolveFeatures, LEGACY_MEMORY_FEATURES } from './features';
import { resolveModules } from './resolve';
export const GRID_FIELDS = [
  { key:'perPage', label:'每页数量上限', min:1, max:60 },
  { key:'rows', label:'每页行数', min:1, max:10 },
  { key:'cols', label:'每页列数', min:1, max:8 },
  { key:'iconSize', label:'图标大小 (px)', min:36, max:96 },
  { key:'gap', label:'图标间距 (px)', min:0, max:40 },
  { key:'padding', label:'页面留白 (px)', min:0, max:48 },
] as const;
export const DESK_PRESETS: Record<string, DesktopGrid> = {
  comfy: { perPage:5, rows:2, cols:4, iconSize:76, gap:22, padding:24 },
  compact: { perPage:24, rows:6, cols:4, iconSize:48, gap:8, padding:10 },
  standard: { perPage:16, rows:4, cols:4, iconSize:60, gap:14, padding:16 },
  roomy: { perPage:8, rows:2, cols:4, iconSize:76, gap:22, padding:24 },
};
export const clamp = (v:number,min:number,max:number,dflt:number) =>
  Math.min(max,Math.max(min,Math.round(Number.isFinite(Number(v))?Number(v):dflt)));
export function normalizedGrid(grid:Partial<DesktopGrid>, base:DesktopGrid=DESK_PRESETS.standard):DesktopGrid {
  const out={...base};
  for(const f of GRID_FIELDS) out[f.key]=clamp(grid[f.key]??base[f.key],f.min,f.max,base[f.key]);
  return out;
}
export function desktopConfig(r:Recipe):DesktopRecipe {
  const layout=layoutById(r.layoutTemplate);
  const columns=layout?.columns||4;
  const defaultGrid={...DESK_PRESETS.standard,cols:columns,perPage:Math.min(16,4*columns),
    iconSize:r.design?.iconography?.size??60,gap:r.design?.spacing?.gap??14,padding:r.design?.spacing?.padding??16};
  const raw=r.desktop;
  const grid=normalizedGrid(raw||{},defaultGrid);
  // 兼容旧版舒适档残留 perPage=16；其余档尊重已经写入的行列/每页值。
  if(raw?.density==='comfy')grid.perPage=Math.min(grid.perPage,5);
  // 列表/卡片布局的默认列数继承元模板；显式自定义列数优先。
  if(raw?.density!=='custom'&&layout&&['list','minimal','cards'].includes(layout.structure)){
    grid.cols=columns;
  }
  return {...grid,mode:raw?.mode||'swipe',density:raw?.density||'standard',
    internalDensity:raw?.internalDensity||'standard',pages:raw?.pages||[]};
}
export interface DeskItem { id:string; name:string; kind:'app'|'component'; size:'S'|'M'|'L'|'XL'; category:string; }
export interface PlannedPage { id:string; sourceId?:string; name:string; grid:DesktopGrid; items:DeskItem[]; automatic:boolean; continuation:boolean; }
const cat=(id:string,layer?:string)=>{
  if(id==='settings')return '系统';
  if(['chat-core','memory-engine','forum','workshop'].includes(id))return '交流与创作';
  if(['music','album','camera'].includes(id))return '影音';
  return layer==='L3-tool'?'实用工具':'其他应用';
};
export function desktopItems(r:Recipe, selected?:string[]):DeskItem[] {
  // 同打包器的依赖解析；旧记忆子功能也能正确回收至桌面。
  const input=[...r.modules];
  if((r.features||[]).some(id=>LEGACY_MEMORY_FEATURES.includes(id))&&!input.includes('memory-engine'))input.push('memory-engine');
  const ids=selected||resolveModules(resolveFeatures(input,(r.features||[]).filter(id=>!LEGACY_MEMORY_FEATURES.includes(id))).modules).modules;
  const layout=r.layout||[];
  const items=ids.map(byId).filter(m=>m?.runtime).sort((a,b)=>{
    const x=layout.findIndex(l=>l.moduleId===a!.id),y=layout.findIndex(l=>l.moduleId===b!.id);
    return (x<0?Infinity:x)-(y<0?Infinity:y);
  }).map(m=>({id:m!.id,name:r.iconStyles?.[m!.id]?.name||m!.name,kind:'app' as const,
    size:layout.find(l=>l.moduleId===m!.id)?.size||'S',category:cat(m!.id,m!.layer)}));
  const custom:DeskItem[]=(r.customApps||[]).map(c=>({id:'custom-'+c.id,name:r.iconStyles?.['custom-'+c.id]?.name||c.name,kind:'app',size:'S',category:'自定义'}));
  const components:DeskItem[]=(r.components||[]).map(c=>({id:c.id,name:componentById(c.componentId)?.name||c.componentId,kind:'component',size:c.size||'M',category:'桌面组件'}));
  // 旧版组件展示在应用之前；迁移为自动项目而不删除或修改存档键。
  return [...components,...items,...custom,{id:'settings',name:r.iconStyles?.settings?.name||'设置',kind:'app',size:'S',category:'系统'}];
}
export const itemKey=(i:DeskItem)=>i.kind+':'+i.id;
export function itemSpan(i:DeskItem,cols:number):number {
  if(i.kind==='component')return i.size==='S'?Math.max(1,Math.ceil(cols/2)):cols;
  if(i.size==='XL')return cols;
  return i.size==='S'?1:Math.min(2,cols);
}
function chunks(items:DeskItem[],g:DesktopGrid,scroll:boolean):DeskItem[][]{
  if(scroll)return [items];
  const out:DeskItem[][]=[];let page:DeskItem[]=[],row=1,col=0;
  for(const i of items){
    const span=itemSpan(i,g.cols);
    let nextRow=row,nextCol=col;
    if(nextCol+span>g.cols){nextRow++;nextCol=0;}
    if(page.length&&(page.length>=g.perPage||nextRow>g.rows)){
      out.push(page);page=[];nextRow=1;nextCol=0;
    }
    page.push(i);row=nextRow;col=nextCol+span;
  }
  if(page.length||!out.length)out.push(page);
  return out;
}
export function planDesktop(r:Recipe,selected?:string[]):PlannedPage[]{
  const d=desktopConfig(r), items=desktopItems(r,selected), used=new Set<string>(),out:PlannedPage[]=[];
  const defaultGrid=normalizedGrid(d);
  const add=(id:string,name:string,its:DeskItem[],g:DesktopGrid,automatic:boolean,sourceId?:string)=>{
    chunks(its,g,d.mode==='scroll').forEach((part,i)=>{
      out.push({id:i?id+'~'+(i+1):id,sourceId,name:i?name+' · '+(i+1):name,grid:g,items:part,automatic,continuation:i>0});
    });
  };
  for(const pg of d.pages){
    const list:DeskItem[]=[];
    // 组件保持在前，不改变旧模块顺序。分配在元数据中，不复制模块。
    for(const [kind,ids] of [['component',pg.componentIds||[]],['app',pg.moduleIds||[]]] as const){
      for(const id of ids){const k=kind+':'+id;if(used.has(k))continue;
        const item=items.find(x=>x.kind===kind&&x.id===id);
        if(item){list.push(item);used.add(k);}
      }
    }
    add(pg.id,pg.name,list,normalizedGrid(pg.grid||{},defaultGrid),false,pg.id);
  }
  const rest=items.filter(i=>!used.has(itemKey(i)));
  if(rest.length){
    if(d.mode==='category'){
      const groups=new Map<string,DeskItem[]>();
      for(const i of rest){const arr=groups.get(i.category)||[];arr.push(i);groups.set(i.category,arr);}
      let n=0;for(const [name,list] of groups)add('auto-cat-'+(++n),name,list,defaultGrid,true);
    }else{
      if(d.mode==='scroll')add('auto-1',d.pages.length?'未分配项目':'桌面',rest,defaultGrid,true);
      else chunks(rest,defaultGrid,false).forEach((part,i)=>add('auto-'+(i+1),'第'+(out.length+1)+'页',part,defaultGrid,true));
    }
  }
  return out;
}
// 将自动分页/续页固定为用户可管理页。每页的布局用原来源覆盖或继承默认值。
export function pinDesktopPages(r:Recipe):DesktopPage[]{
  const original=r.desktop?.pages||[], ids=new Set<string>();
  return planDesktop(r).map((p,i)=>{
    let id=p.sourceId&&!p.continuation?p.sourceId:'page-fixed-'+(i+1);
    while(ids.has(id)||original.some(q=>q.id===id&&q.id!==p.sourceId))id+='-x';
    ids.add(id);
    const old=original.find(q=>q.id===p.sourceId);
    return {id,name:p.name,moduleIds:p.items.filter(x=>x.kind==='app').map(x=>x.id),
      componentIds:p.items.filter(x=>x.kind==='component').map(x=>x.id),...(old?.grid?{grid:{...old.grid}}:{})};
  });
}
