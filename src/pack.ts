import { deskEditCss, deskEditScript } from './desktop-edit';
import {host} from './extensions.generated';
import { storageScript, transferScript } from './transfer';
import { skin, interactions } from './skin';
import { APP_CAPTIONS, appPolish } from './app-polish';
import type { Recipe, CustomApp } from './types';
import { byId, esc } from './registry';
import { resolveModules } from './resolve';
import { validateRecipe, hasError } from './validate';
import { resolveTheme } from './themes';
import { THEME_ART } from './art';
import { iconSvg } from './icons';
import { applyDesign, layoutById, defaultDesign } from './meta';
import { LOCK_CORE_SCRIPT, LOCK_OVERLAY, SETTINGS_RUNTIME } from './runtime';
import { resolveFeatures, assembleSettings, LEGACY_MEMORY_FEATURES } from './features';
import { MANUAL_SECTIONS, MODULE_HELP, MAINTENANCE_NOTICE } from './help';
import { wrapRecipe } from './compat';
import { desktopConfig, planDesktop, itemSpan, type DeskItem } from './desktop';
// 确定性打包:同配方+同注册表版本 => 逐字相同产物(不写时间戳/随机数)。
// 预览与导出共用此函数,保证所见即所得。成品单 HTML、离线可跑、含救急页。
// 阶段1:方案C积木桌面(时钟块+插画块+应用簇+Dock)、五主题完整令牌与装饰、
// 主题插画内嵌、对比度自动修正(resolveTheme 内完成)。

function customRuntime(ca: CustomApp): string {
  const id = esc(ca.id);
  if (ca.kind === 'counter') return `<div class="app center">
    <div class="counter-num" id="cnt-${id}">0</div>
    <div class="btn-row center"><button type="button" class="ghost-btn" data-cnt="-1">−1</button>
    <button type="button" class="primary-btn" data-cnt="1">+1</button>
    <button type="button" class="ghost-btn" data-cnt="0">清零</button></div>
    <p class="muted">${esc(ca.body)}</p></div>
    <script>(function(){var k='gen_custom_${id}';var n=+pfDB.getItem(k)||0;
    var el=document.getElementById('cnt-${id}');el.textContent=n;
    el.parentElement.addEventListener('click',function(ev){var b=ev.target.closest('[data-cnt]');if(!b)return;
    var d=+b.getAttribute('data-cnt');n=d===0?0:n+d;el.textContent=n;pfDB.setItem(k,String(n));});})();</script>`;
  if (ca.kind === 'list') {
    const items = ca.body.split('\n').map(s => s.trim()).filter(Boolean);
    return `<div class="app"><div id="list-${id}">${
      items.map((it, i) => `<label class="check-row"><input type="checkbox" data-li="${i}"> <span>${esc(it)}</span></label>`).join('')
      || '<p class="muted">这个清单还是空的。</p>'}</div></div>
    <script>(function(){var k='gen_custom_${id}';var done={};
    try{done=JSON.parse(pfDB.getItem(k)||'{}');}catch(e){}
    document.querySelectorAll('#list-${id} [data-li]').forEach(function(c){
      c.checked=!!done[c.getAttribute('data-li')];
      c.addEventListener('change',function(){done[c.getAttribute('data-li')]=c.checked;
        pfDB.setItem(k,JSON.stringify(done));});});})();</script>`;
  }
  if (ca.kind === 'link') {
    const url = /^https?:\/\//i.test(ca.body.trim()) ? ca.body.trim() : '';
    return `<div class="app center"><p>${esc(ca.body)}</p>${
      url ? `<a class="primary-btn link-btn" href="${esc(url)}" target="_blank" rel="noopener">打开链接</a>`
          : '<p class="muted">链接不是 http/https 地址,已拦截。</p>'}</div>`;
  }
  return `<div class="app"><p class="note-body">${esc(ca.body)}</p></div>`;
}

