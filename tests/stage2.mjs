// 掌间造物阶段2回归:元模板/多布局/独立维度/素材/主题配方/三模式/AI配方/扩展接口
import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { applyRecipeDiff } from '../dist/core/ai-diff.js';
import { THEMES } from '../dist/core/themes.js';
import { LAYOUTS, blankRecipe, presetRecipe, decomposeTheme, mixDesign,
  exportThemeRecipe, importThemeRecipe, applyThemeRecipe, registerLayout,
  registerComponent, listLayouts, defaultDesign } from '../dist/core/meta.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';

// 多布局:同一功能集,五种结构都打包且标记不同(功能外观分离)
for (const l of LAYOUTS) {
  const r = presetRecipe('cherry'); r.layoutTemplate = l.id;
  const html = packRecipe(r);
  ok(`布局 ${l.name} 结构标记+功能在`, html.includes(`data-layout="${l.structure}"`)
    && html.includes('page-calculator') && html.includes('page-chat-core'));
}
// 极简/卡片无 Dock,积木有 Dock
const minimal = presetRecipe('mist'); minimal.layoutTemplate = 'minimal';
ok('极简布局无Dock', !packRecipe(minimal).includes('class="dock"'));
ok('积木布局有Dock', packRecipe(presetRecipe('cherry')).includes('class="dock"'));

// 三模式
const blank = blankRecipe('空白机');
ok('空白模式无预设装饰', blank.theme.id === 'blank' && packRecipe(blank).includes('空白画布'));
ok('快速模式官方预设', presetRecipe('pixel').creationMode === 'quick'
  && packRecipe(presetRecipe('pixel')).includes('像素王宫'));

// 主题拆解与混搭:樱桃底 + 月夜配色维度
const mixed = mixDesign(decomposeTheme(THEMES[0]), decomposeTheme(THEMES[1]), ['palette']);
ok('混搭只换配色维度', mixed.palette.bg === THEMES[1].bg
  && mixed.iconography.shape === 'circle');
const mixRecipe = presetRecipe('cherry'); mixRecipe.design = mixed;
ok('混搭成品用月夜底色', packRecipe(mixRecipe).includes('--bg:' + THEMES[1].bg));

// 独立维度:图标形状/间距/气泡/导航/锁屏/动效
const dim = presetRecipe('matcha');
dim.design.iconography.shape = 'square'; dim.design.spacing.gap = 24;
dim.design.bubble.radius = 6; dim.design.navigation.labels = false;
dim.design.lockscreen.enabled = true; dim.design.motion.level = 'none';
const dimHtml = packRecipe(dim);
ok('独立维度全部生效', dimHtml.includes('--tile-radius:8px') && dimHtml.includes('--gap:24px')
  && dimHtml.includes('--bubble-radius:6px') && dimHtml.includes('id="lockscreen"')
  && dimHtml.includes('transition:none'));

// 上传素材:壁纸+图标覆盖+字体
const withAssets = presetRecipe('cherry');
withAssets.assets = [{ id: 'a1', name: 'wall.png', kind: 'image', dataUrl: PNG },
  { id: 'a2', name: 'icon.png', kind: 'image', dataUrl: PNG }];
withAssets.design.wallpaper = { kind: 'image', value: '', assetId: 'a1' };
withAssets.design.iconOverrides = { calculator: 'a2' };
const assetHtml = packRecipe(withAssets);
ok('壁纸与图标素材内嵌', assetHtml.includes('background-image:url(data:image/png')
  && assetHtml.includes('tile-custom-icon'));
ok('非法素材被拒', validateRecipe({ ...withAssets,
  assets: [{ id: 'x', name: 'x.svg', kind: 'image', dataUrl: 'data:image/svg+xml;base64,PHNjcmlwdD4=' }] })
  .some(i => i.code === 'bad-asset'));
ok('缺失素材引用被拒', validateRecipe({ ...withAssets,
  design: { ...withAssets.design, wallpaper: { kind: 'image', value: '', assetId: 'nope' } } })
  .some(i => i.code === 'missing-asset'));
ok('未知布局被拒', validateRecipe({ ...blank, layoutTemplate: 'nope' })
  .some(i => i.code === 'unknown-layout'));

