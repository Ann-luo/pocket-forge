// 掌间造物阶段1回归:五主题完整美术/对比度自动修正/成品真交互(jsdom 真点击)
import { packRecipe } from '../dist/core/pack.js';
import { THEMES, resolveTheme } from '../dist/core/themes.js';
import { contrast, fixContrast, contrastReport } from '../dist/core/color.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');

let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };
const base = { schemaVersion: 1, name: '测试小手机',
  modules: ['chat-core', 'calculator', 'memo', 'clock', 'calendar', 'ai-engine'],
  theme: { ...THEMES[0] }, layout: [{ moduleId: 'calculator', size: 'M' }], options: {},
  customApps: [
    { id: 'c1', name: '计数', icon: '⭐', kind: 'counter', body: '数一数' },
    { id: 'c2', name: '清单', icon: '⭐', kind: 'list', body: '买菜\n写作业' },
    { id: 'c3', name: '坏链接', icon: '⭐', kind: 'link', body: 'ftp://example.test/file' },
  ] };

// 五主题:令牌完整、插画内嵌、装饰不同、对比度达标
for (const t of THEMES) {
  const html = packRecipe({ ...base, theme: { ...t } });
  const r = contrastReport(resolveTheme(t));
  ok(`主题 ${t.name} 插画内嵌+装饰`, html.includes('data:image/') && html.includes(t.name));
  ok(`主题 ${t.name} 对比度>=4.5`, r.textOnBg >= 4.5 && r.mutedOnBg >= 4.5 && r.onAccent >= 4.5);
}
// 浅色按钮文字自动修正
const pale = { ...THEMES[0], accent: '#ffe9a8', onAccent: '#ffffff', text: '#f5e6d0', muted: '#efe0cc' };
const fixed = resolveTheme(pale);
ok('浅色按钮文字自动修正', contrast(fixed.onAccent, fixed.accent) >= 4.5 && fixed.accent === '#ffe9a8');
ok('浅色正文自动修正', contrast(fixed.text, fixed.bg) >= 4.5 && contrast(fixed.muted, fixed.bg) >= 4.5);
ok('fixContrast 已达标不乱改', fixContrast('#000000', '#ffffff') === '#000000');
// 阶段0旧配方兼容(只有基础令牌 + moon 旧 id)
const legacy = packRecipe({ ...base, theme: { id: 'moon', name: '月夜星尘', bg: '#10182e', surface: '#1b2745',
  text: '#eef2ff', muted: '#a9b6d8', accent: '#d9b45b', onAccent: '#231a05', radius: 16 } });
ok('阶段0旧配方可打包且补完整主题', legacy.includes('月夜星尘') && legacy.includes('data:image/webp'));
// 积木桌面/Dock/尺寸
const html = packRecipe(base);
ok('积木桌面+Dock+宽积木', html.includes('hero-clock') && html.includes('class="dock"') && html.includes('size-m'));
ok('成品不含未选模块页', !html.includes('page-music'));
ok('非 http 链接被拦截', html.includes('已拦截') && !html.includes('href="ftp:'));
let threw=false;try{packRecipe({...base,customApps:[{id:'x',name:'x',icon:'x',kind:'link',body:'javascript:alert(1)'}]});}catch(e){threw=true;}
ok('javascript: 链接配方被拒', threw);

// jsdom 真交互:计算器按键、聊天发送、备忘新建、日历备注、自定义计数/清单
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://example.test/phone.html' });
const { window } = dom; const d = window.document;
const click = el => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
click(d.querySelector('[data-open="calculator"]'));
ok('点桌面图标打开计算器', !d.getElementById('page-calculator').hidden && d.getElementById('home').hidden);
for (const k of ['1', '+', '2', '=']) click(d.querySelector(`[data-key="${k}"]`));
ok('计算器 1+2=3 真按键', d.getElementById('calc-expr').textContent === '3');
for (const k of ['C', '(', '2', '+', '3', ')', '×', '4', '=']) click(d.querySelector(`[data-key="${k}"]`));
ok('计算器 (2+3)×4=20', d.getElementById('calc-expr').textContent === '20');
ok('计算器历史落盘', (window.localStorage.getItem('gen_calc_hist') || '').includes('1+2'));
ok('安全求值口径 %', window.__genCalcEval('10%3') === 1 && window.__genCalcEval('50%') === 0.5);
click(d.querySelector('#page-calculator [data-home]'));
ok('返回桌面', !d.getElementById('home').hidden);
click(d.querySelector('[data-open="chat-core"]'));
d.getElementById('chatin').value = '你好';
click(d.getElementById('chat-send'));
ok('聊天发送出气泡', d.getElementById('chatlog').textContent.includes('你好'));
ok('AI 设置入口可见(统一设置)', !!d.getElementById('chat-settings'));
click(d.querySelector('#page-chat-core [data-home]'));
click(d.querySelector('[data-open="memo"]'));
click(d.getElementById('memo-new'));
d.getElementById('memo-title').value = '测试备忘';
d.getElementById('memo-body').value = '内容';
click(d.getElementById('memo-save'));
ok('备忘新建落盘', d.getElementById('memo-list').textContent.includes('测试备忘')
  && (window.localStorage.getItem('gen_memos') || '').includes('测试备忘'));
click(d.querySelector('#page-memo [data-home]'));
click(d.querySelector('[data-open="calendar"]'));
ok('日历月格渲染', d.querySelectorAll('.cal-day').length >= 28);
d.getElementById('cal-note').value = '生日';
click(d.getElementById('cal-save'));
ok('日历备注落盘', (window.localStorage.getItem('gen_calendar_notes') || '').includes('生日'));
click(d.querySelector('#page-calendar [data-home]'));
click(d.querySelector('[data-open="custom-c1"]'));
click(d.querySelector('[data-cnt="1"]')); click(d.querySelector('[data-cnt="1"]'));
ok('自定义计数器真计数', d.getElementById('cnt-c1').textContent === '2');
click(d.querySelector('#page-custom-c1 [data-home]'));
click(d.querySelector('[data-open="clock"]'));
click(d.querySelector('[data-ctab="sw"]'));
ok('时钟秒表页签切换', !d.querySelector('[data-cpane="sw"]').hidden);
window.close();
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
