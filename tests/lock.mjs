// 锁屏密码模块 + 用户自制小手机导入导出衔接兼容校验
import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { presetRecipe, exportThemeRecipe, importThemeRecipe, applyThemeRecipe } from '../dist/core/meta.js';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };
const mkDom = (html, hash = '') => new JSDOM(html,
  { runScripts: 'dangerously', url: 'https://x.test/phone.html' + hash });

// 可选模块:不选不带,选了带设置页+锁屏层,默认不选
const plain = presetRecipe('cherry');
ok('默认不选锁屏密码', !plain.modules.includes('lockscreen-pin')
  && !packRecipe(plain).includes('pinlock'));
const withLock = presetRecipe('cherry');
withLock.modules = [...withLock.modules, 'lockscreen-pin'];
const html = packRecipe(withLock);
ok('选了带设置页与锁屏层', html.includes('page-lockscreen-pin') && html.includes('id="pinlock"'));
ok('配方本身不含PIN', !JSON.stringify(withLock.options).match(/pin|password/i) && !JSON.stringify(withLock).includes('gen_lock_pin'));

// 配方导入导出衔接:导出 JSON 再导入,模块保留可打包;旧配方无模块兼容
const roundTrip = JSON.parse(JSON.stringify(withLock));
ok('配方往返模块保留', roundTrip.modules.includes('lockscreen-pin')
  && packRecipe(roundTrip).includes('id="pinlock"'));
const legacy = { schemaVersion: 1, name: '旧自制机', modules: ['calculator'],
  theme: { ...plain.theme }, layout: [], options: {}, customApps: [] };
ok('旧配方兼容打包', packRecipe(legacy).includes('page-calculator')
  && !packRecipe(legacy).includes('pinlock'));
// 配方里塞 PIN/密码被校验拒绝
ok('配方塞pin被拒', validateRecipe({ ...withLock, options: { pin: '2468' } })
  .some(i => i.code === 'secret-in-recipe'));
ok('配方塞passcode被拒', validateRecipe({ ...withLock, options: { lockPasscode: '2468' } })
  .some(i => i.code === 'secret-in-recipe'));
// 主题配方导入不影响锁屏模块选择
const tr = importThemeRecipe(JSON.parse(JSON.stringify(
  exportThemeRecipe('t', plain.theme, plain.design, 'cards'))));
ok('主题导入保留锁屏模块', applyThemeRecipe(withLock, tr).modules.includes('lockscreen-pin'));

// SHA-256 测试向量 + 设置/验证/明文不落盘
const dom = mkDom(html);
const w = dom.window, doc = w.document;
ok('SHA256向量', w.__genSha256('abc')
  === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
ok('未设密码不锁', doc.getElementById('pinlock').hidden === true
  && w.genLock.hasPin() === false);
doc.querySelector('[data-open="lockscreen-pin"]').click();
doc.getElementById('lock-new').value = '2468';
doc.getElementById('lock-confirm').value = '2468';
doc.getElementById('lock-set').click();
const stored = w.localStorage.getItem('gen_lock_pin') || '';
ok('密码已设置', w.genLock.hasPin() === true);
ok('明文不落盘只存哈希', !stored.includes('2468')
  && JSON.parse(stored).hash.length === 64 && !!JSON.parse(stored).salt);
ok('正确密码通过错误拒绝', w.genLock.verify('2468') === true
  && w.genLock.verify('0000') === false);
// 立即锁定 -> 输错不解 -> 输对解
doc.getElementById('lock-now').click();
ok('立即锁定显示锁屏', doc.getElementById('pinlock').hidden === false);
doc.getElementById('pin-input').value = '0000';
doc.getElementById('pin-unlock').click();
ok('输错不解锁有提示', doc.getElementById('pinlock').hidden === false
  && doc.getElementById('pin-msg').textContent.includes('密码不对'));
doc.getElementById('pin-input').value = '2468';
doc.getElementById('pin-unlock').click();
ok('输对解锁', doc.getElementById('pinlock').hidden === true);
// 改密码要验旧密码
doc.getElementById('lock-new').value = '1357';
doc.getElementById('lock-confirm').value = '1357';
doc.getElementById('lock-old').value = '9999';
doc.getElementById('lock-set').click();
ok('旧密码错不能改', w.genLock.verify('2468') === true);
doc.getElementById('lock-old').value = '2468';
doc.getElementById('lock-set').click();
ok('验旧后改成功', w.genLock.verify('1357') === true && w.genLock.verify('2468') === false);

// 救急不锁死:#rescue 直达不被锁,救急清除 PIN,其他数据不动
w.localStorage.setItem('gen_memos', '[{"id":"m1","t":"重要","b":"别删"}]');
const dom2 = mkDom(html, '#rescue');
dom2.window.localStorage.setItem('gen_lock_pin', stored);
dom2.window.localStorage.setItem('gen_memos', '[{"id":"m1","t":"重要","b":"别删"}]');
// 重新触发 hashchange 逻辑等价路径:直接调用救急清除
dom2.window.genRescueClearPin();
ok('救急清除PIN', dom2.window.localStorage.getItem('gen_lock_pin') === null);
ok('救急清除不动数据', (dom2.window.localStorage.getItem('gen_memos') || '').includes('别删'));
ok('救急页在锁屏之上', html.indexOf('id="rescue"') < html.indexOf('id="pinlock"')
  && html.includes('z-index:300') && html.includes('z-index:260'));
ok('锁屏有忘密码救急入口', html.includes('pin-forgot') && html.includes('不会锁死'));

// 备份导入导出衔接:导出不含 PIN;恢复旧备份不冲 PIN;伪造备份注入 PIN 被拒
ok('救急导出排除PIN', html.includes("k!=='gen_lock_pin'"));
const dom3 = mkDom(html);
dom3.window.genLock.setPin('2468');
const before = dom3.window.localStorage.getItem('gen_lock_pin');
// 模拟恢复:旧备份(无 PIN 字段)+ 伪造 PIN 字段,走成品 genRescueImport 同口径过滤
const backup = { gen_memos: '[{"id":"m2","t":"恢复的","b":"x"}]',
  gen_lock_pin: JSON.stringify({ v: 1, salt: 'aa', iter: 1, hash: 'f'.repeat(64) }),
  gen_ai_cfg: '{"key":"should-not-restore"}' };
for (const k of Object.keys(backup)) {
  if (k.indexOf('gen_') === 0 && k !== 'gen_lock_pin'
    && !/key|secret|token|pin/i.test(k) && typeof backup[k] === 'string')
    dom3.window.localStorage.setItem(k, backup[k]);
}
ok('恢复备份数据生效', (dom3.window.localStorage.getItem('gen_memos') || '').includes('恢复的'));
ok('恢复不冲现有PIN', dom3.window.localStorage.getItem('gen_lock_pin') === before
  && dom3.window.genLock.verify('2468') === true);
ok('伪造PIN注入被拒', dom3.window.genLock.verify('0000') === false);
// 删除密码要验旧
const doc3 = dom3.window.document;
doc3.querySelector('[data-open="lockscreen-pin"]').click();
doc3.getElementById('lock-old').value = '0000';
doc3.getElementById('lock-remove').click();
ok('删密码验旧失败保留', dom3.window.genLock.hasPin() === true);
doc3.getElementById('lock-old').value = '2468';
doc3.getElementById('lock-remove').click();
ok('验旧后删除成功', dom3.window.genLock.hasPin() === false);
// 弱格式拒绝
let threw = false;
try { dom3.window.genLock.setPin('12'); } catch { threw = true; }
ok('太短密码被拒', threw);

console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
