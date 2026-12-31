import {byId,REGISTRY} from './registry';
export interface Resolved { modules:string[]; autoAdded:string[]; degraded:string[] }
/** Stable DFS puts every dependency before the client, even within one layer. */
export function resolveModules(selected:string[]):Resolved{
  const modules:string[]=[],done=new Set<string>(),stack=new Set<string>();
  function visit(id:string){
    if(done.has(id))return;
    const m=byId(id);
    if(!m?.available)throw Error('未知或不可用的模块 '+id);
    if(stack.has(id))throw Error('模块循环依赖 '+[...stack,id].join(' → '));
    stack.add(id);m.requires.forEach(visit);stack.delete(id);
    modules.push(id);done.add(id);
  }
  REGISTRY.filter(m=>!m.removable&&m.available).forEach(m=>visit(m.id));
  selected.forEach(visit);
  const degraded=modules.flatMap(id=>byId(id)!.optional.filter(x=>!done.has(x))
    .map(x=>byId(id)!.name+' 未启用可选能力 '+(byId(x)?.name||x)));
  return {modules,autoAdded:modules.filter(x=>!selected.includes(x)),degraded};
}
