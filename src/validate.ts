import type { Recipe, ValidationIssue } from './types';
import { byId } from './registry';
const SECRET_KEY = /(api[_-]?key|secret|token|password|passwd|credential|private[_-]?key)/i;
function scanSecrets(v: unknown, path: string, out: ValidationIssue[]) {
  if (Array.isArray(v)) return v.forEach((x, i) => scanSecrets(x, `${path}[${i}]`, out));
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v as object)) {
    if (SECRET_KEY.test(k)) out.push({ level:'error', code:'secret-in-recipe',
      message:`配方不允许包含密钥字段:${path}.${k}(Key 只能存在成品本地)` });
    scanSecrets(x, `${path}.${k}`, out);
  }
}
function lum(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex); if (!m) return 0;
  const n = parseInt(m[1], 16), f = (c: number) => { c /= 255; return c <= .03928 ? c/12.92 : Math.pow((c+.055)/1.055, 2.4); };
  return .2126*f(n>>16&255) + .7152*f(n>>8&255) + .0722*f(n&255);
}
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05);
}
export function validateRecipe(r: Recipe): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  if (!r || r.schemaVersion !== 1) out.push({ level:'error', code:'schema', message:'schemaVersion 必须为 1' });
  if (!r?.name?.trim()) out.push({ level:'error', code:'name', message:'小手机要有名字' });
  scanSecrets(r, 'recipe', out);
  for (const id of r?.modules ?? []) {
    const m = byId(id);
    if (!m) out.push({ level:'error', code:'unknown-module', message:`未知模块:${id}` });
    else if (!m.available) out.push({ level:'error', code:'unavailable-module', message:`模块尚未接入,不能选:${m.name}` });
  }
  if (r?.theme) {
    const c = contrast(r.theme.text, r.theme.bg);
    if (c < 4.5) out.push({ level:'warn', code:'contrast', message:`正文对比度 ${c.toFixed(2)}:1 低于 4.5:1,可能看不清` });
    const c2 = contrast(r.theme.onAccent, r.theme.accent);
    if (c2 < 4.5) out.push({ level:'warn', code:'contrast-accent', message:`按钮文字对比度 ${c2.toFixed(2)}:1 低于 4.5:1` });
  }
  for (const ca of r?.customApps ?? [])
    if (/<script|javascript:/i.test(ca.body)) out.push({ level:'error', code:'custom-code',
      message:`自定义 App「${ca.name}」不允许注入代码(模板型创造)` });
  return out;
}
export const hasError = (issues: ValidationIssue[]) => issues.some(i => i.level === 'error');