export function packRecipe(r0: Recipe, space=''): string {
  // 旧配方迁移:记忆宫殿一个开关完整常开,旧子开关/档位字段清掉再打包
  const js = (v:unknown) => JSON.stringify(v).replace(/</g,'\\u003c');
  const r: Recipe = { ...r0,
    features: (r0.features || []).filter(id => !LEGACY_MEMORY_FEATURES.includes(id)),
    hiddenSettings: (r0.hiddenSettings || []).filter(id => id !== 'memory-tier'),
    options: Object.fromEntries(Object.entries(r0.options || {})
      .filter(([k]) => k !== 'memory-tier')) };
  if ((r0.features || []).some(id => LEGACY_MEMORY_FEATURES.includes(id)) &&
      !r.modules.includes('memory-engine')) r.modules = [...r.modules, 'memory-engine'];
  const issues = validateRecipe(r);
  if (hasError(issues)) throw new Error('配方校验未通过:' + issues.filter(i => i.level === 'error').map(i => i.message).join(';'));
  const featRes = resolveFeatures(r.modules, r.features || []);
  const { modules } = resolveModules(featRes.modules);
  const features = featRes.features;
  const settingDefs = assembleSettings(modules, features, r.hiddenSettings || [], r.options || {});
  const desktop = desktopConfig(r);
  const apps = modules.map(byId).filter(m => m?.runtime);
  const design = r.design || defaultDesign();
  const layoutTpl = layoutById(r.layoutTemplate) || layoutById('blocks')!;
  const t = applyDesign(resolveTheme(r.theme), r.design);
  const assetById = new Map((r.assets || []).map(a => [a.id, a]));
  const art = (t.art && THEME_ART[t.art]) || '';
  const aiOn = modules.includes('ai-engine');
  const lockOn = modules.includes('lockscreen-pin');
  const sizeOf = new Map((r.layout || []).map(l => [l.moduleId, l.size]));
  const ordered = [...apps].sort((a, b) => {
    const ia = (r.layout || []).findIndex(l => l.moduleId === a!.id);
    const ib = (r.layout || []).findIndex(l => l.moduleId === b!.id);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  const nameOf = (id: string, fallback: string) =>
    (r.iconStyles?.[id]?.name || '').trim() || fallback;
  const tile = (id: string, rawName: string, iconName: string, size: string, span = 1) => {
    const name = nameOf(id, rawName);
    const ist = r.iconStyles?.[id] || {};
    const shapeRadius = { circle:'50%', squircle:'32%', rounded:'18px', square:'6px' }[ist.shape as 'circle'|'squircle'|'rounded'|'square'] || '';
    const imgStyle = [shapeRadius ? `border-radius:${shapeRadius}` : '',
      ist.color ? `background:${ist.color}` : '', ist.ink ? `color:${ist.ink}` : '']
      .filter(Boolean).join(';');
    const ov = design.iconOverrides?.[id];
    const ovAsset = ov ? assetById.get(ov) : undefined;
    const img = ovAsset && ovAsset.kind === 'image'
      ? `<img class="tile-custom-icon" src="${ovAsset.dataUrl}" alt="">`
      : iconSvg(iconName, 96);
    const arrow = layoutTpl.structure === 'list' ? '<span class="tile-arrow">›</span>' : '';
    const desc = layoutTpl.structure === 'cards' ? '<span class="tile-desc">点开使用</span>' : '';
    return `<button type="button" class="tile size-${size.toLowerCase()}" style="--desk-span:${span}" data-open="${esc(id)}" aria-label="打开${esc(name)}">
      <span class="tile-img"${imgStyle ? ` style="${imgStyle}"` : ''}>${img}</span><span class="tile-label">${esc(name)}</span>${desc}${arrow}</button>`;
  };
  // 保留原模块、组件 DOM/存档键；只由共享规划器决定每页归属和网格。
  const tileOf = (item: DeskItem,cols:number) => {
    const id=item.id, span=itemSpan(item,cols);
    if(item.kind==='component'){
      const c=(r.components||[]).find(x=>x.id===id);
      if(!c)return '';
      const sz='size-'+(c.size||'M').toLowerCase();
      const attrs=`class="widget ${sz}" data-desk-component="${esc(c.id)}" style="--desk-span:${span}"`;
      if(c.componentId==='widget-clock')
        return `<div ${attrs.replace('widget ','widget widget-clock ')}><div class="widget-time" data-widget-clock>--:--</div><div class="muted" data-widget-date></div></div>`;
      if(c.componentId==='widget-art'){
        const a=c.assetId?assetById.get(c.assetId):undefined, src=a?.dataUrl||art;
        return `<div ${attrs.replace('widget ','widget widget-art ')}>${src?`<img src="${src}" alt="桌面插画组件">`:'<span class="muted">插画组件</span>'}</div>`;
      }
      if(c.componentId==='widget-note')
        return `<div ${attrs.replace('widget ','widget widget-note ')}><label>便签<textarea data-widget-note="${esc(c.id)}" rows="3" placeholder="写点什么…"></textarea></label></div>`;
      return `<div ${attrs.replace('widget ','widget widget-text ')}>${esc(c.text||'把想象装进口袋。')}</div>`;
    }
    if(id==='settings')return tile('settings','设置','gear','S',span);
    const m=ordered.find(x=>x!.id===id);
    if(m)return tile(m.id,m.name,m.iconName||'sparkle',sizeOf.get(m.id)||'S',span);
    const ca=r.customApps.find(c=>'custom-'+c.id===id);
    return ca?tile(id,ca.name,'star','S',span):'';
  };
  const deskPages=planDesktop(r,modules);
  const scroll=desktop.mode==='scroll';
  const multi=!scroll&&deskPages.length>1;
  const pageContent=deskPages.map((pg,i)=>{
    const g=pg.grid;
    return `<section class="desk-page" data-desk-page="${i}" data-desk-id="${esc(pg.id)}" data-desk-name="${esc(pg.name)}" style="--cols:${g.cols};--rows:${g.rows};--gap:${g.gap}px;--pad:${g.padding}px;--icon-size:${g.iconSize}px"${desktop.mode==='category'&&i>0?' hidden':''}>
      ${!scroll||deskPages.length>1?`<div class="desk-page-name">${esc(pg.name)}</div>`:''}
      <nav class="grid" aria-label="${esc(pg.name)}">${pg.items.map(it=>tileOf(it,g.cols)).join('')}</nav>
      ${pg.items.length?'':'<p class="desk-empty muted">这一页暂时是空的，可回生成器分配应用或组件。</p>'}
      </section>`;
  }).join('');
  const tiles=(desktop.mode==='category'?`<div class="desk-tabs" role="tablist" aria-label="桌面分类">${deskPages.map((pg,i)=>`
      <button type="button" role="tab" aria-selected="${i===0}" class="chip-btn${i===0?' on':''}" data-desk-tab="${i}">${esc(pg.name)}</button>`).join('')}</div>`:'')
    +`<div class="desk-pages mode-${desktop.mode}" aria-label="桌面分页"${scroll?'':' tabindex="0"'}>${pageContent}</div>`
    +(!scroll?`<div class="desk-nav" aria-label="桌面翻页">
      <button class="desk-arrow" type="button" data-desk-step="-1" aria-label="上一桌面页" disabled>‹</button>
      <div class="desk-position"><span class="desk-count" aria-live="polite">1 / ${deskPages.length}</span>
      ${multi?`<div class="desk-dots">${deskPages.map((pg,i)=>`<button type="button" class="desk-dot${i===0?' on':''}" data-desk-go="${i}" aria-label="第 ${i+1} 页 ${esc(pg.name)}"${i===0?' aria-current="page"':''}><i></i></button>`).join('')}</div>`:''}</div>
      <button class="desk-arrow" type="button" data-desk-step="1" aria-label="下一桌面页"${multi?'':' disabled'}>›</button>
      </div>`:'');
  const dockApps = ordered.slice(0, 4);
  const dock = dockApps.map(m =>
    `<button type="button" class="dock-item" data-open="${esc(m!.id)}" aria-label="打开${esc(nameOf(m!.id, m!.name))}">${iconSvg(m!.iconName || 'sparkle', 26)}<span>${esc(nameOf(m!.id, m!.name))}</span></button>`).join('');
  const pages = ordered.map(m =>
    `<section id="page-${m!.id}" class="page" data-app="${m!.id}" hidden>
      <div class="app-head"><button type="button" class="back-btn" data-home aria-label="回桌面">${iconSvg('back', 20)}</button>
      <span class="app-head-icon">${iconSvg(m!.iconName || 'sparkle', 22)}</span><div class="app-head-title"><h2>${esc(nameOf(m!.id, m!.name))}</h2><small>${esc(APP_CAPTIONS[m!.id] || '本地应用')}</small></div></div>
      ${m!.runtime}</section>`).join('\n');
  const settingsPage = `<section id="page-settings" class="page" data-app="settings" hidden>
      <div class="app-head"><button type="button" class="back-btn" data-home aria-label="回桌面">${iconSvg('back', 20)}</button>
      <span class="app-head-icon">${iconSvg('gear', 22)}</span><div class="app-head-title"><h2>设置</h2><small>${APP_CAPTIONS.settings}</small></div></div>
      <div class="app" id="pf-direct-backup"><div class="sub-title">导入与导出</div><p class="muted">这里是掌间造物生成的小手机（生成版）。整机私人备份仅用于生成版恢复，包含应用、话题与桌面布局，不含 AI/语音密钥和 PIN。小手机（p-ent-phone）是安染另一个独立项目，不用安装；两边的部分数据互通请看下方数据迁移说明。</p><div class="btn-row"><button type="button" class="primary-btn" onclick="genRescueExport()">导出整机备份</button><label class="ghost-btn file-btn">导入备份<input type="file" accept=".json,application/json" hidden onchange="genRescueImport(this,'pf-backup-status')"></label></div><div class="btn-row"><button type="button" class="ghost-btn" onclick="pfDeskExport()">导出桌面布局</button><label class="ghost-btn file-btn">导入桌面布局<input type="file" accept=".json,application/json" hidden onchange="pfDeskImport(this)"></label></div><p id="pf-backup-status" role="status" class="muted"></p></div>
      <button type="button" class="transfer" onclick="document.getElementById('rescue').hidden=false">${iconSvg('folder',24)}<span><b>数据迁移与备份</b><small>详细操作 · 小手机（p-ent-phone）互通 · 救急页</small></span>›</button>
      ${SETTINGS_RUNTIME}
      <details class="app manual-app"><summary>说明书 · 这台小手机每个功能干什么</summary>
      ${MODULE_HELP.filter(h => h.id==='settings' || modules.includes(h.id) || (h.id==='custom' && r.customApps.length))
        .map(h => `<p class="manual-line"><b>${esc(h.name)}</b>:${esc(h.what)}。${esc(h.how)}</p>`).join('')}
      ${MANUAL_SECTIONS.map(sec => `<div class="sub-title">${esc(sec.title)}</div>` +
        sec.lines.map(l => `<p class="manual-line">${esc(l)}</p>`).join('')).join('')}
      <div class="sub-title">声明</div>
      ${MAINTENANCE_NOTICE.map(l => `<p class="manual-line">${esc(l)}</p>`).join('')}
      </details></section>`;
  const customPages = r.customApps.map(ca =>
    `<section id="page-custom-${esc(ca.id)}" class="page" data-app="custom" hidden>
      <div class="app-head"><button type="button" class="back-btn" data-home aria-label="回桌面">${iconSvg('back', 20)}</button>
      <span class="app-head-icon">${iconSvg('star', 22)}</span><div class="app-head-title"><h2>${esc(ca.name)}</h2><small>我的创作 · 本地小页</small></div></div>
      ${customRuntime(ca)}</section>`).join('\n');
  const decorCss: Record<string, string> = {
    cherry: `.decor-band{background:repeating-linear-gradient(0deg,rgba(214,58,58,.16) 0 14px,transparent 14px 28px),repeating-linear-gradient(90deg,rgba(214,58,58,.16) 0 14px,transparent 14px 28px),var(--surface)}
      .tile:nth-child(odd) .tile-img{background:radial-gradient(circle at 35% 30%,#e85454,#c92f2f);color:#fff6ec;border-color:transparent}
      .dock{background:linear-gradient(180deg,rgba(255,240,230,.97),rgba(251,217,210,.97))}`,
    moonlight: `.decor-band{background:radial-gradient(120% 160% at 85% 0%,#27436e,#081630)}
      .tile-img{box-shadow:0 0 0 1px rgba(232,200,122,.25),0 6px 18px rgba(0,0,0,.35)}
      .hero-time{text-shadow:0 2px 14px rgba(232,200,122,.35)}`,
    matcha: `.decor-band{background:linear-gradient(165deg,#f7f4e3,#dde5c3)}
      .tile-img{border-radius:26px}.app{border-radius:26px}`,
    pixel: `.decor-band{background:linear-gradient(180deg,#3b2566,#1c113e)}
      .tile-img{border-width:2px;box-shadow:3px 3px 0 rgba(0,0,0,.35)}
      .hero-time{letter-spacing:2px;text-shadow:3px 3px 0 rgba(0,0,0,.4)}
      .primary-btn,.chip-btn,.calc-key{box-shadow:3px 3px 0 rgba(0,0,0,.3)}`,
    mist: `.decor-band{background:linear-gradient(180deg,#eef4f8,#cfdfeb)}
      .tile-img svg{stroke-width:1.2}.app{box-shadow:0 10px 30px rgba(80,120,155,.12)}`,
    none: '',
  };
  if (/[<>]/.test(JSON.stringify([t,r.design?.typography,r.design?.bubble,r.design?.decor,r.desktop?.internalDensity,r.desktop?.mode]))) throw Error('样式中存在不支持的标记');
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(r.name)}</title>
<!-- 由掌间造物 PocketForge 导出 · 主题:${esc(t.name)} · 布局:${esc(layoutTpl.name)} · 模块:${modules.join(',')} · 授权 CC BY-NC 4.0,非商业使用,保留署名 -->
<style>
:root{--bg:${t.bg};--surface:${t.surface};--text:${t.text};--muted:${t.muted};--accent:${t.accent};--on-accent:${t.onAccent};
--tile:${t.tile};--tile-border:${t.tileBorder};--icon-ink:${t.iconInk};--hero-ink:${t.heroInk};
--bubble-self:${t.bubbleSelf};--bubble-other:${t.bubbleOther};--header-bg:${t.headerBg};--input-bg:${t.inputBg};
--dock-bg:${t.dockBg};--radius:${t.radius}px;--tile-radius:${t.tileRadius};--font-display:${t.fontDisplay};
--gap:${desktop.gap}px;--pad:${desktop.padding}px;
--bubble-radius:${design.bubble?.radius ?? 18}px;--type-scale:${design.typography?.scale ?? 1};
--desk-glyph:${Math.max(33,Math.min(70,Math.round((design.iconography?.size||60)*.83)))}%;--icon-size:${desktop.iconSize}px;--rows:${desktop.rows};--decor-opacity:${design.decor?.intensity ?? 1};--cols:${desktop.cols}}
*{box-sizing:border-box}html,body{margin:0;padding:0;max-width:100%;overflow-x:clip}
body{font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:var(--bg);color:var(--text);min-height:100dvh}
button{font:inherit;cursor:pointer;color:inherit}
.muted{color:var(--muted);font-size:13px;line-height:1.6}.center{text-align:center}
.sub-title{font-size:13px;color:var(--muted);margin:14px 0 8px;font-weight:600}
.decor-band{height:14px}
.status{display:flex;justify-content:space-between;padding:10px 18px 0;font-size:13px;color:var(--muted)}
.desktop{padding:8px 16px 110px;max-width:min(560px,100vw);margin:0 auto;width:100%}
.hero{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;margin:10px 0 14px;height:152px;max-width:100%}
.hero.no-art{grid-template-columns:minmax(0,1fr);height:auto;min-height:128px}.hero.no-art .hero-art{display:none}
.hero-clock{background:var(--surface);border:1px solid var(--tile-border);border-radius:var(--radius);padding:16px;display:flex;flex-direction:column;justify-content:center}
.hero-time{font-family:var(--font-display);font-size:clamp(28px,10vw,44px);white-space:nowrap;line-height:1;color:var(--hero-ink);font-weight:700}
.hero-date{color:var(--muted);font-size:13px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hero-name{font-family:var(--font-display);font-size:15px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hero-art{border-radius:var(--radius);overflow:hidden;border:1px solid var(--tile-border);background:var(--tile);position:relative}
.hero-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:14px 10px;width:100%;max-width:100%}
.tile{border:0;background:transparent;display:flex;flex-direction:column;align-items:center;gap:6px;padding:2px;min-height:84px;min-width:0;max-width:100%}
.tile.size-m{grid-column:span 2}.tile.size-l{grid-column:span 2}.tile.size-xl{grid-column:1/-1}
.tile.size-m .tile-img,.tile.size-l .tile-img,.tile.size-xl .tile-img{width:100%;height:64px}
.tile-img{width:60px;height:60px;border-radius:var(--tile-radius);background:linear-gradient(160deg,var(--surface),var(--tile));
border:1px solid var(--tile-border);color:var(--icon-ink);display:flex;align-items:center;justify-content:center;
box-shadow:0 6px 16px rgba(0,0,0,.08);transition:transform .15s}
.tile:active .tile-img{transform:scale(.93)}
.tile-label{font-size:12px;color:var(--text);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dock{position:fixed;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));max-width:536px;margin:0 auto;
background:var(--dock-bg);backdrop-filter:blur(14px);border:1px solid var(--tile-border);border-radius:26px;
display:grid;grid-template-columns:repeat(${Math.max(dockApps.length, 1)},1fr);padding:8px 6px;z-index:20}
.dock-item{border:0;background:transparent;color:var(--icon-ink);display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;min-height:52px;justify-content:center}
.dock-item span{color:var(--text)}
.page{max-width:560px;margin:0 auto;padding:0 14px 40px}
.app-head{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:10px;height:56px;
background:var(--header-bg);backdrop-filter:blur(12px);margin:0 -14px;padding:0 14px;border-bottom:1px solid var(--tile-border)}
.app-head h2{font-size:18px;margin:0;font-family:var(--font-display)}
.app-head-icon{color:var(--icon-ink);display:flex}
.back-btn{width:42px;height:42px;border-radius:50%;border:1px solid var(--tile-border);background:var(--surface);color:var(--text);display:flex;align-items:center;justify-content:center}
.app{background:var(--surface);border:1px solid var(--tile-border);border-radius:var(--radius);padding:16px;margin-top:14px}
input,textarea{width:100%;padding:12px;border-radius:12px;border:1px solid var(--tile-border);background:var(--input-bg);color:var(--text);font-size:16px;margin:6px 0}
label{display:block;font-size:13px;color:var(--muted);margin:10px 0}
.primary-btn{min-height:46px;border:0;border-radius:14px;background:var(--accent);color:var(--on-accent);padding:0 20px;font-size:15px;font-weight:600}
.ghost-btn{min-height:42px;border:1px solid var(--tile-border);border-radius:12px;background:var(--surface);color:var(--text);padding:0 14px;font-size:14px}
.ghost-btn.danger{color:#c0392b}
.chip-btn{min-height:40px;border:1px solid var(--tile-border);border-radius:999px;background:var(--tile);color:var(--text);padding:0 16px}
.btn-row{display:flex;gap:8px;align-items:center;margin:10px 0;flex-wrap:wrap}.btn-row.center{justify-content:center}
.btn-row input{flex:1;width:auto}
.link-btn{display:inline-flex;align-items:center;text-decoration:none}
footer{padding:18px 16px 120px;color:var(--muted);font-size:12px;line-height:1.7;max-width:560px;margin:0 auto}
.empty-state{text-align:center;color:var(--muted);padding:28px 12px}.empty-icon{font-size:36px;margin-bottom:8px}
.list-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--tile-border)}
.check-row{display:flex;gap:10px;align-items:center;font-size:16px;color:var(--text);padding:10px 0;border-bottom:1px solid var(--tile-border)}
.check-row input{width:22px;height:22px;flex:none}
.counter-num{font-size:64px;font-family:var(--font-display);color:var(--hero-ink);padding:12px 0}
.note-body{white-space:pre-wrap;line-height:1.8}
.chat-head{display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--tile-border)}
.avatar{width:46px;height:46px;border-radius:50%;background:var(--accent);color:var(--on-accent);display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:700;flex:none}
.chat-head-main{flex:1;min-width:0}.chat-name{font-weight:700;font-size:17px}
.chat-sign{color:var(--muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chatlog{max-height:52dvh;overflow:auto;padding:14px 2px;display:flex;flex-direction:column;gap:8px}
.bubble-row{display:flex}.bubble-row.me{justify-content:flex-end}
.bubble{max-width:78%;padding:10px 14px;border-radius:18px;line-height:1.55;white-space:pre-wrap;word-break:break-word;background:var(--bubble-other);border:1px solid var(--tile-border)}
.bubble-row.me .bubble{background:var(--bubble-self);border-bottom-right-radius:6px}
.bubble-row.ai .bubble{border-bottom-left-radius:6px}.bubble.typing{color:var(--muted)}
.chat-input-row{display:flex;gap:8px;align-items:center;padding-top:10px;border-top:1px solid var(--tile-border)}
.chat-input-row input{flex:1;margin:0}.send-btn{flex:none}
.ai-box{border:1px dashed var(--tile-border);border-radius:14px;padding:12px;margin:10px 0}
.calc-display{background:var(--input-bg);border:1px solid var(--tile-border);border-radius:16px;padding:16px;text-align:right;min-height:96px}
.calc-expr{font-size:36px;font-family:var(--font-display);word-break:break-all;line-height:1.2}
.calc-res{color:var(--muted);font-size:16px;min-height:24px}
.calc-pad{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}
.calc-key{min-height:58px;border:1px solid var(--tile-border);border-radius:16px;background:var(--tile);color:var(--text);font-size:21px}
.calc-key.op{color:var(--icon-ink);font-weight:700}.calc-key.fn{color:var(--muted)}
.calc-key.eq{grid-column:span 4;background:var(--accent);color:var(--on-accent);font-weight:700}
.calc-key:active{transform:scale(.96)}
.calc-hist{display:flex;flex-direction:column;gap:6px}
.hist-item{text-align:left;border:0;background:transparent;color:var(--muted);padding:8px 4px;font-size:15px;border-bottom:1px solid var(--tile-border)}
.seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:var(--input-bg);border-radius:14px;padding:5px;margin-bottom:16px}
.seg button{min-height:42px;border:0;border-radius:10px;background:transparent;color:var(--muted);font-size:15px}
.seg button.on{background:var(--surface);color:var(--text);font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.clock-big{font-family:var(--font-display);font-size:56px;text-align:center;color:var(--hero-ink);padding:22px 0 8px;line-height:1.1}
.cal-head{display:flex;align-items:center;gap:8px}.cal-title{flex:1;text-align:center;font-size:18px;font-weight:700;font-family:var(--font-display)}
.cal-week,.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}
.cal-week{color:var(--muted);font-size:12px;margin:12px 0 6px}
.cal-day{position:relative;min-height:46px;border:0;border-radius:12px;background:transparent;color:var(--text);font-size:16px}
.cal-day.today{outline:2px solid var(--accent);outline-offset:-2px}
.cal-day.sel{background:var(--accent);color:var(--on-accent);font-weight:700}
.cal-dot{position:absolute;left:50%;bottom:6px;width:6px;height:6px;border-radius:50%;background:var(--accent);transform:translateX(-50%)}
.cal-day.sel .cal-dot{background:var(--on-accent)}
.memo-card{border:1px solid var(--tile-border);border-radius:16px;padding:14px;margin:10px 0;background:var(--surface)}
.memo-card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.memo-card p{white-space:pre-wrap;line-height:1.65;margin:8px 0 0;color:var(--text)}
#toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(16px);
background:var(--text);color:var(--bg);padding:11px 20px;border-radius:999px;font-size:14px;opacity:0;pointer-events:none;transition:.25s;z-index:200;max-width:88vw;text-align:center}
#toast.show{opacity:1;transform:translateX(-50%)}
#rescue{position:fixed;inset:0;background:var(--bg);color:var(--text);padding:28px 20px;z-index:300;overflow:auto}
${(() => { const fa = design.typography?.fontAssetId ? assetById.get(design.typography.fontAssetId) : undefined;
    return fa && fa.kind === 'font'
      ? `@font-face{font-family:'PocketForgeCustom';src:url(${fa.dataUrl}) format('${fa.dataUrl.includes('woff2') ? 'woff2' : fa.dataUrl.includes('woff') ? 'woff' : 'truetype'}');font-display:swap}
         body{font-family:'PocketForgeCustom',system-ui,sans-serif}` : ''; })()}
