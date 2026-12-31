import { packRecipe } from '../dist/core/pack.js';
import { validateRecipe } from '../dist/core/validate.js';
import { resolveModules } from '../dist/core/resolve.js';
import { applyRecipeDiff } from '../dist/core/ai-diff.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { presetRecipe, blankRecipe } from '../dist/core/meta.js';
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name); };
const base = { schemaVersion:1, name:'测试小手机', modules:['chat-core','calculator','memo'],
  theme:{ id:'cherry', name:'樱桃汽水', bg:'#fff6f0', surface:'#ffffff', text:'#40222a',
    muted:'#8a5a66', accent:'#d63a4e', onAccent:'#ffffff', radius:18 },
  layout:[], options:{}, customApps:[{ id:'a1', name:'我的页', icon:'⭐', kind:'note', body:'你好' }] };
const html1 = packRecipe(base), html2 = packRecipe(JSON.parse(JSON.stringify(base)));
ok('确定性打包逐字一致', html1 === html2 &&
  createHash('sha256').update(html1).digest('hex') === createHash('sha256').update(html2).digest('hex'));
ok('成品含救急页与授权声明', html1.includes('#rescue') && html1.includes('CC BY-NC'));
ok('成品含所选模块不含未选', html1.includes('计算器') && !html1.includes('page-clock'));
const r = resolveModules(['chat-core']);
ok('依赖自动补齐', r.modules.includes('identity-engine') && r.modules.includes('core-platform'));
ok('可选缺失显式降级', r.degraded.length > 0);
ok('配方含Key被拒', validateRecipe({ ...base, options:{ apiKey:'x' } }).some(i => i.code === 'secret-in-recipe'));
ok('未接入模块不可选', validateRecipe({ ...base, modules:['cottage'] }).some(i => i.code === 'unavailable-module'));
ok('自定义App注入代码被拒', validateRecipe({ ...base,
  customApps:[{ id:'x', name:'x', icon:'x', kind:'note', body:'<script>1</script>' }] })
  .some(i => i.code === 'custom-code'));
ok('低对比度警告', validateRecipe({ ...base, theme:{ ...base.theme, text:'#fff6f0' } })
  .some(i => i.code === 'contrast'));
const d = applyRecipeDiff(base, [{ op:'addModule', moduleId:'clock' },
  { op:'removeModule', moduleId:'core-platform' }, { op:'setName', name:'新名字' }]);
ok('AI Diff白名单+底线不可删', d.recipe.modules.includes('clock') && d.recipe.name === '新名字' &&
  d.notes.some(n => n.includes('不可移除')));
// 开关禁用态误导回归:底线模块必须在配方里显示已开启,界面不得用 disabled 假装关着
ok('预设/空白配方含系统底线已开启', ['core-platform','identity-engine'].every(id =>
  presetRecipe('cherry').modules.includes(id) && blankRecipe().modules.includes(id)));
const genHtml = readFileSync(new URL('../dist/generator.html', import.meta.url), 'utf8')
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
ok('选功能开关无禁用态误导', genHtml.includes('已锁定') && genHtml.includes('始终开启')
  && !genHtml.includes('disabled:!m.removable') && genHtml.includes('已加入'));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
