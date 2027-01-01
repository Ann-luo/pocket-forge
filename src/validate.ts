import type { Recipe, ValidationIssue } from './types';
import { byId } from './registry';
import { contrast } from './color';
import { layoutById, componentById, validateAsset, ASSET_LIMITS } from './meta';
import { featureById, settingById, LEGACY_MEMORY_FEATURES } from './features';
import { GRID_FIELDS } from './desktop';
export { contrast };
const SECRET_KEY = /(api[_-]?key|(?:tts|stt)[_-]?key|secret|token|password|passwd|passcode|credential|private[_-]?key|(^|_)pin($|_)|lockpin)/i;
function scanSecrets(v: unknown, path: string, out: ValidationIssue[]) {
  if (Array.isArray(v)) return v.forEach((x, i) => scanSecrets(x, `${path}[${i}]`, out));
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as object)) {
    if (SECRET_KEY.test(k)) out.push({ level:'error', code:'secret-in-recipe',
      message:`配方不允许包含密钥字段:${path}.${k}(Key 只能存在成品本地)` });
    scanSecrets(x, `${path}.${k}`, out);
  }
}
export function validateRecipe(r: Recipe): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  if (!r || r.schemaVersion !== 1) out.push({ level:'error', code:'schema', message:'schemaVersion 必须为 1' });
  if (!r?.name?.trim()) out.push({ level:'error', code:'name', message:'小手机要有名字' });
  if(r?.appStyle!==undefined&&!['illustrated','paper','quiet'].includes(r.appStyle))
    out.push({level:'error',code:'appStyle',message:'未知的应用内页风格'});
  scanSecrets(r, 'recipe', out);
  for(const item of [...r.layout||[],...r.components||[]])
    if(item.size!==undefined&&!['S','M','L','XL'].includes(item.size))out.push({level:'error',code:'invalid-size',message:'图标或组件尺寸错误'});
  if(new Set((r.customApps||[]).map(x=>x.id)).size!==(r.customApps||[]).length)
    out.push({level:'error',code:'custom-duplicate',message:'自定义应用编号重复'});
  for(const ca of r.customApps||[])if(!/^[a-zA-Z0-9_-]+$/.test(ca.id))out.push({level:'error',code:'custom-id',message:'自定义应用编号异常'});
  for (const id of r?.modules ?? []) {
    const m = byId(id);
    if (!m) out.push({ level:'error', code:'unknown-module', message:`未知模块:${id}` });
    else if (!m.available) out.push({ level:'error', code:'unavailable-module', message:`模块尚未接入,不能选:${m.name}` });
  }
  if (r?.theme) {
    const c = contrast(r.theme.text, r.theme.bg);
    if (c < 4.5) out.push({ level:'warn', code:'contrast', message:`正文对比度 ${c.toFixed(2)}:1 低于 4.5:1,可能看不清` });
    const c2 = contrast(r.theme.onAccent, r.theme.accent);
    if (c2 < 4.5) out.push({ level:'warn', code:'contrast-accent', message:`按钮文字对比度 ${c2.toFixed(2)}:1 低于 4.5:1,导出时会自动修正` });
    const c3 = contrast(r.theme.muted, r.theme.bg);
    if (c3 < 4.5) out.push({ level:'warn', code:'contrast-muted', message:`次要文字对比度 ${c3.toFixed(2)}:1 低于 4.5:1,导出时会自动修正` });
  }
  // 阶段2 元模板校验:未知布局/组件/非法素材报错,不静默失效
  if (r?.layoutTemplate && !layoutById(r.layoutTemplate))
    out.push({ level:'error', code:'unknown-layout', message:`未知布局模板:${r.layoutTemplate}` });
  for (const c of r?.components ?? [])
    if (!componentById(c.componentId))
      out.push({ level:'error', code:'unknown-component', message:`未知桌面组件:${c.componentId}` });
  let assetBytes = 0;
  for (const a of r?.assets ?? []) {
    const err = validateAsset(a);
    if (err) out.push({ level:'error', code:'bad-asset', message:err });
    assetBytes += (a.dataUrl || '').length;
  }
  if (assetBytes > ASSET_LIMITS.total)
    out.push({ level:'error', code:'assets-too-large', message:'上传素材总量超过 6MB 上限' });
  const assetIds = new Set((r?.assets ?? []).map(a => a.id));
  const wp = r?.design?.wallpaper;
  if (wp?.kind === 'image' && wp.assetId && !assetIds.has(wp.assetId))
    out.push({ level:'error', code:'missing-asset', message:'壁纸引用的素材不存在' });
  for (const [mid, aid] of Object.entries(r?.design?.iconOverrides ?? {}))
    if (!assetIds.has(aid))
      out.push({ level:'error', code:'missing-asset', message:`图标覆盖引用的素材不存在:${mid}` });
  const d = r?.design;
  if (d) {
    if (d.spacing && (d.spacing.gap < 0 || d.spacing.gap > 40 || d.spacing.padding < 0 || d.spacing.padding > 40))
      out.push({ level:'error', code:'bad-spacing', message:'间距超出允许范围(0-40px)' });
    if (d.typography && (d.typography.scale < 0.8 || d.typography.scale > 1.4))
      out.push({ level:'error', code:'bad-type-scale', message:'字号缩放超出允许范围(0.8-1.4)' });
    if (d.decor && (d.decor.intensity < 0 || d.decor.intensity > 1))
      out.push({ level:'error', code:'bad-decor', message:'装饰强度超出允许范围(0-1)' });
  }
  for (const id of r?.features ?? []) {
    if (LEGACY_MEMORY_FEATURES.includes(id)) continue; // 旧记忆子开关并入记忆宫殿模块
    const f = featureById(id);
    if (!f) out.push({ level:'error', code:'unknown-feature', message:`未知子功能:${id}` });
    else if (!f.available) out.push({ level:'error', code:'unavailable-feature', message:`子功能尚未接入,不能选:${f.name}` });
  }
  for (const id of r?.hiddenSettings ?? []) {
    if (id === 'memory-tier') continue; // 已取消低/中/高,完整版常开
    const sd = settingById(id);
    if (!sd) out.push({ level:'error', code:'unknown-setting', message:`未知设置项:${id}` });
    else if (sd.required) out.push({ level:'error', code:'hide-required-setting', message:`系统/安全设置不可隐藏:${sd.label}` });
  }
  const dt = r?.desktop;
  if (dt) {
    if (!['scroll','swipe','category'].includes(dt.mode))
      out.push({ level:'error', code:'bad-desktop-mode', message:'桌面分页模式不合法' });
    const badGrid=(grid: Record<string,unknown>,partial=false)=>{
      for(const f of GRID_FIELDS){
        const v=grid[f.key];if(partial&&v===undefined)continue;
        if(typeof v!=='number'||!Number.isInteger(v)||v<f.min||v>f.max)
          out.push({level:'error',code:'bad-desktop-density',message:`桌面${f.label}超出范围(${f.min}-${f.max})`});
      }
    };
    badGrid(dt as unknown as Record<string,unknown>);
    if(!['comfy','compact','standard','roomy','custom'].includes(dt.density)||
       !['compact','standard','roomy'].includes(dt.internalDensity))
      out.push({level:'error',code:'bad-desktop-density',message:'桌面密度预设不合法'});
    const seen=new Set<string>(),pageIds=new Set<string>();
    if(!Array.isArray(dt.pages))out.push({level:'error',code:'bad-desktop-page',message:'桌面分页格式不正确'});
    else for (const pg of dt.pages) {
      if(!pg||typeof pg.id!=='string'||!pg.id.trim()||pageIds.has(pg.id)||typeof pg.name!=='string'||!pg.name.trim()||pg.name.length>80){
        out.push({level:'error',code:'bad-desktop-page',message:'桌面分页编号/名称不合法或重复'});continue;
      }
      pageIds.add(pg.id);
      if(!Array.isArray(pg.moduleIds)||(pg.componentIds!==undefined&&!Array.isArray(pg.componentIds))){
        out.push({level:'error',code:'bad-desktop-page',message:'分页项目列表格式不正确'});continue;
      }
      for(const [kind,ids] of [['app',pg.moduleIds],['component',pg.componentIds||[]]] as const){
        for(const id of ids){
          if(typeof id!=='string'||!id.trim()){out.push({level:'error',code:'bad-desktop-page',message:'分页项目编号不合法'});continue;}
          const k=kind+':'+id;
          if(seen.has(k))out.push({level:'error',code:'dup-desktop-page',message:`项目重复出现在多个分页:${id}`});
          seen.add(k);
        }
      }
      if(pg.grid!==undefined){
        if(!pg.grid||typeof pg.grid!=='object'||Array.isArray(pg.grid))out.push({level:'error',code:'bad-desktop-density',message:'分页独立密度格式不正确'});
        else badGrid(pg.grid as Record<string,unknown>,true);
      }
    }
  }
  for (const [mid, st] of Object.entries(r?.iconStyles ?? {})) {
    if (st.shape && !['circle','squircle','rounded','square'].includes(st.shape))
      out.push({ level:'error', code:'bad-icon-shape', message:`图标形状不合法:${mid}` });
    for (const c of [st.color, st.ink])
      if (c && !/^#[0-9a-f]{6}$/i.test(c))
        out.push({ level:'error', code:'bad-icon-color', message:`图标颜色必须是 #rrggbb:${mid}` });
    if (st.name && st.name.length > 20)
      out.push({ level:'error', code:'bad-icon-name', message:`应用名字太长:${mid}` });
  }
  for (const ca of r?.customApps ?? [])
    if (/<script|javascript:/i.test(ca.body)) out.push({ level:'error', code:'custom-code',
      message:`自定义 App「${ca.name}」不允许注入代码(模板型创造)` });
  return out;
}
export const hasError = (issues: ValidationIssue[]) => issues.some(i => i.level === 'error');