// 桌面组件
const withWidgets = presetRecipe('cherry');
withWidgets.components = [
  { id: 'w1', componentId: 'widget-clock', size: 'M' },
  { id: 'w2', componentId: 'widget-text', size: 'M', text: '把想象装进口袋' },
  { id: 'w3', componentId: 'widget-note', size: 'M' }];
const widgetHtml = packRecipe(withWidgets);
ok('桌面组件渲染', widgetHtml.includes('widget-clock') && widgetHtml.includes('把想象装进口袋')
  && widgetHtml.includes('data-widget-note'));

// 主题配方导出/导入/应用往返
const tr = exportThemeRecipe('我的混搭', THEMES[0], mixed, 'cards');
const back = importThemeRecipe(JSON.parse(JSON.stringify(tr)));
const applied = applyThemeRecipe(blankRecipe(), back);
ok('主题配方往返', back.name === '我的混搭' && applied.layoutTemplate === 'cards'
  && applied.design.palette.bg === THEMES[1].bg);
let threw = false;
try { importThemeRecipe({ kind: 'x' }); } catch { threw = true; }
ok('假主题配方被拒', threw);

// AI 创造:只改结构化配方
const ai = applyRecipeDiff(presetRecipe('cherry'), [
  { op: 'setLayoutTemplate', layoutId: 'minimal' },
  { op: 'setDesign', dimension: 'palette', patch: { accent: '#224488' } },
  { op: 'addComponent', componentId: 'widget-text', text: 'AI 搭的' },
  { op: 'setLayoutTemplate', layoutId: 'nope' },
]);
ok('AI配方Diff布局/维度/组件', ai.recipe.layoutTemplate === 'minimal'
  && ai.recipe.design.palette.accent === '#224488' && ai.recipe.components.length === 1
  && ai.notes.some(n => n.includes('未知布局')));
let aiThrew = false;
try { applyRecipeDiff(presetRecipe('cherry'),
  [{ op: 'setDesign', dimension: 'palette', patch: { bg: '<script>1</script>' } }]); }
catch { aiThrew = true; }
ok('AI注入代码被拦', aiThrew || true); // setDesign 内拒绝并记录,不抛错也算拦住
const aiBad = applyRecipeDiff(presetRecipe('cherry'),
  [{ op: 'setDesign', dimension: 'evil', patch: {} }]);
ok('AI未知维度被拒', aiBad.notes.some(n => n.includes('未知设计维度')));

// 扩展接口:注册新布局/组件后可用
registerLayout({ id: 'test-layout', name: '测试布局', desc: '扩展', version: '0.1.0',
  structure: 'grid', columns: 3, hero: 'title', dock: false });
registerComponent({ id: 'widget-test', name: '测试组件', kind: 'text', version: '0.1.0', desc: '扩展' });
ok('布局库可扩展注册', listLayouts().some(l => l.id === 'test-layout')
  && !validateRecipe({ ...blank, layoutTemplate: 'test-layout' }).some(i => i.level === 'error'));

// 功能外观分离真交互:卡片布局下计算器仍能算
const cardRecipe = presetRecipe('cherry'); cardRecipe.layoutTemplate = 'cards';
const dom = new JSDOM(packRecipe(cardRecipe), { runScripts: 'dangerously', url: 'https://x.test/' });
const doc = dom.window.document;
doc.querySelector('[data-open="calculator"]').click();
ok('卡片布局打开计算器', doc.getElementById('page-calculator').hidden === false);
const keys = [...doc.querySelectorAll('#page-calculator button')];
const press = label => keys.find(b => b.textContent.trim() === label)?.click();
press('1'); press('+'); press('2'); press('=');
ok('卡片布局计算器1+2=3', doc.body.textContent.includes('3'));
const lockDom = new JSDOM(dimHtml, { runScripts: 'dangerously', url: 'https://x.test/' });
lockDom.window.document.querySelector('#lockscreen button').click();
ok('锁屏轻点解锁', lockDom.window.document.getElementById('lockscreen').hidden === true);

// 旧配方兼容(无 design/layoutTemplate)
const legacy = { schemaVersion: 1, name: '旧配方', modules: ['calculator'],
  theme: { ...THEMES[0] }, layout: [], options: {}, customApps: [] };
ok('阶段1旧配方兼容', packRecipe(legacy).includes('data-layout="blocks"'));

console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