${design.wallpaper?.kind === 'image' && design.wallpaper.assetId && assetById.get(design.wallpaper.assetId)
    ? `body{background-image:url(${assetById.get(design.wallpaper.assetId)!.dataUrl});background-size:cover;background-position:center;background-attachment:fixed}`
    : design.wallpaper?.kind === 'gradient' && /^[a-z0-9#(),.%\s-]+$/i.test(design.wallpaper.value)
    ? `body{background:${design.wallpaper.value}}`
    : design.wallpaper?.kind === 'color' && /^#[0-9a-f]{6}$/i.test(design.wallpaper.value)
    ? `body{background:${design.wallpaper.value}}` : ''}
${design.motion?.level === 'none' ? '*{transition:none!important;animation:none!important}' : ''}
${design.navigation?.style === 'none' ? '.dock{display:none}' : ''}
${design.navigation?.labels === false ? '.dock-item span{display:none}' : ''}
${design.card?.shadow === 'none' ? '.app,.tile-img,.hero-clock{box-shadow:none}' :
  design.card?.shadow === 'hard' ? '.app,.tile-img{box-shadow:4px 4px 0 rgba(0,0,0,.28)}' : ''}
${design.card?.border === 'none' ? '.app,.tile-img,.hero-clock{border-color:transparent}' :
  design.card?.border === 'bold' ? '.app,.tile-img{border-width:2.5px}' : ''}
.decor-band{opacity:var(--decor-opacity)}
.grid{gap:var(--gap)} .desktop{padding-left:var(--pad);padding-right:var(--pad)}
body{font-size:calc(16px * var(--type-scale))}
.tile-img{width:min(var(--icon-size),100%);height:auto;aspect-ratio:1;max-height:var(--icon-size)}
.tile-custom-icon{width:100%;height:100%;object-fit:cover;border-radius:inherit}
.bubble{border-radius:var(--bubble-radius)}
.widget{background:var(--surface);border:1px solid var(--tile-border);border-radius:var(--radius);
padding:16px;margin:0 0 var(--gap);overflow:hidden}
.widget-art{padding:0;height:150px}.widget-art img{width:100%;height:100%;object-fit:cover;display:block}
.widget-time{font-family:var(--font-display);font-size:42px;color:var(--hero-ink);font-weight:700;line-height:1.1}
.widget-text{font-family:var(--font-display);font-size:19px;line-height:1.6}
.widget-note textarea{margin:6px 0 0}
.widget.size-s{width:48%}.widget.size-m{width:100%}.widget.size-l{width:100%;min-height:170px}
.widget.size-xl{width:100%;min-height:220px}
${design.motion?.level === 'lively' ? '.tile{transition:transform .25s cubic-bezier(.34,1.56,.64,1)}.tile:hover{transform:translateY(-3px)}.hero-art img{animation:pfFloat 5s ease-in-out infinite}@keyframes pfFloat{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}' : ''}
${design.spacing?.density === 'compact' ? '.desktop{padding-top:0}.tile{min-height:72px}.app{padding:12px}' :
  design.spacing?.density === 'roomy' ? '.tile{min-height:98px}.app{padding:22px}' : ''}
/* 布局模板结构(与功能分离:同一批 App,不同结构) */
body[data-layout="grid"] .hero{grid-template-columns:1fr;height:auto}
body[data-layout="grid"] .hero-art{display:none}
body[data-layout="cards"] .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
body[data-layout="cards"] .tile{background:var(--surface);border:1px solid var(--tile-border);
border-radius:var(--radius);padding:18px 14px;align-items:flex-start;text-align:left;min-height:118px}
body[data-layout="cards"] .tile.size-m,body[data-layout="cards"] .tile.size-l{grid-column:span 2}
body[data-layout="cards"] .tile-desc{color:var(--muted);font-size:12.5px}
.tile-desc{display:none} body[data-layout="cards"] .tile-desc{display:block}
body[data-layout="minimal"] .grid{grid-template-columns:minmax(0,1fr);gap:2px}
body[data-layout="minimal"] .tile{flex-direction:row;justify-content:flex-start;min-height:56px;
border-bottom:1px solid var(--tile-border);border-radius:0;padding:8px 4px}
body[data-layout="minimal"] .tile-img{width:34px;height:34px;border:0;background:transparent;box-shadow:none}
body[data-layout="minimal"] .tile-label{font-size:17px}
body[data-layout="minimal"] .hero{grid-template-columns:1fr;height:auto}
body[data-layout="minimal"] .hero-art,body[data-layout="minimal"] .decor-band{display:none}
body[data-layout="minimal"] .hero-clock{border:0;background:transparent;padding:26px 4px}
body[data-layout="minimal"] .hero-time{font-size:64px}
body[data-layout="list"] .grid{grid-template-columns:minmax(0,1fr);gap:10px}
body[data-layout="list"] .tile{flex-direction:row;justify-content:flex-start;background:var(--surface);
border:1px solid var(--tile-border);border-radius:var(--radius);padding:12px 16px;min-height:72px;text-align:left}
body[data-layout="list"] .tile-label{font-size:16px;flex:1}
.tile-arrow{display:none;color:var(--muted);font-size:22px}
body[data-layout="list"] .tile-arrow{display:block}
body[data-layout="list"] .hero{grid-template-columns:1fr;height:auto}
body[data-layout="list"] .hero-art{display:none}
${design.navigation?.style === 'floating' ? '.dock{left:44px;right:44px;border-radius:999px;box-shadow:0 16px 36px rgba(0,0,0,.22)}' : ''}
${design.navigation?.style === 'bar' ? '.dock{left:0;right:0;bottom:0;border-radius:0;max-width:none;border-left:0;border-right:0;border-bottom:0}' : ''}
${design.bubble?.tail === 'sharp' ? '.bubble-row.me .bubble{border-bottom-right-radius:2px}.bubble-row.ai .bubble{border-bottom-left-radius:2px}' :
  design.bubble?.tail === 'none' ? '.bubble{border-radius:var(--bubble-radius)!important}' : ''}
#lockscreen{position:fixed;inset:0;z-index:250;background:var(--bg);color:var(--text);
display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:28px;text-align:center}
#lockscreen[hidden]{display:none}
${lockOn ? `#pinlock{position:fixed;inset:0;z-index:260;background:var(--bg);color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:28px;text-align:center}#pinlock[hidden]{display:none}#pinlock input{max-width:280px;text-align:center;font-size:22px;letter-spacing:6px}#pinlock a{color:var(--muted);font-size:14px}#pinlock.shake{animation:pfShake .35s}@keyframes pfShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}` : ''}
.lock-time{font-family:var(--font-display);font-size:68px;color:var(--hero-ink);font-weight:700;line-height:1}
.desk-pages{width:100%;max-width:100%}
.desk-pages.mode-swipe{display:flex;overflow-x:auto;touch-action:pan-x;cursor:grab;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0;padding:0;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
.desk-pages.mode-swipe::-webkit-scrollbar{display:none}
.desk-pages.mode-swipe .desk-page{flex:0 0 100%;width:100%;max-width:100%;min-width:0;touch-action:pan-x;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;padding-right:0}
.desk-page-name{font-family:var(--font-display);font-weight:700;margin:4px 2px 10px}
.desk-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px;scrollbar-width:none}
.desk-tabs .chip-btn{flex:none}.desk-tabs .chip-btn.on{background:var(--accent);color:var(--on-accent)}
.desk-dots{display:flex;gap:6px;justify-content:center;padding:12px 0 0}
.desk-dots i{width:7px;height:7px;border-radius:50%;background:var(--tile-border)}
.desk-dots i.on{background:var(--accent);width:18px;border-radius:99px}
body[data-internal-density="compact"] .app{padding:10px}body[data-internal-density="compact"] .list-row,body[data-internal-density="compact"] .check-row{padding:6px 0}
body[data-internal-density="compact"] input,body[data-internal-density="compact"] textarea{padding:8px;margin:4px 0}
body[data-internal-density="roomy"] .app{padding:24px}body[data-internal-density="roomy"] .list-row,body[data-internal-density="roomy"] .check-row{padding:16px 0}
body[data-internal-density="roomy"] input,body[data-internal-density="roomy"] textarea{padding:16px;margin:10px 0}
select{width:100%;padding:12px;border-radius:12px;border:1px solid var(--tile-border);background:var(--input-bg);color:var(--text);font-size:16px;margin:6px 0}
${decorCss[t.decor || 'none'] || ''}

