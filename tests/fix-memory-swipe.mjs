// 回归:记忆改名记忆宫殿 / 舒适每页5容量压过旧配方 / 预览真机拖拽翻页
import { packRecipe } from '../dist/core/pack.js';
import { presetRecipe } from '../dist/core/meta.js';
import { readFileSync } from 'node:fs';
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n);};
const base=()=>{const r=presetRecipe('watermelon');r.modules=['core-platform','identity-engine','ai-engine','chat-core','clock','calculator','memo','memory-engine','calendar'];r.features=[];return r;};
const pagesOf=h=>[...h.matchAll(/<section class="desk-page"[^>]*>([\s\S]*?)<\/section>/g)].map(m=>(m[1].match(/data-open=/g)||[]).length);
// 旧配方:密度舒适但 perPage/rows 残留16/4,7个应用仍须拆5+2
const r=base();r.desktop={mode:'swipe',density:'comfy',perPage:16,rows:4,cols:4,iconSize:60,gap:14,padding:16,internalDensity:'standard',pages:[]};
const h=packRecipe(r),pg=pagesOf(h);
ok('舒适每页5压过旧容量拆页',pg.length===2&&pg[0]===5&&pg[1]===2);
ok('桌面标记忆宫殿不标记忆',h.includes('>记忆宫殿</span>')&&!h.includes('>记忆</span>'));
ok('设置说明书标记忆宫殿',h.includes('<b>记忆宫殿</b>'));
ok('真机拖拽翻页兜底',h.includes('pointerdown')&&h.includes('setPointerCapture')&&h.includes('touch-action:pan-x')&&h.includes('suppressClick'));
const gen=readFileSync(new URL('../dist/generator.html',import.meta.url),'utf8').replace(/\\+u([0-9a-fA-F]{4})/g,(_,x)=>String.fromCharCode(parseInt(x,16)));
ok('选功能标记忆宫殿',gen.includes('记忆宫殿'));
console.log(`\n${pass}/${pass+fail} PASS`);process.exit(fail?1:0);
