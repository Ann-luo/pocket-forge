// 回归:预览一屏等比例 / 舒适每页5真分页 / 说明书引导 / p-ent 兼容校验不丢数据
import { packRecipe } from '../dist/core/pack.js';
import { presetRecipe } from '../dist/core/meta.js';
import { wrapRecipe, unwrapRecipe, detectImport, convertPentCustom,
  exportPentCustom, convertPentMemory, validatePentBackup, checksum, customChecksum } from '../dist/core/compat.js';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n);};
const base=()=>{const r=presetRecipe('cherry');r.name='预览修复测试';
  r.modules=['core-platform','identity-engine','ai-engine','chat-core','calculator','clock','memo','calendar','memory-engine','todo','music','album','forum','workshop','lockscreen-pin'];
  r.features=['chat-emoji'];return r;};
const pagesOf=h=>[...h.matchAll(/<section class="desk-page"[^>]*>([\s\S]*?)<\/section>/g)]
  .map(m=>(m[1].match(/data-open=/g)||[]).length);
// 舒适每页5:精确5,不吸附8,多页左右滑
const r=base(); r.desktop={mode:'swipe',density:'comfy',perPage:5,rows:2,cols:4,iconSize:76,gap:22,padding:24,internalDensity:'standard',pages:[]};
const h=packRecipe(r), pg=pagesOf(h);
ok('舒适每页5真分页', pg.length>1 && pg.every(n=>n<=5) && pg[0]===5);
ok('桌面一屏不上下拉', h.includes('#home{height:calc(100dvh') && h.includes('overflow:hidden'));
ok('网格行数撑满一屏', h.includes('grid-template-rows:repeat(var(--rows),minmax(0,1fr))'));
ok('App页独立滚动', h.includes('.page{height:calc(100dvh - 14px);overflow-y:auto'));
ok('聊天整屏输入贴底', h.includes('.chat-app{flex:1;min-height:0;display:flex'));
ok('每个App有data-app精修钩子', ['chat-core','calculator','music','settings'].every(id=>h.includes(`data-app="${id}"`)));
ok('成品说明书含已选功能与声明', h.includes('说明书 · 这台小手机每个功能干什么') && h.includes('关于项目维护') && h.includes('CC BY-NC 4.0'));
ok('成品救急双格式兼容', h.includes('生成回传文件（选小手机 p-ent-phone 最新备份）') && h.includes('genStageImport') && h.includes('写入失败已整份回滚'));
const gen=readFileSync(new URL('../dist/generator.html',import.meta.url),'utf8')
  .replace(/\\+u([0-9a-fA-F]{4})/g,(_,x)=>String.fromCharCode(parseInt(x,16))).replace(/\\x([0-9a-fA-F]{2})/g,(_,x)=>String.fromCharCode(parseInt(x,16)));
ok('预览等比例手机框', gen.includes('aspect-ratio:390/844') && gen.includes('width:390px;height:844px'));
ok('列表与桌面密度分开标注', gen.includes('编辑器列表密度') && gen.includes('舒适·桌面每页5'));
ok('每页5不吸附代码', readFileSync(new URL('../src/editor/main.ts',import.meta.url),'utf8').includes('绝不吸附成'));
ok('新手引导可跳过重看', gen.includes('新手引导') && gen.includes('跳过教程') && gen.includes('重看新手引导教程'));
ok('生成器说明书每功能', gen.includes('说明书 · 每个功能干什么') && gen.includes('锁屏密码'));
// 兼容:配方信封往返+篡改拒绝+旧裸配方
const env=wrapRecipe(r);
ok('配方信封往返无损', JSON.stringify(unwrapRecipe(env))===JSON.stringify(r));
ok('配方篡改整份拒绝',(()=>{try{const bad=JSON.parse(JSON.stringify(env));bad.recipe.name='改';unwrapRecipe(bad);return false;}catch{return true;}})());
ok('旧裸配方兼容', unwrapRecipe(r).name===r.name);
// pent 工坊包往返
const pack=exportPentCustom({...r,customApps:[{id:'a1',name:'清单',icon:'✅',kind:'list',body:'牛奶\n鸡蛋'}]});
ok('导出pent工坊包v2校验', pack.kind==='pent-custom' && pack.checksum===customChecksum(JSON.stringify([pack.widgets,pack.apps,pack.lockSettings])));
const conv=convertPentCustom(pack);
ok('pent工坊包导入不丢', conv.customApps.some(c=>c.name==='清单'&&c.body.includes('牛奶')));
ok('pent工坊包篡改拒绝',(()=>{try{const bad=JSON.parse(JSON.stringify(pack));bad.apps[0].name='改';convertPentCustom(bad);return false;}catch{return true;}})());
// pent 记忆包
const mem={type:'pent-memory',version:1,schema:3,conv:'r::t',memories:[{text:'喜欢草莓',pin:true}],settings:null};
mem.checksum=checksum(JSON.stringify({type:mem.type,topics:null,conv:mem.conv,memories:mem.memories,settings:null}));
ok('pent记忆包导入', convertPentMemory(mem).count===1 && detectImport(mem)==='pent-memory');
ok('pent记忆裸数组兼容', convertPentMemory([{text:'旧记忆'}]).count===1);
// pent 全量备份
const bak={v:3,schema:3,app:'p-ent-phone',ls:{pent_theme:'cherry'},idb:{}};
bak.checksum=checksum(JSON.stringify({ls:bak.ls,idb:bak.idb}));
ok('pent全量备份校验', validatePentBackup(bak).ls.pent_theme==='cherry' && detectImport(bak)==='pent-backup');
ok('pent备份篡改拒绝',(()=>{try{const bad={...bak,ls:{pent_theme:'moon'}};validatePentBackup(bad);return false;}catch{return true;}})());
ok('记忆给API默认关且需用户开', h.includes("genHasMemory()&&set('memory-to-ai',false)") && h.includes('默认关:记忆只存本地'));
ok('记忆宫殿完整常开不分档', !h.includes('memory-tier') && h.includes('做梦整理') && h.includes('试召回') && h.includes('记忆星图'));
console.log(`\n${pass}/${pass+fail} PASS`); process.exit(fail?1:0);