/* ===== 一屏桌面 + App 内部精修(参考小手机 V4:顶栏/卡片/气泡/空状态层级) ===== */
#home{height:calc(100dvh - 14px);display:flex;flex-direction:column;overflow:hidden;width:100%;max-width:100vw}
#home[hidden]{display:none}
.status{flex:none;gap:12px}.status span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.hero{min-width:0}.hero-clock,.hero-art{min-width:0;overflow:hidden}
.desk-page-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#home .desktop{flex:1;min-height:0;display:flex;flex-direction:column;padding-bottom:8px}
#home .hero{flex:none;height:clamp(104px,17dvh,152px)}
#home:has(.widgets:not(:empty)) .hero{height:clamp(92px,14dvh,124px)}
.widgets{flex:none;max-height:24dvh;overflow:hidden}
.widget-art{height:clamp(76px,14dvh,150px)}
.desk-pages{flex:1;min-height:0;max-height:min(100%,calc(var(--rows)*116px + 44px))}
.desk-page{height:100%;display:flex;flex-direction:column;min-height:0}
.desk-page .grid{flex:1;min-height:0;grid-template-rows:repeat(var(--rows),minmax(0,1fr));align-content:stretch}
body[data-desk-mode="scroll"] #home{overflow-y:auto}
body[data-desk-mode="scroll"] .desk-page .grid{grid-template-rows:none}
.tile{min-height:0;justify-content:center;overflow:hidden}
.tile-img{max-height:calc(100% - 20px)}
.desk-dots{flex:none}
#home footer{flex:none;padding:4px 16px calc(82px + env(safe-area-inset-bottom));font-size:10.5px;line-height:1.4;position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#home footer details{display:inline}
#home footer details[open] p{position:absolute;left:12px;right:12px;bottom:calc(100% + 6px);background:var(--surface);border:1px solid var(--tile-border);border-radius:14px;padding:10px 12px;box-shadow:0 14px 36px rgba(0,0,0,.18);z-index:40}
.page{height:calc(100dvh - 14px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.app{box-shadow:0 10px 28px rgba(30,20,60,.08);border-radius:calc(var(--radius) + 4px)}
.app-head{box-shadow:0 6px 20px rgba(30,20,60,.06)}
.app-head-icon{width:36px;height:36px;border-radius:12px;background:var(--tile);border:1px solid var(--tile-border);align-items:center;justify-content:center;color:var(--icon-ink)}
.back-btn{box-shadow:0 4px 14px rgba(30,20,60,.08)}
input,textarea,select{outline:none}input:focus,textarea:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}
.primary-btn,.ghost-btn,.chip-btn{transition:transform .12s,box-shadow .12s}.primary-btn:active,.ghost-btn:active,.chip-btn:active{transform:scale(.97)}
.primary-btn{box-shadow:0 8px 20px color-mix(in srgb,var(--accent) 35%,transparent)}
.empty-state{border:1.5px dashed var(--tile-border);border-radius:var(--radius);background:color-mix(in srgb,var(--tile) 45%,transparent);margin:10px 0}
.list-row,.memo-card{border-radius:16px}.memo-card{box-shadow:0 6px 18px rgba(30,20,60,.05)}
.manual-line{font-size:13.5px;line-height:1.75;color:var(--muted);margin:6px 0}.manual-line b{color:var(--text)}
/* 聊天:整屏 flex,输入区贴底,气泡层级 */
.page[data-app="chat-core"]{display:flex;flex-direction:column;overflow:hidden}
.page[data-app="chat-core"][hidden]{display:none}
.chat-app{flex:1;min-height:0;display:flex;flex-direction:column;margin-bottom:14px}
.chatlog{flex:1;min-height:0;max-height:none}
.avatar{box-shadow:0 6px 16px color-mix(in srgb,var(--accent) 40%,transparent)}
.bubble{box-shadow:0 4px 14px rgba(30,20,60,.06)}
.chat-input-row{position:sticky;bottom:0;background:var(--surface);padding-bottom:4px}
.chat-input-row .ghost-btn{min-width:44px;padding:0 10px}
/* 计算器/时钟/日历 */
.calc-display{box-shadow:inset 0 2px 10px rgba(30,20,60,.06)}
.calc-key{box-shadow:0 4px 12px rgba(30,20,60,.06);font-weight:600}
.clock-big{text-shadow:0 4px 18px color-mix(in srgb,var(--hero-ink) 25%,transparent)}
.cal-day{transition:transform .12s}.cal-day:active{transform:scale(.92)}
/* 备忘/记忆/待办/论坛/工坊/设置列表卡片化 */
.memory-app .memo-card,.forum-app .memo-card{background:linear-gradient(160deg,var(--surface),color-mix(in srgb,var(--tile) 55%,var(--surface)))}
.todo-app .list-row,.workshop-app .list-row,.music-app .list-row{background:color-mix(in srgb,var(--tile) 40%,transparent);border:1px solid var(--tile-border);padding:10px 12px;margin:8px 0}
.settings-app .sub-title{font-size:15px;color:var(--text);margin:20px 0 6px;padding-bottom:6px;border-bottom:1px solid var(--tile-border)}
.settings-app .check-row,.settings-app .list-row{padding:12px 2px}
.album-app img{box-shadow:0 6px 18px rgba(30,20,60,.12)}
.music-app audio,.music-app video{margin:8px 0;border-radius:14px}
.lock-app{text-align:left}.lock-app .sub-title{font-size:16px;color:var(--text)}
.lock-app input[type=password]{box-shadow:0 8px 24px rgba(30,20,60,.10)}
.counter-num{text-align:center}
@media (max-height:640px){#home .hero{height:92px}.hero-time{font-size:32px}.widgets{max-height:18dvh}}
${skin}
/* 0.7.1 桌面分页专属：留白/轨道按页，极窄屏自适应而不是裁掉图标。 */
#home .desktop{padding-inline:0}
#home .hero{margin-inline:var(--pad)}
#home .desk-tabs{padding-inline:var(--pad);flex:none}
#home .desk-pages{width:100%;min-width:0;max-width:100%}
#home .desk-page{box-sizing:border-box;padding-inline:var(--pad);min-width:0}
#home .desk-pages.mode-swipe{touch-action:pan-y;scroll-snap-type:x mandatory}
#home .desk-pages.mode-swipe .desk-page{flex:0 0 100%;width:100%;max-width:100%;min-width:0;touch-action:pan-y;overflow-y:auto;overscroll-behavior-y:contain}
/* 0.7.2：单一合成层跟随指针，释放后一次短动画；不再逐事件横向滚动/吸附。 */
#home .desk-pages.mode-swipe.pf-paged{display:block;overflow:hidden;overflow:clip;scroll-snap-type:none;position:relative;touch-action:pan-y}
#home .desk-pages.mode-swipe.pf-paged .desk-track{display:flex;width:100%;height:100%;min-width:0;min-height:0;transform:translate3d(0,0,0);will-change:transform;touch-action:pan-y}
#home .desk-pages.mode-swipe.pf-paged .desk-page{flex:0 0 100%;height:100%;min-height:0;scroll-snap-align:none;contain:layout paint}
#home .desk-pages.mode-swipe.pf-paged .desk-track.dragging{user-select:none;-webkit-user-select:none;cursor:grabbing}
#home .desk-page .grid{width:100%;max-width:100%;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-template-rows:none;grid-auto-rows:minmax(min(42px,var(--icon-size)),max-content);row-gap:var(--gap);column-gap:max(0px,min(var(--gap),calc(100% / var(--cols) - 20px)));align-content:start;align-items:stretch;min-height:auto;padding-block:8px}
#home .desk-page .tile,#home .desk-page .widget{grid-column:span var(--desk-span,1)!important;min-width:0;max-width:100%;width:100%;margin:0}
#home .desk-page .tile{min-height:0;padding:2px;justify-content:center;overflow:visible}
#home .desk-page .tile-img{width:min(var(--icon-size),100%);height:auto;max-height:var(--icon-size);aspect-ratio:1;flex:none}
#home .desk-page .tile-img svg{width:var(--desk-glyph);height:var(--desk-glyph);max-width:100%}
#home .desk-page .tile:is(.size-m,.size-l,.size-xl) .tile-img{width:min(calc(var(--icon-size) * 1.7),100%);height:var(--icon-size);aspect-ratio:auto}
#home .desk-page .tile-label{min-width:0;max-width:100%}
#home .desk-page .tile-desc,#home .desk-page .tile-arrow{min-width:0;overflow:hidden;text-overflow:ellipsis}
body[data-layout="list"] #home .desk-page .tile,body[data-layout="minimal"] #home .desk-page .tile{padding:5px;gap:4px}
body[data-layout="list"] #home .desk-page .tile-img,body[data-layout="minimal"] #home .desk-page .tile-img{width:min(var(--icon-size),45%);max-height:var(--icon-size)}
#home .desk-page .widget{overflow:hidden;padding:10px;min-height:0}
#home .desk-page .widget-art{padding:0;height:clamp(90px,18dvh,170px)}
#home .desk-page .widget.size-l{min-height:150px}
#home .desk-page .widget.size-xl{min-height:200px}
#home .desk-page .widget-time{font-size:clamp(18px,7vw,42px);overflow-wrap:anywhere}
#home .desk-page .widget textarea{min-width:0;width:100%;resize:vertical}
#home .desk-empty{text-align:center;padding:24px 0}
#home .desk-pages.mode-category{overflow:hidden}
#home .desk-pages.mode-category .desk-page{height:100%;overflow-y:auto;touch-action:pan-y;overscroll-behavior-y:contain}
#home .desk-pages.mode-scroll{flex:none;max-height:none;overflow:visible}
#home .desk-pages.mode-scroll .desk-page{height:auto;overflow:visible;margin-bottom:14px}
#home .desk-nav{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;padding:2px var(--pad)}
#home .desk-position{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:0}
#home .desk-count{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}
#home .desk-arrow{border:1px solid var(--tile-border);border-radius:14px;background:var(--surface);color:var(--text);min-width:40px;height:36px;font-size:24px;line-height:1}
#home .desk-arrow:disabled{opacity:.35;cursor:default}
#home .desk-dots{display:flex;justify-content:flex-start;max-width:100%;overflow-x:auto;padding:0;gap:0;scrollbar-width:none}
#home .desk-dot{display:grid;place-items:center;flex:0 0 24px;width:24px;height:27px;padding:0;border:0;background:none}
#home .desk-dot i{display:block;width:7px;height:7px;border-radius:50%;background:var(--tile-border)}
#home .desk-dot.on i{width:16px;border-radius:99px;background:var(--accent)}
${deskEditCss}
${appPolish.replace(/#page-([a-z0-9-]+)/g,(selector,id)=>id==='settings'||modules.includes(id)?selector:':not(*)')}
</style></head><body data-card-border="${esc(design.card?.border||'hairline')}" data-card-shadow="${esc(design.card?.shadow||'soft')}" data-bubble-tail="${esc(design.bubble?.tail||'soft')}" data-skin="${esc(t.id)}" data-layout="${layoutTpl.structure}" data-desk-mode="${desktop.mode}" data-internal-density="${esc(desktop.internalDensity)}">
<div class="decor-band"></div>
<div id="home">
  <div class="status"><span id="status-time"></span><span>${esc(t.name)} · 离线可用</span></div>
  <main class="desktop">
    <div class="hero${art ? '' : ' no-art'}">
      <div class="hero-clock"><div class="hero-time" id="hero-time">--:--</div>
      <div class="hero-date" id="hero-date"></div><div class="hero-name">${esc(r.name)}</div></div>
      <div class="hero-art">${art ? `<img src="${art}" alt="${esc(t.name)}主题插画">` : ''}</div>
    </div>
    ${tiles}
  </main>
  ${layoutTpl.dock && design.navigation?.style !== 'none' ? `<nav class="dock" aria-label="Dock">${dock}</nav>` : ''}
  <footer>掌间造物创作 · CC BY-NC 4.0　<button class="link-rescue" onclick="document.getElementById('rescue').hidden=false">救急页</button></footer>
</div>
<script>
window.__pfSpace=${JSON.stringify(space.replace(/[^a-zA-Z0-9_-]/g,''))};
${storageScript}
${host}
window.__GEN_AI__=${aiOn ? 'true' : 'false'};
window.__GEN_FEATURES__=${JSON.stringify(features)};
window.__GEN_MODULES__=${JSON.stringify(modules)};
window.__GEN_SETTING_DEFS__=${js(settingDefs.filter(d => d.visible))};
window.__GEN_SETTING_DEFAULTS__=${js(Object.fromEntries(settingDefs.map(d => [d.id, d.value])))};
function genSetting(id){if(!window.__GEN_SETTING_DEFS__.some(d=>d.id===id))return window.__GEN_SETTING_DEFAULTS__[id];try{var v=JSON.parse(pfDB.getItem('gen_settings')||'{}');
  if(v[id]!==undefined)return v[id];}catch(e){}
  return window.__GEN_SETTING_DEFAULTS__[id];}
function genAiCfg(){try{return JSON.parse(pfDB.getItem('gen_ai_cfg')||'{}');}catch(e){return{};}}
function genAiReady(){var c=genAiCfg();
  return !!(window.__GEN_AI__&&c.key&&genSetting('ai-base')&&genSetting('ai-model'));}
function genAiBase(){return String(genSetting('ai-base')||'').replace(/\\/+$/,'');}
function genAiError(status,text){
  var hint=status===401||status===403?'Key 不对或没权限':status===404?'地址或模型名不对':
    status===429?'请求太频繁或额度不足':status>=500?'服务商那边出错了':'请求被拒绝';
  var detail='';try{var j=JSON.parse(text);
    detail=(j.error&&(j.error.message||j.error.status))||j.message||'';}catch(e){}
  return new Error('HTTP '+status+' '+hint+(detail?':'+String(detail).slice(0,120):''));}
// 三格式 AI 调用(复用本体 provider.js 口径):OpenAI兼容/Claude/Gemini
function genAiCall(messages,maxTokens,signal){
  var format=genSetting('ai-format')||'openai',base=genAiBase(),
      model=genSetting('ai-model'),key=genAiCfg().key||'';
  var temp=Number(genSetting('ai-temperature'));if(!(temp>=0))temp=0.9;
  var max=maxTokens||Number(genSetting('ai-max-tokens'))||800;
  var sys='',chat=[];
  messages.forEach(function(m){if(m.role==='system')sys+=(sys?'\\n':'')+m.content;else chat.push(m);});
  var url,headers={'Content-Type':'application/json'},body;
  if(format==='claude'){
    url=base+'/messages';
    headers['x-api-key']=key;headers['anthropic-version']='2023-06-01';
    headers['anthropic-dangerous-direct-browser-access']='true';
    body={model:model,max_tokens:max,temperature:temp,
      messages:chat.map(function(m){return{role:m.role==='assistant'?'assistant':'user',content:m.content};})};
    if(sys)body.system=sys;
  }else if(format==='gemini'){
    url=base+'/models/'+encodeURIComponent(model)+':generateContent';
    headers['x-goog-api-key']=key;
    body={contents:chat.map(function(m){return{role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]};}),
      generationConfig:{temperature:temp,maxOutputTokens:max}};
    if(sys)body.systemInstruction={parts:[{text:sys}]};
  }else{
    url=/chat\\/completions$/.test(base)?base:base+'/chat/completions';
    headers['Authorization']='Bearer '+key;
    body={model:model,messages:messages,temperature:temp,max_tokens:max};
  }
  var ctl=new AbortController();var timer=setTimeout(function(){ctl.abort();},45000);
  var cancel=function(){ctl.abort()};
  if(signal)signal.addEventListener('abort',cancel,{once:true});
  return fetch(url,{method:'POST',headers:headers,body:JSON.stringify(body),signal:ctl.signal})
    .then(function(r){
      return r.text().then(function(text){
        if(!r.ok)throw genAiError(r.status,text);
        var j;try{j=JSON.parse(text);}catch(e){throw new Error('服务商返回的不是 JSON,检查接口地址');}
        var txt='';
        if(format==='claude')txt=(j.content||[]).map(function(b){return b.text||'';}).join('');
        else if(format==='gemini'){var c=j.candidates&&j.candidates[0];
          txt=((c&&c.content&&c.content.parts)||[]).map(function(p){return p.text||'';}).join('');}
        else txt=(j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content)||'';
        if(!txt)throw new Error('模型没有返回内容,换个模型试试');
        return txt;});})
    .catch(function(e){clearTimeout(timer);
      if(e&&e.name==='AbortError')throw new Error('请求超时(45秒),检查网络或地址');
      if(e instanceof TypeError)throw new Error('连不上接口(网络/CORS/地址问题)');
      throw e;}).finally(function(){clearTimeout(timer);if(signal)signal.removeEventListener('abort',cancel)});
}
// 连接测试:只查模型列表,不生成内容(复用本体 provider 模型列表口径)
function genAiTest(){
  if(!window.__GEN_AI__)return Promise.reject(new Error('这个小手机没启用 AI 接口模块'));
  var format=genSetting('ai-format')||'openai',base=genAiBase(),key=genAiCfg().key||'';
  if(!base)return Promise.reject(new Error('先填接口地址'));
  if(!key)return Promise.reject(new Error('先填 API Key'));
  var headers={};
  if(format==='claude'){headers['x-api-key']=key;headers['anthropic-version']='2023-06-01';
    headers['anthropic-dangerous-direct-browser-access']='true';}
  else if(format==='gemini')headers['x-goog-api-key']=key;
  else headers['Authorization']='Bearer '+key;
  var ctl=new AbortController();var timer=setTimeout(function(){ctl.abort();},20000);
  return fetch(base+'/models',{headers:headers,signal:ctl.signal})
    .then(function(r){clearTimeout(timer);
      return r.text().then(function(text){
        if(!r.ok)throw genAiError(r.status,text);
        var n=0;try{var j=JSON.parse(text);
          n=(j.data||j.models||[]).length;}catch(e){}
        return '连接成功'+(n?' · 服务商有 '+n+' 个模型':'')+'。填好模型名就能聊天了。';});})
    .catch(function(e){clearTimeout(timer);
      if(e&&e.name==='AbortError')throw new Error('测试超时(20秒)');
      if(e instanceof TypeError)throw new Error('连不上接口(网络/CORS/地址问题)');
      throw e;});
}
function genEsc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
var toastTimer=null;
function genToast(msg){var el=document.getElementById('toast');if(!el)return;el.textContent=msg;el.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.classList.remove('show');},2200);}
function genRing(msg){genToast('⏰ '+msg);
  try{var ctx=new (window.AudioContext||window.webkitAudioContext)();
    [0,0.35,0.7].forEach(function(off){var o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.value=880;o.connect(g);g.connect(ctx.destination);
      g.gain.setValueAtTime(0.18,ctx.currentTime+off);
      g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+off+0.3);
      o.start(ctx.currentTime+off);o.stop(ctx.currentTime+off+0.32);});}catch(e){}
  if(navigator.vibrate)navigator.vibrate([200,100,200]);}
