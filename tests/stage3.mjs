// 掌间造物阶段3回归:灵感库/智能搭配/锁定重搭/说感觉/参考图/AI预留/记忆待办
import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { contrastReport } from '../dist/core/color.js';
import { presetRecipe } from '../dist/core/meta.js';
import { INSPIRATIONS, MOODS, applyInspiration, smartCompose, composeGroup,
  composeFromFeeling, paletteFromSamples, applyReferencePalette,
  buildAiDesignRequest, parseAiDesignOps } from '../dist/core/inspire.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };

// 灵感库丰富且每套对比度达标、可打包
ok('灵感库>=18套多感觉', INSPIRATIONS.length >= 18 && MOODS.length >= 6);
let allContrast = true, allPack = true;
for (const st of INSPIRATIONS) {
  const r = applyInspiration(presetRecipe('cherry'), st.id);
  const rep = contrastReport(r.theme);
  if (rep.textOnBg < 4.5 || rep.onAccent < 4.5 || rep.mutedOnBg < 4.5) allContrast = false;
  try { if (!packRecipe(r).includes('page-calculator')) allPack = false; }
  catch { allPack = false; }
  if (validateRecipe(r).some(i => i.level === 'error')) allPack = false;
}
ok('每套灵感对比度>=4.5', allContrast);
ok('每套灵感可打包无校验错误', allPack);
ok('灵感不局限五主题', INSPIRATIONS.some(s => s.dark) && INSPIRATIONS.some(s => s.mood === '极简'));

// 智能搭配:同种子可复现,不同种子有变化
const base = presetRecipe('cherry');
const a = smartCompose(base, 42), b = smartCompose(base, 42), c = smartCompose(base, 43);
ok('智能搭配同种子可复现', JSON.stringify(a.recipe) === JSON.stringify(b.recipe));
ok('智能搭配换种子有变化', a.recipe.theme.bg !== c.recipe.theme.bg
  || a.recipe.layoutTemplate !== c.recipe.layoutTemplate);
ok('智能搭配结果可打包', packRecipe(a.recipe).includes('page-chat-core'));

// 锁定重搭:锁配色+布局,只换其余
const locked = smartCompose(base, 99, ['palette', 'layout']);
ok('锁定配色不换', JSON.stringify(locked.recipe.design.palette)
  === JSON.stringify(base.design.palette));
ok('锁定布局不换', locked.recipe.layoutTemplate === base.layoutTemplate);
ok('锁定说明写清保留项', locked.summary.includes('配色') && locked.summary.includes('布局'));

// 换一组:4个候选互不相同
const group = composeGroup(base, 7, [], undefined, 4);
ok('换一组4候选', group.length === 4);
ok('候选互不相同', new Set(group.map(g => g.style.id + g.recipe.theme.bg)).size === 4);
const groupMood = composeGroup(base, 7, [], '治愈', 4);
ok('按感觉换一组', groupMood.every(g => g.style.mood === '治愈'));

// 说感觉:本地理解
const feel = composeFromFeeling(base, '粉粉的、可爱一点');
ok('说感觉匹配治愈粉', feel.style.mood === '治愈' && feel.matched.includes('治愈'));
const feel2 = composeFromFeeling(base, '深色酷一点打游戏');
ok('说感觉匹配酷', feel2.style.mood === '酷' || feel2.style.dark);
const feel3 = composeFromFeeling(base, '随便吧');
ok('听不懂也给搭配并说明', !!feel3.recipe.theme.bg && feel3.matched.length > 4);
ok('说感觉结果可打包', packRecipe(feel.recipe).includes('page-calculator'));

// 参考图取色:本地样本
const samples = Array.from({ length: 200 }, (_, i) =>
  i % 3 ? [240, 200, 210] : [220, 60, 90]);
const pal = paletteFromSamples(samples);
const rep = contrastReport(pal);
ok('参考图取色对比度达标', rep.textOnBg >= 4.5 && rep.onAccent >= 4.5);
const refRecipe = applyReferencePalette(base, samples);
ok('参考图配色可打包', packRecipe(refRecipe).includes(pal.bg));
let threw = false;
try { paletteFromSamples([]); } catch { threw = true; }
ok('空参考图被拒', threw);

// AI 预留:请求结构化 + 回复解析白名单
const req = buildAiDesignRequest('想要海边感觉', true);
ok('AI请求含白名单与参考图说明', req.allowedOps.includes('setDesign')
  && req.system.includes('参考图') && req.system.includes('禁止'));
const ops = parseAiDesignOps('好的:[{"op":"setLayoutTemplate","layoutId":"cards"}]');
ok('AI配方解析', ops.length === 1 && ops[0].layoutId === 'cards');
let aiThrew = false;
try { parseAiDesignOps('[{"op":"setDesign","dimension":"palette","patch":{"bg":"<script>1</script>"}}]'); }
catch { aiThrew = true; }
ok('AI注入被拒', aiThrew);
let aiThrew2 = false;
try { parseAiDesignOps('[{"op":"runCode"}]'); } catch { aiThrew2 = true; }
ok('AI未知操作被拒', aiThrew2);

// 成熟功能继续接入:记忆 + 待办真交互
const r2 = presetRecipe('cherry');
r2.modules = [...r2.modules, 'memory-engine', 'todo'];
const html = packRecipe(r2);
ok('记忆待办进成品', html.includes('page-memory-engine') && html.includes('page-todo'));
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/' });
const doc = dom.window.document;
doc.querySelector('[data-open="memory-engine"]').click();
doc.getElementById('mem-input').value = '我喜欢草莓蛋糕';
doc.getElementById('mem-add').click();
ok('记忆新增落盘', (dom.window.localStorage.getItem('gen_memory') || '').includes('草莓蛋糕'));
doc.querySelector('[data-mem-pin]').click();
ok('记忆钉选', JSON.parse(dom.window.localStorage.getItem('gen_memory'))[0].pin === true);
doc.querySelector('[data-open="todo"]').click();
doc.getElementById('todo-input').value = '买牛奶';
doc.getElementById('todo-add').click();
ok('待办新增落盘', (dom.window.localStorage.getItem('gen_todos') || '').includes('买牛奶'));
const tg = doc.querySelector('[data-todo-toggle]');
tg.checked = true; tg.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
ok('待办勾选完成', JSON.parse(dom.window.localStorage.getItem('gen_todos'))[0].done === true);
// 聊天记得钉选记忆(AI 系统提示注入,本地不烧)
ok('聊天注入钉选记忆', html.includes('genPinnedMemories') && html.includes('gen_memory'));

console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
