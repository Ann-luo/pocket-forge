import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { presetRecipe } from '../dist/core/meta.js';
import { planDesktop,desktopItems,pinDesktopPages,itemSpan,itemKey } from '../dist/core/desktop.js';
import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { unwrapRecipe } from '../dist/core/compat.js';
let n=0; const ok=(name,fn)=>{fn();console.log('PASS',name);n++};
const r=presetRecipe('cherry','分页样例');
r.modules.push('todo','music','album','mood','memory-engine','forum','calendar');
r.layout=[{moduleId:'chat-core',size:'XL'},{moduleId:'clock',size:'M'}];
r.customApps=[{id:'demo',name:'自定义计数',icon:'⭐',kind:'counter',body:'只用于验证'}];
r.components=[{id:'w1',componentId:'widget-clock',size:'M'},{id:'w2',componentId:'widget-text',size:'S',text:'样例文字'}];
r.desktop={mode:'swipe',density:'custom',rows:2,cols:3,perPage:5,iconSize:60,gap:14,padding:16,internalDensity:'standard',
pages:[{id:'p1',name:'常用',moduleIds:['chat-core','custom-demo'],componentIds:['w1'],grid:{rows:2,cols:2,iconSize:48,gap:8,padding:12,perPage:4}},
{id:'p2',name:'工具',moduleIds:['clock','calculator','settings'],componentIds:['w2'],grid:{rows:3,cols:3,perPage:6}},
{id:'empty',name:'空白页',moduleIds:[],componentIds:[]}]};
const items=desktopItems(r);
ok('每个启用 App、自定义页、组件与设置恰好出现一次',()=>{
 const found=planDesktop(r).flatMap(p=>p.items.map(itemKey));assert.equal(new Set(found).size,found.length);
 assert.deepEqual([...found].sort(),items.map(itemKey).sort());
});
ok('大积木按列宽占位且每页行数不溢出',()=>{
 for(const p of planDesktop(r)){
  let row=1,col=0;for(const item of p.items){let span=itemSpan(item,p.grid.cols);if(col+span>p.grid.cols){row++;col=0}col+=span;}
  assert.ok(row<=p.grid.rows);assert.ok(p.items.length<=p.grid.perPage);
 }
});
ok('独立密度、组件移动、自动续页、空白页保留',()=>{
 const p=planDesktop(r);assert.equal(p[0].grid.cols,2);assert.equal(p[0].grid.iconSize,48);
 assert.ok(p.some(x=>x.sourceId==='p1'&&x.continuation));assert.equal(p.find(x=>x.id==='empty').items.length,0);
 assert.ok(p.find(x=>x.sourceId==='p2').items.some(x=>x.id==='w2'));
});
ok('固定自动页、全部项目仍只出现一次',()=>{
 const x=structuredClone(r);x.desktop.pages=pinDesktopPages(x);assert.deepEqual(planDesktop(x).map(p=>p.items.map(itemKey)),planDesktop(r).map(p=>p.items.map(itemKey)));
});
ok('三模式嵌入原配方，导出可再编辑且保持每页参数',()=>{
 for(const mode of ['scroll','swipe','category']){
  const x=structuredClone(r);x.desktop.mode=mode;
  const h=packRecipe(x);const doc=new JSDOM(h).window.document;
  assert.equal(doc.body.dataset.deskMode,mode);
  assert.deepEqual(unwrapRecipe(JSON.parse(doc.getElementById('pf-recipe').textContent)).desktop,x.desktop);
  assert.equal(doc.querySelectorAll('#home .desk-page [data-desk-component]').length,2);
  assert.equal(doc.querySelectorAll('#home .desk-page [data-open="custom-demo"]').length,1);
  assert.equal(doc.querySelectorAll('#home .desk-page [data-open="settings"]').length,1);
  assert.equal(doc.querySelectorAll('.desk-nav').length,mode==='scroll'?0:1);
  assert.equal(doc.querySelectorAll('[data-desk-tab]').length,mode==='category'?planDesktop(x).length:0);
 }
});
ok('旧配方无组件分页字段仍不丢组件',()=>{
 const x=structuredClone(r);x.desktop.pages=[{id:'old',name:'旧页',moduleIds:['chat-core']}];
 assert.equal(planDesktop(x).flatMap(p=>p.items).filter(i=>i.kind==='component').length,2);
});
ok('重复组件归属与非法独立密度拒绝',()=>{
 const x=structuredClone(r);x.desktop.pages[1].componentIds.push('w1');
 assert.ok(validateRecipe(x).some(i=>i.code==='dup-desktop-page'));
 x.desktop.pages[1].grid.cols=0;
 assert.ok(validateRecipe(x).some(i=>i.code==='bad-desktop-density'));
});
ok('分类模式自动分组，空白页不被删除',()=>{
 const x=structuredClone(r);x.desktop.mode='category';x.desktop.pages=[];
 const p=planDesktop(x);assert.ok(p.some(x=>x.name.startsWith('实用工具')));assert.ok(p.some(x=>x.name.startsWith('桌面组件')));
});
ok('舒适档兼容旧容量但保留窄布局的较小值',()=>{
 const x=structuredClone(r);x.layoutTemplate='list';x.desktop.density='comfy';x.desktop.cols=1;x.desktop.rows=2;x.desktop.perPage=2;x.desktop.pages=[];
 const p=planDesktop(x);assert.ok(p.every(x=>x.grid.perPage===2&&x.grid.cols===1));
});
console.log(n+'/'+n+' PASS (desktop planner)');