</script>
${pages}
${settingsPage}
${customPages}
${lockOn ? LOCK_CORE_SCRIPT + LOCK_OVERLAY : ''}
${design.lockscreen?.enabled && !lockOn ? `<div id="lockscreen"><div class="lock-time" data-widget-clock>--:--</div>
<div class="muted" data-widget-date></div><div class="hero-name">${esc(r.name)}</div>
<button type="button" class="primary-btn" onclick="document.getElementById('lockscreen').hidden=true">轻点解锁</button></div>` : ''}
<div id="toast" role="status"></div>
<div id="rescue" hidden role="dialog" aria-label="备份与迁移">
  <div class="rescue-body"><button class="ghost-btn" onclick="if(location.hash==='#rescue')location.hash='';this.closest('#rescue').hidden=true">‹ 返回</button>
  <h2 title="成品小手机内部的数据互通入口">数据迁移与备份</h2>
  <p class="muted"><b>先认清两个手机：</b>你现在打开的是「掌间造物生成的小手机」（生成版）。「小手机（p-ent-phone）」是安染独立开发的另一个项目，并不是掌间造物的旧版本。只玩生成版，不需要安装小手机（p-ent-phone）。</p>
  <p id="rescue-msg" role="status"></p>
  <div class="app"><b>导入到生成版</b><p class="muted">恢复生成版：选择「掌间造物-私人备份.json」。从小手机（p-ent-phone）搬数据：先在小手机（p-ent-phone）导出普通未加密 JSON 备份，再选择该文件。也支持兼容记忆包和工坊包。先核对预览再确认，保留导入前备份。</p>
  <label class="primary-btn file-btn">选择 JSON 文件<input type="file" accept=".json,application/json" hidden onchange="genRescueImport(this)"></label></div>
  <div class="app"><b>备份生成版（最常用）</b><p class="muted">导出本机话题、应用和桌面数据。该文件用于掌间造物生成的小手机恢复，不直接给小手机（p-ent-phone）使用。私人备份请勿分享，API 密钥和 PIN 需重新设置。</p>
  <button class="ghost-btn" onclick="genRescueExport()">导出掌间造物备份</button>
  ${modules.includes('memory-engine')?`<button class="ghost-btn" onclick="genDownload('全部话题记忆.json',pfMemoryPack(false))">导出全部话题记忆</button>`:''}</div>
  <div class="app"><b>生成版 → 小手机（p-ent-phone）</b><p class="muted">仅希望向另一个项目回传数据时使用。① 在小手机（p-ent-phone）导出最新的普通未加密 JSON 备份。② 点击下方按钮选择此文件，生成回传文件 pent_backup_pocketforge.json。③ 去小手机（p-ent-phone）的备份恢复导入生成的回传文件。仅追加匹配话题的新文字消息、记忆、待办及备忘；恢复会替换有变化的分区，同编号修改不回传。请保留完整最新备份。不是完整兼容。</p>
  <label class="ghost-btn file-btn">生成回传文件（选小手机 p-ent-phone 最新备份）<input type="file" accept=".json,application/json" hidden onchange="genRescueExportPent(this)"></label></div>
  <div class="btn-row"><button type="button" class="ghost-btn" onclick="location.hash='';location.reload()">重启</button>
  ${lockOn?`<button type="button" class="ghost-btn" onclick="if(confirm('清除本机锁屏密码？'))genRescueClearPin()">清除锁屏密码</button>`:''}</div></div></div>
