import {REGISTRY} from '../dist/core/registry.js';
import {FEATURES,SETTINGS,FEATURE_PRESETS,resolveFeatures} from '../dist/core/features.js';
import {resolveModules} from '../dist/core/resolve.js';
const assert=(ok,msg)=>{if(!ok)throw Error('目录校验失败 · '+msg)};
function index(items,type){
  const result=new Map();
  for(const row of items){
    assert(/^[a-z][a-z0-9-]*$/.test(row.id),type+' 编号异常 '+row.id);
    assert(!result.has(row.id),type+' 重复 '+row.id);
    result.set(row.id,row)
  }
  return result
}
const modules=index(REGISTRY,'模块'),features=index(FEATURES,'子功能');
index(SETTINGS,'设置');
const owners=new Map();
for(const m of modules.values()){
  for(const key of m.dataKeys){
    assert(!owners.has(key),key+' 同时归属 '+owners.get(key)+' 和 '+m.id);
    owners.set(key,m.id)
  }
  for(const id of m.optional)assert(modules.has(id),m.id+' 未知可选模块 '+id);
  if(m.available)resolveModules([m.id]);
}
function walk(id,path=[]){
  const f=features.get(id);
  assert(f?.available,'子功能不可用 '+[...path,id].join(' → '));
  assert(!path.includes(id),'子功能存在循环 '+[...path,id].join(' → '));
  resolveModules([f.moduleId,...(f.requiresModules||[])]);
  for(const dep of f.requiresFeatures||[])walk(dep,[...path,id])
}
for(const f of FEATURES)if(f.available)walk(f.id);
for(const s of SETTINGS){
  if(s.moduleId)assert(modules.get(s.moduleId)?.available,s.id+' 未知所属模块');
  if(s.featureId)assert(features.get(s.featureId)?.available,s.id+' 未知子功能');
  assert(s.label&&s.group&&['number','select','toggle','text'].includes(s.type),s.id+' 设置类型或标签异常');
  const valid=s.type==='number'?Number.isFinite(s.default)&&s.default>=(s.min??-Infinity)&&s.default<=(s.max??Infinity):
    s.type==='toggle'?typeof s.default==='boolean':s.type==='select'?s.options?.some(o=>o.value===s.default):typeof s.default==='string';
  assert(valid,s.id+' 默认值异常')
}
for(const p of FEATURE_PRESETS){
  for(const id of p.features)walk(id);
  resolveModules(resolveFeatures(p.modules,p.features).modules)
}
console.log('CATALOG_OK',REGISTRY.filter(x=>x.available).length,'modules',FEATURES.filter(x=>x.available).length,'features',SETTINGS.length,'settings')
