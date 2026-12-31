import { byId } from './registry';
// 依赖解析:补齐 requires(拓扑序),报告自动补入项;optional 缺失显式降级不静默。
export interface Resolved { modules: string[]; autoAdded: string[]; degraded: string[]; }
export function resolveModules(selected: string[]): Resolved {
  const want = new Set(selected); const autoAdded: string[] = []; const degraded: string[] = [];
  const visit = (id: string, seen: Set<string>) => {
    if (seen.has(id)) return; seen.add(id);
    const m = byId(id); if (!m) return;
    for (const dep of m.requires) { if (!want.has(dep)) { want.add(dep); autoAdded.push(dep); } visit(dep, seen); }
    for (const opt of m.optional) if (!want.has(opt)) degraded.push(`${m.name} 未启用可选能力:${byId(opt)?.name ?? opt}`);
  };
  selected.forEach(id => visit(id, new Set()));
  // L0 系统底线永远在
  if (!want.has('core-platform')) { want.add('core-platform'); autoAdded.push('core-platform'); }
  const order = ['L0-platform','L1-engine','L2-experience','L3-tool','L4-content'];
  const modules = [...want].sort((a, b) =>
    order.indexOf(byId(a)?.layer ?? '') - order.indexOf(byId(b)?.layer ?? '') || a.localeCompare(b));
  return { modules, autoAdded: [...new Set(autoAdded)], degraded };
}