<script>
document.querySelectorAll('[data-requires]').forEach(el=>{el.hidden=!__GEN_FEATURES__.includes(el.dataset.requires)});
window.genOpen=function(id){
  var target=document.getElementById('page-'+id);if(!target)return;
  if(window.pfDeskExit)pfDeskExit();
  if(id!=='chat-core'&&window.pfStopVoice)window.pfStopVoice();
  if(id==='worldbook-app'&&window.pfRefreshWorld)pfRefreshWorld();
  if(id==='memory-engine'&&window.pfRefreshMem)pfRefreshMem();
  if(id==='chat-core'&&window.__genOnSettings)setTimeout(window.__genOnSettings,0);
  target.scrollTop=0;document.getElementById('home').hidden=true;
  document.querySelectorAll('.page').forEach(function(p){p.hidden=p.id!=='page-'+id;});
  document.documentElement.scrollTop=0;PFHost.show(id);}
window.genHome=function(){if(window.pfDeskExit)pfDeskExit();if(window.pfStopVoice)window.pfStopVoice();PFHost.close();document.getElementById('home').hidden=false;
  document.querySelectorAll('.page').forEach(function(p){p.hidden=true;});document.documentElement.scrollTop=0;}
document.addEventListener('click',function(ev){
  var open=ev.target.closest('[data-open]');
  if(open){genOpen(open.getAttribute('data-open'));return;}
  if(ev.target.closest('[data-home]'))genHome();});
