import type { Recipe, RecipeDiffOp } from './types';
import { byId } from './registry';
import { validateRecipe, hasError } from './validate';
import { layoutById, componentById, defaultDesign } from './meta';
// AI 辅助创造硬规则:AI 只能提议受约束的配方 Diff(白名单操作),
// 经校验后由用户预览确认;禁止注入任意代码/绕过费用与安全底线。
export function applyRecipeDiff(base: Recipe, ops: RecipeDiffOp[]): { recipe: Recipe; notes: string[] } {
  const r: Recipe = JSON.parse(JSON.stringify(base)); const notes: string[] = [];
  for (const op of ops) {
    switch (op.op) {
      case 'addModule': {
        const m = byId(op.moduleId);
        if (!m?.available) { notes.push(`拒绝:模块不可用 ${op.moduleId}`); break; }
        if (!r.modules.includes(op.moduleId)) r.modules.push(op.moduleId);
        if (m.cost !== 'free') notes.push(`提醒:「${m.name}」涉及 API 消耗,默认关闭,需用户手动开启`);
        break; }
      case 'removeModule': {
        const m = byId(op.moduleId);
        if (m && !m.removable) { notes.push(`拒绝:系统底线不可移除 ${m.name}`); break; }
        r.modules = r.modules.filter(id => id !== op.moduleId); break; }
      case 'setTheme': Object.assign(r.theme, op.patch); break;
      case 'setName': r.name = String(op.name).slice(0, 40); break;
      case 'setOption': r.options[op.key] = op.value; break;
      case 'setLayoutTemplate': {
        if (!layoutById(op.layoutId)) { notes.push(`拒绝:未知布局模板 ${op.layoutId}`); break; }
        r.layoutTemplate = op.layoutId; break; }
      case 'setDesign': {
        const dims = ['palette','typography','iconography','wallpaper','card','bubble',
          'navigation','lockscreen','decor','motion','spacing'];
        if (!dims.includes(op.dimension)) { notes.push(`拒绝:未知设计维度 ${op.dimension}`); break; }
        if (JSON.stringify(op.patch).match(/<script|javascript:|url\(\s*['"]?https?:/i)) {
          notes.push('拒绝:设计补丁含代码或外链'); break; }
        r.design = r.design || defaultDesign();
        Object.assign((r.design as unknown as Record<string,object>)[op.dimension], op.patch);
        break; }
      case 'addComponent': {
        if (!componentById(op.componentId)) { notes.push(`拒绝:未知组件 ${op.componentId}`); break; }
        r.components = r.components || [];
        r.components.push({ id: 'cmp' + (r.components.length + 1),
          componentId: op.componentId, size: 'M', text: String(op.text || '').slice(0, 80) });
        break; }
      case 'setCreationMode': r.creationMode = op.mode; break;
      default: notes.push(`拒绝:未知操作 ${(op as {op:string}).op}`);
    }
  }
  const issues = validateRecipe(r);
  if (hasError(issues)) throw new Error('Diff 应用后校验未通过:' + issues.map(i => i.message).join(';'));
  return { recipe: r, notes };
}
