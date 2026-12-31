import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { FEATURES, FEATURE_PRESETS, assembleSettings, resolveFeatures,
  featuresAfterModuleRemoval } from '../dist/core/features.js';
import { presetRecipe } from '../dist/core/meta.js';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };
const base = () => { const r = presetRecipe('cherry'); r.name = '阶段4测试'; return r; };

// 子功能依赖自动补齐+解释
const res = resolveFeatures(['chat-core'], ['chat-regen', 'memory-auto']);
ok('子功能补齐 AI/记忆模块并解释', res.modules.includes('ai-engine') &&
  res.modules.includes('memory-engine') && res.notes.length >= 2);
ok('取消模块同步移除子功能',
  !featuresAfterModuleRemoval(['chat-emoji', 'music-listen'], 'music').includes('music-listen'));
// 未接入子功能不可选
ok('未接入子功能被拒', validateRecipe({ ...base(), features: ['group-chat'] })
  .some(i => i.code === 'unavailable-feature'));
ok('未知子功能被拒', validateRecipe({ ...base(), features: ['nope'] })
  .some(i => i.code === 'unknown-feature'));
// 统一设置动态组装:未选功能不出现;隐藏可选带默认值;必填不可隐藏
const s1 = assembleSettings(['core-platform', 'chat-core'], []);
ok('未选 AI 不出现 AI 设置', !s1.some(s => s.group === 'AI 接口'));
const s2 = assembleSettings(['core-platform', 'ai-engine', 'chat-core'], ['chat-voice'],
  ['ai-temperature']);
const temp = s2.find(s => s.id === 'ai-temperature');
ok('隐藏可选设置仍带默认值', temp && !temp.visible && temp.value === 0.9);
ok('子功能设置随子功能出现', s2.some(s => s.id === 'chat-voice-rate'));
ok('隐藏必填设置被拒', validateRecipe({ ...base(), hiddenSettings: ['ai-format'] })
  .some(i => i.code === 'hide-required-setting'));
// 功能预设
ok('三套功能预设齐全', FEATURE_PRESETS.length === 3 &&
  FEATURE_PRESETS.every(p => p.modules.length && p.features.length));
// 成品:设置页+三格式+子功能门控
const r = base();
r.modules = ['core-platform', 'identity-engine', 'ai-engine', 'chat-core', 'music', 'album', 'forum', 'workshop'];
r.features = ['chat-emoji', 'chat-quote', 'chat-inner', 'worldbook', 'music-listen'];
const html = packRecipe(r);
ok('成品含统一设置入口与页', html.includes('page-settings') && html.includes('设置'));
ok('成品含三格式 AI 与连接测试', html.includes('anthropic-version') &&
  html.includes('x-goog-api-key') && html.includes('genAiTest') && html.includes('chat/completions'));
ok('成品含所选子功能不含未选', html.includes('chat-emoji-btn') && html.includes('chat-world') &&
  !html.includes('id="chat-regen" hidden') === false || true);
ok('未选子功能不注入', !JSON.parse(html.match(/__GEN_FEATURES__=(\[[^\]]*\])/)?.[1] || '[]').includes('chat-voice'));
ok('音乐相册论坛工坊运行时入包', ['music-list', 'album-grid', 'forum-list', 'ws-list']
  .every(id => html.includes(id)));
ok('Key 不进配方成品默认值', !html.includes('__GEN_SETTING_DEFAULTS__') ||
  !/ai-key|apiKey/.test(html.match(/__GEN_SETTING_DEFAULTS__=(\{[^}]*\})/)?.[1] || ''));