function genTick(){var n=new Date();
  var hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
  var a=document.getElementById('hero-time');if(a)a.textContent=hm;
  var b=document.getElementById('status-time');if(b)b.textContent=hm;
  var c=document.getElementById('hero-date');
  if(c)c.textContent=n.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});}
genTick();setInterval(genTick,10000);
document.querySelectorAll('[data-widget-clock]').forEach(function(el){el.textContent=document.getElementById('hero-time').textContent;});
document.querySelectorAll('[data-widget-date]').forEach(function(el){el.textContent=document.getElementById('hero-date').textContent;});
document.querySelectorAll('[data-widget-note]').forEach(function(el){var k='gen_widget_'+el.getAttribute('data-widget-note');
  el.value=pfDB.getItem(k)||'';el.addEventListener('input',function(){pfDB.setItem(k,el.value);});});
function genChecksum(str){var h1=0x811c9dc5,h2=0x01000193;
  for(var i=0;i<str.length;i++){h1=Math.imul(h1^str.charCodeAt(i),0x01000193)>>>0;
    h2=(Math.imul(h2,31)+str.charCodeAt(i))>>>0;}
  return h1.toString(16)+'-'+h2.toString(16)+'-'+str.length;}
function genCustomChecksum(str){var h=2166136261;
  for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
  return (h>>>0).toString(16);}
