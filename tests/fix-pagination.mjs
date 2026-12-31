// 回归:铅笔编辑可见可用 / 桌面分页真分页不超宽 / 对比度默认自动达标
import { packRecipe } from '../dist/core/pack.js';
import { presetRecipe } from '../dist/core/meta.js';
import { contrast } from '../dist/core/color.js';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };
const base = () => { const r = presetRecipe('cherry'); r.name = '分页修复测试';
  r.modules = ['core-platform','identity-engine','ai-engine','chat-core','calculator','clock',
    'memo','calendar','memory-engine','todo','music','album','forum','workshop','lockscreen-pin'];
  r.features = ['chat-emoji']; return r; };
const pagesOf = h => [...h.matchAll(/<section class="desk-page"[^>]*>([\s\S]*?)<\/section>/g)]
  .map(m => (m[1].match(/data-open=/g) || []).length);

// 极端密度也不超宽:8列/96px图标/40间距/48留白,轨道必须可收缩
const r = base();
r.desktop = { mode:'swipe', density:'custom', perPage:60, rows:2, cols:8, iconSize:96,
  gap:40, padding:48, internalDensity:'standard', pages:[] };
const h = packRecipe(r);
ok('swipe 真分页:每页<=rows*cols=16 且不止一页或恰满', pagesOf(h).every(n => n <= 16) && pagesOf(h).length >= 1);
ok('grid 轨道 minmax(0,1fr) 可收缩', h.includes('repeat(var(--cols),minmax(0,1fr))'));
ok('swipe 页宽锁定100%+min-width:0', h.includes('flex:0 0 100%;width:100%;max-width:100%;min-width:0'));
ok('无负边距撑宽', !h.includes('margin:0 calc(-1 * var(--pad))'));
ok('body 横向溢出裁剪', h.includes('overflow-x:clip'));
ok('图标宽度不超过轨道', h.includes('width:min(var(--icon-size),100%)'));
ok('XL积木不造隐式列', h.includes('.tile.size-xl{grid-column:1/-1}'));

// 密度真生效:改 rows/cols/perPage 分页数随之变
const mk = (perPage, rows, cols) => { const x = base();
  x.desktop = { mode:'swipe', density:'custom', perPage, rows, cols, iconSize:60,
    gap:14, padding:16, internalDensity:'standard', pages:[] };
  return pagesOf(packRecipe(x)); };
ok('标准4x4每页16', mk(16,4,4).every(n => n <= 16));
ok('紧凑改2行x4列每页8分页变多', mk(8,2,4).length > mk(16,4,4).length && mk(8,2,4).every(n => n <= 8));
ok('perPage大但rows小仍按rows*cols', mk(60,2,4).every(n => n <= 8));
ok('分类分页同样不超每页容量', (() => { const x = base();
  x.desktop = { mode:'category', density:'custom', perPage:8, rows:2, cols:4, iconSize:60,
    gap:14, padding:16, internalDensity:'standard',
    pages:[{ id:'p1', name:'全部', moduleIds:['chat-core','calculator','clock','memo','calendar','todo','music','album','forum','workshop'] }] };
  return pagesOf(packRecipe(x)).every(n => n <= 8); })());
ok('单页滚动无横向分页容器', (() => { const x = base();
  x.desktop = { mode:'scroll', density:'standard', perPage:16, rows:4, cols:4, iconSize:60,
    gap:14, padding:16, internalDensity:'standard', pages:[] };
  const hh = packRecipe(x); return !hh.includes('desk-pages mode-swipe') && hh.includes('minmax(0,1fr)'); })());

// 对比度默认自动达标:白字白底/浅黄按钮白字,导出自动推到达标不用用户调
const rc = base();
rc.design.palette = { bg:'#ffffff', surface:'#ffffff', text:'#ffffff', muted:'#eeeeee',
  accent:'#f2e14e', onAccent:'#ffffff', tile:'#ffffff', iconInk:'#ffffff', heroInk:'#ffffff' };
const hc = packRecipe(rc);
const vars = Object.fromEntries([...hc.matchAll(/--([\w-]+):(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2]]));
ok('正文对比度自动>=4.5', contrast(vars.text, vars.bg) >= 4.5 && contrast(vars.text, vars.surface) >= 4.5);
ok('次要文字对比度自动>=4.5', contrast(vars.muted, vars.bg) >= 4.5);
ok('按钮文字对比度自动>=4.5', contrast(vars['on-accent'], vars.accent) >= 4.5);
ok('时钟色对比度自动>=4.5', contrast(vars['hero-ink'], vars.surface) >= 4.5);
ok('图标线条对比度自动>=3', contrast(vars['icon-ink'], vars.tile) >= 3);

// 编辑器铅笔:文字可见(无白字覆盖)+面板在卡内展开
const gen = readFileSync(new URL('../dist/generator.html', import.meta.url), 'utf8')
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, x) => String.fromCharCode(parseInt(x, 16)));
ok('铅笔按钮独立类+深色字', gen.includes('icon-edit-btn') && /\.icon-edit-btn\{[^}]*color:#452a7d/.test(gen));
ok('灵感卡不再覆盖 mini-btn', gen.includes('mini-cta') && !/\.mini-btn\{margin-top:auto/.test(gen));
ok('铅笔面板卡内展开', gen.includes('iconEdit===m.id') && gen.includes('icon-edit-panel'));
ok('编辑器对比度默认自动文案', gen.includes('对比度默认已自动配好达标'));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