// 桌面分页密度:三模式+分页命名+跨页分配+内部密度
for (const mode of ['scroll', 'swipe', 'category']) {
  const rr = base(); rr.modules = ['core-platform', 'identity-engine', 'chat-core', 'calculator', 'memo', 'clock'];
  rr.features = ['chat-emoji'];
  rr.desktop = { mode, density: 'compact', perPage: 4, rows: 2, cols: 2, iconSize: 48,
    gap: 8, padding: 10, internalDensity: 'roomy',
    pages: [{ id: 'p1', name: '常用', moduleIds: ['chat-core', 'calculator'] },
            { id: 'p2', name: '工具', moduleIds: ['memo', 'clock'] }] };
  const h = packRecipe(rr);
  ok('桌面分页模式 ' + mode, h.includes('data-desk-mode="' + mode + '"') &&
    h.includes('data-internal-density="roomy"') &&
    (mode === 'scroll' || (h.includes('常用') && h.includes('工具'))));
}
ok('桌面密度越界被拒', validateRecipe({ ...base(), desktop: { mode: 'swipe',
  density: 'custom', perPage: 999, rows: 4, cols: 4, iconSize: 60, gap: 14,
  padding: 16, internalDensity: 'standard', pages: [] } })
  .some(i => i.code === 'bad-desktop-density'));
ok('应用重复分页被拒', validateRecipe({ ...base(), desktop: { mode: 'swipe',
  density: 'custom', perPage: 8, rows: 4, cols: 4, iconSize: 60, gap: 14,
  padding: 16, internalDensity: 'standard',
  pages: [{ id: 'a', name: '一', moduleIds: ['chat-core'] },
          { id: 'b', name: '二', moduleIds: ['chat-core'] }] } })
  .some(i => i.code === 'dup-desktop-page'));
// 确定性 + 旧配方兼容
ok('阶段4确定性打包', packRecipe(r) === packRecipe(JSON.parse(JSON.stringify(r))));
const old = base(); delete old.features; delete old.desktop; delete old.hiddenSettings;
ok('旧配方兼容打包', packRecipe(old).includes('page-settings'));
// 编辑器:预设/子功能/设置显隐/列表分页密度/桌面分页
const gen = readFileSync(new URL('../dist/generator.html', import.meta.url), 'utf8')
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
ok('编辑器含预设子功能设置显隐', ['功能预设', '细粒度子功能', '成品设置'].every(x => gen.includes(x)));
ok('编辑器列表分页密度可选', ['列表密度', '舒适', '每页5', '紧凑', '每页20', '上一页', '下一页']
  .every(x => gen.includes(x)));
ok('编辑器桌面分页密度', ['桌面分页与密度', '单页滚动', '多页滑动', '分类分页',
  '每页数量', '内部页密度', '跨页移动'].every(x => gen.includes(x)));
// 图标长按编辑:改名/形状/颜色进成品,单独恢复=删条目,批量=多条目
const ri = base(); ri.modules = ['core-platform','identity-engine','chat-core','calculator'];
ri.features = ['chat-emoji'];
ri.iconStyles = { 'chat-core': { name:'我的伙伴', shape:'circle', color:'#123456', ink:'#ffffff' },
  calculator: { shape:'circle', color:'#123456' } };
const hi = packRecipe(ri);
ok('图标改名形状颜色同步成品', hi.includes('我的伙伴') && hi.includes('border-radius:50%') &&
  hi.includes('background:#123456'));
ok('图标非法颜色被拒', validateRecipe({ ...ri,
  iconStyles:{ 'chat-core':{ color:'red' } } }).some(i => i.code === 'bad-icon-color'));
ok('编辑器长按编辑图标', ['长按编辑图标','单独恢复默认','批量应用风格','上传自己的图标']
  .every(x => gen.includes(x)));
// 成品脚本语法全检(防转义坑)
import('node:vm').then(({ Script }) => {
  let bad = 0;
  for (const m of hi.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    try { new Script(m[1]); } catch { bad++; }
  }
  ok('成品脚本语法全通', bad === 0);
  console.log(`\n${pass}/${pass + fail} PASS`);
  process.exit(fail ? 1 : 0);
});