${transferScript}
${interactions}
function genRescueClearPin(){pfDB.removeItem('gen_lock_pin');
  document.getElementById('rescue-msg').textContent='锁屏密码已清除,点重启后直接进入。其他数据未动。';}
// 0.7.2: 横向位移用合成层 transform + rAF；纵向交给每页原生滚动。统一页码、点击、键盘与分类。
(function(){
var deskPagesEl=document.querySelector('.desk-pages:not(.mode-scroll)');
if(!deskPagesEl)return;
var children=Array.from(deskPagesEl.querySelectorAll('.desk-page'));
var swipe=deskPagesEl.classList.contains('mode-swipe'),active=0,drag=null,track=null,paintFrame=0,settleFrame=0,suppressClickUntil=0;
var tabs=Array.from(document.querySelectorAll('[data-desk-tab]'));
var dots=Array.from(document.querySelectorAll('[data-desk-go]'));
var steps=Array.from(document.querySelectorAll('[data-desk-step]'));
var count=document.querySelector('.desk-count');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var limit=function(i){return Math.max(0,Math.min(children.length-1,i));};
if(swipe){
  track=document.createElement('div');track.className='desk-track';
  children.forEach(function(p){track.appendChild(p);});
  deskPagesEl.appendChild(track);deskPagesEl.classList.add('pf-paged');
}
function renderPage(i){
  active=limit(i);
  if(count)count.textContent=(active+1)+' / '+children.length;
  tabs.forEach(function(x,j){x.classList.toggle('on',j===active);x.setAttribute('aria-selected',String(j===active));});
  dots.forEach(function(x,j){x.classList.toggle('on',j===active);if(j===active)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});
  steps.forEach(function(x){x.disabled=Number(x.dataset.deskStep)<0?active===0:active===children.length-1;});
  if(swipe)children.forEach(function(p,j){
    // 非当前页不接受误点击/键盘聚焦；仍保留实际画面，拖动时可见。
    if(j===active){p.removeAttribute('inert');p.removeAttribute('aria-hidden');}
    else{p.setAttribute('inert','');p.setAttribute('aria-hidden','true');}
  });
  else children.forEach(function(p,j){p.hidden=j!==active;});
}
function place(i,animate){
  if(!track)return;
  if(settleFrame){cancelAnimationFrame(settleFrame);settleFrame=0;}
  track.style.transition=animate&&!reduce?'transform 210ms cubic-bezier(.2,.72,.26,1)':'none';
  track.style.transform='translate3d('+(-i*100)+'%,0,0)';
}
function go(i,animate){
  i=limit(i);var jump=Math.abs(i-active)>1;
  renderPage(i);place(i,animate&&!jump);
  var tab=tabs[i];
  if(tab)tab.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  var dot=dots[i];
  if(dot){
    var rail=dot.parentElement;var l=dot.offsetLeft-rail.offsetLeft;
    if(l<rail.scrollLeft||l+dot.offsetWidth>rail.scrollLeft+rail.clientWidth)
      rail.scrollLeft=Math.max(0,l-rail.clientWidth/2);
  }
}
tabs.concat(dots,steps).forEach(function(el){
  el.addEventListener('click',function(){go(el.hasAttribute('data-desk-step')?active+Number(el.dataset.deskStep):Number(el.dataset.deskTab??el.dataset.deskGo),true);});
});
deskPagesEl.addEventListener('keydown',function(ev){
  if(ev.target.closest('input,textarea,select,button,a'))return;
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();go(active+(ev.key==='ArrowRight'?1:-1),true);}
});
function visualOffset(){
  if(!track)return 0;
  var t=getComputedStyle(track).transform;
  if(t==='none')return 0;
  try{return new DOMMatrixReadOnly(t).m41;}catch(e){return -active*deskPagesEl.clientWidth;}
}
function drawDrag(){
  paintFrame=0;
  if(!drag||!drag.moved||!track)return;
  var x=drag.base+drag.dx,min=-(children.length-1)*drag.width;
  if(x>0)x*=.22;else if(x<min)x=min+(x-min)*.22;
  track.style.transform='translate3d('+x+'px,0,0)';
}
deskPagesEl.addEventListener('pointerdown',function(ev){
  if(window.pfDeskEditActive&&ev.target.closest('.tile'))return;
  if(!ev.isPrimary||(ev.pointerType==='mouse'&&ev.button!==0)||ev.target.closest('input,textarea,select,a,[contenteditable]'))return;
  if(children.length<2)return;
  drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,start:active,moved:false,dx:0,width:deskPagesEl.clientWidth,at:performance.now(),base:0};
});
deskPagesEl.addEventListener('pointermove',function(ev){
  if(window.pfDeskEditActive&&ev.target.closest('.tile'))return;
  if(!drag||drag.id!==ev.pointerId)return;
  var dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;drag.dx=dx;
  if(!drag.moved&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){drag=null;return;}
  if(!drag.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.1){
    drag.moved=true;
    if(track){
      if(settleFrame){cancelAnimationFrame(settleFrame);settleFrame=0;}
      // 快速连滑时以已经绘制的位置起步，不会跳回上一页。
      drag.base=visualOffset();track.style.transition='none';
      track.classList.add('dragging');
    }
    try{deskPagesEl.setPointerCapture(ev.pointerId);}catch(e){}
  }
  if(drag.moved){
    if(ev.cancelable)ev.preventDefault();
    if(track&&!paintFrame)paintFrame=requestAnimationFrame(drawDrag);
  }
});
function endDrag(ev){
  if(!drag||ev.pointerId!==drag.id)return;
  var d=drag, cancelled=ev.type==='pointercancel';
  if(paintFrame){cancelAnimationFrame(paintFrame);paintFrame=0;drawDrag();}
  drag=null;
  if(!d.moved)return;
  suppressClickUntil=performance.now()+220;
  var threshold=Math.min(55,d.width*.15),duration=Math.max(1,performance.now()-d.at);
  var enough=Math.abs(d.dx)>threshold||(Math.abs(d.dx)>18&&Math.abs(d.dx)/duration>.38);
  var target=limit(!cancelled&&enough?d.start+(d.dx<0?1:-1):d.start);
  if(track){
    track.classList.remove('dragging');
    renderPage(target);
    // 先绘制最后一帧手指位置，再开启唯一一次归位动画。
    settleFrame=requestAnimationFrame(function(){settleFrame=0;go(target,true);});
  }else go(target,true);
}
deskPagesEl.addEventListener('pointerup',endDrag);
deskPagesEl.addEventListener('pointercancel',endDrag);
deskPagesEl.addEventListener('lostpointercapture',function(ev){if(ev.target===deskPagesEl)endDrag(ev);});
deskPagesEl.addEventListener('click',function(ev){if(performance.now()<suppressClickUntil){ev.preventDefault();ev.stopImmediatePropagation();}},true);
window.pfDeskPageGo=go;window.pfDeskActivePage=()=>active;window.pfDeskCancelSwipe=function(){drag=null;track?.classList.remove('dragging');place(active,false)};
renderPage(0);place(0,false);
})();
${deskEditScript}
function showRescue(){if(location.hash==='#rescue')document.getElementById('rescue').hidden=false;}
window.addEventListener('hashchange',showRescue);showRescue();
</script>
<!-- 再编辑:成品内嵌创作配方(功能/样子/布局,不含 Key 与私人数据),在掌间造物导入此 HTML 即可继续编辑 -->
<script type="application/json" id="pf-recipe">${JSON.stringify(wrapRecipe(r)).replace(/</g, '\\u003c')}</script>
</body></html>`;
}
