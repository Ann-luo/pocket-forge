import type { Recipe } from './types';
import { byId, esc } from './registry';
import { resolveModules } from './resolve';
import { validateRecipe, hasError } from './validate';
// 确定性打包:同配方+同注册表版本 => 逐字相同产物(不写时间戳/随机数)。
// 预览与导出共用此函数,保证所见即所得。成品单 HTML、离线可跑、含救急页。
export function packRecipe(r: Recipe): string {
  const issues = validateRecipe(r);
  if (hasError(issues)) throw new Error('配方校验未通过:' + issues.filter(i => i.level === 'error').map(i => i.message).join(';'));
  const { modules } = resolveModules(r.modules);
  const apps = modules.map(byId).filter(m => m?.runtime);
  const t = r.theme;
  const icons = apps.map(m => `<button class="icon" onclick="genOpen('${m!.id}')">${m!.icon}<span>${esc(m!.name)}</span></button>`).join('');
  const pages = apps.map(m => `<section id="page-${m!.id}" class="page" hidden>${m!.runtime}</section>`).join('\n');
  const custom = r.customApps.map(ca =>
    `<section class="page" hidden id="page-custom-${esc(ca.id)}"><div class="app"><h2>${esc(ca.icon)} ${esc(ca.name)}</h2><p>${esc(ca.body)}</p></div></section>`).join('\n');
  const customIcons = r.customApps.map(ca =>
    `<button class="icon" onclick="genOpen('custom-${esc(ca.id)}')">${esc(ca.icon)}<span>${esc(ca.name)}</span></button>`).join('');
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(r.name)}</title>
<!-- 由掌间造物 PocketForge 导出 · 模块:${modules.join(',')} · 授权 CC BY-NC 4.0,非商业使用,保留署名 -->
<style>
:root{--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--accent:${t.accent};--on-accent:${t.onAccent};--radius:${t.radius}px}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--bg);color:var(--text);min-height:100dvh}
header{padding:20px 16px 8px}h1{font-size:24px;margin:0}.muted{color:var(--muted);font-size:13px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:16px}
.icon{min-height:76px;border:0;border-radius:var(--radius);background:var(--surface);color:var(--text);font-size:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.icon span{font-size:12px}.page{padding:16px}.app{background:var(--surface);border-radius:var(--radius);padding:16px}
input,textarea{width:100%;padding:12px;border-radius:12px;border:1px solid var(--muted);background:var(--bg);color:var(--text);font-size:16px}
button{min-height:44px;border:0;border-radius:12px;background:var(--accent);color:var(--on-accent);padding:0 18px;font-size:15px}
.row{display:flex;gap:8px}.row input{flex:1}.big{font-size:34px;padding:16px 0}.log{max-height:46dvh;overflow:auto}
.log .me{text-align:right}.back{margin:0 16px}footer{padding:16px;color:var(--muted);font-size:12px}
#rescue{position:fixed;inset:0;background:var(--bg);padding:24px;z-index:99}
</style></head><body>
<header><h1>${esc(r.name)}</h1><p class="muted">我的小手机 · 离线可用</p></header>
<nav class="grid" id="desktop">${icons}${customIcons}</nav>
<button class="back" id="backbtn" hidden onclick="genHome()">← 回桌面</button>
${pages}
${custom}
<footer>本作品由掌间造物 PocketForge 创作,复用代码与素材遵循 CC BY-NC 4.0(非商业、保留署名);作者自创内容归作者本人。出问题时在地址后加 #rescue 打开救急页。</footer>
<div id="rescue" hidden><h2>🛟 救急页</h2><p>主界面出问题时,这里可以导出本地数据备份并重启。</p>
<button onclick="genRescueExport()">导出数据备份</button> <button onclick="location.hash='';location.reload()">重启</button></div>
<script>
function genEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function genOpen(id){document.getElementById('desktop').hidden=true;document.getElementById('backbtn').hidden=false;
document.querySelectorAll('.page').forEach(function(p){p.hidden=p.id!=='page-'+id;});}
function genHome(){document.getElementById('desktop').hidden=false;document.getElementById('backbtn').hidden=true;
document.querySelectorAll('.page').forEach(function(p){p.hidden=true;});}
function genRescueExport(){var data={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);
if(k.indexOf('gen_')===0&&!/key|secret|token/i.test(k))data[k]=localStorage.getItem(k);}
var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});var a=document.createElement('a');
a.href=URL.createObjectURL(blob);a.download='小手机救急备份.json';a.click();}
if(location.hash==='#rescue')document.getElementById('rescue').hidden=false;
</script></body></html>`;
}
