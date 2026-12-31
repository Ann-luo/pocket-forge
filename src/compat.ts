// 导入导出兼容:自家 p-ent-phone 格式优先,校验整份拒绝、不写一半。
// 配方信封 / pent-custom 工坊包 v1-v2 / pent-memory(-all) / p-ent 全量备份 v1-v3。
import type { Recipe, CustomApp, ComponentInstance } from './types';

export function checksum(str: string): string { // 与本体 phard.checksum 同算法
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    h1 = Math.imul(h1 ^ str.charCodeAt(i), 0x01000193) >>> 0;
    h2 = (Math.imul(h2, 31) + str.charCodeAt(i)) >>> 0;
  }
  return h1.toString(16) + '-' + h2.toString(16) + '-' + str.length;
}
export function customChecksum(s: string): string { // 与本体 _pcChecksum 同算法
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, n = 5000) => String(v ?? '').slice(0, n);

export interface RecipeEnvelope { kind:'pocketforge-recipe'; version:1; checksum:string; recipe:Recipe }
export function wrapRecipe(recipe: Recipe): RecipeEnvelope {
  return { kind:'pocketforge-recipe', version:1,
    checksum: checksum(JSON.stringify(recipe)), recipe };
}
export function unwrapRecipe(data: unknown): Recipe {
  if (isObj(data) && data.kind === 'pocketforge-recipe') {
    if (data.version !== 1) throw new Error('不支持的配方版本:' + data.version);
    if (!isObj(data.recipe)) throw new Error('配方信封里没有 recipe');
    if (data.checksum !== checksum(JSON.stringify(data.recipe)))
      throw new Error('配方校验和不匹配,文件可能损坏或被改过,已整份拒绝');
    return data.recipe as unknown as Recipe;
  }
  if (isObj(data) && data.schemaVersion === 1 && Array.isArray(data.modules))
    return data as unknown as Recipe; // 旧版裸配方兼容
  throw new Error('不是掌间造物配方(支持新版信封与旧版裸配方)');
}

export type ImportKind = 'recipe'|'pent-custom'|'pent-memory'|'pent-backup'|'unknown';
export function detectImport(data: unknown): ImportKind {
  if (Array.isArray(data)) return 'pent-memory'; // 本体记忆裸数组旧导出
  if (!isObj(data)) return 'unknown';
  if (data.kind === 'pocketforge-recipe' || (data.schemaVersion === 1 && Array.isArray(data.modules))) return 'recipe';
  if (data.kind === 'pent-custom') return 'pent-custom';
  if (data.type === 'pent-memory' || data.type === 'pent-memory-all') return 'pent-memory';
  if ((data.app === 'p-ent-phone' || data.ls || data.idb) &&
      (data.v === 1 || data.v === 2 || data.v === 3 || data.v === undefined)) return 'pent-backup';
  return 'unknown';
}

function pentItemToCustom(raw: Record<string, unknown>, prefix: string): CustomApp {
  const type = str(raw.type, 20);
  const items = Array.isArray(raw.items) ? raw.items : [];
  const itemText = items.map(i => isObj(i) ? str(i.text, 200) : '').filter(Boolean).join('\n');
  const content = str(raw.content) || str(raw.lastApi);
  const kind: CustomApp['kind'] =
    type === 'list' || type === 'check' || type === 'habit' ? 'list'
    : type === 'counter' || type === 'count' || type === 'goal' || type === 'progress' ? 'counter'
    : type === 'link' ? 'link' : 'note';
  const body = kind === 'list' ? (itemText || content)
    : kind === 'link' ? (str(raw.url, 500) || content)
    : kind === 'counter' ? [content, raw.count !== undefined ? `当前:${raw.count}${str(raw.unit,12)}` : '',
        raw.target !== undefined ? `目标:${raw.target}${str(raw.unit,12)}` : ''].filter(Boolean).join('\n')
    : [content, itemText, raw.date ? `日期:${str(raw.date,20)}` : ''].filter(Boolean).join('\n');
  return { id: prefix + str(raw.id, 48).replace(/[^\w-]/g, '_'),
    name: str(raw.name, 30) || '我的小页', icon: str(raw.icon, 8) || '⭐', kind, body };
}
export function convertPentCustom(data: unknown):
  { customApps: CustomApp[]; components: ComponentInstance[]; report: string } {
  if (!isObj(data) || data.kind !== 'pent-custom') throw new Error('不是 p-ent-phone 自定义工坊包');
  if (!Array.isArray(data.widgets) || !Array.isArray(data.apps))
    throw new Error('工坊包格式不对:widgets/apps 必须是数组');
  if (data.widgets.length > 50 || data.apps.length > 50) throw new Error('工坊包条目太多(每类最多50)');
  const lock = isObj(data.lockSettings) ? data.lockSettings : { widgets:{}, apps:{} };
  const expect = Number(data.v) >= 2
    ? customChecksum(JSON.stringify([data.widgets, data.apps, lock]))
    : customChecksum(JSON.stringify([data.widgets, data.apps]));
  if (data.checksum !== undefined && data.checksum !== expect) throw new Error('工坊包校验和不对,文件可能损坏或被改过,已整份拒绝');
  const customApps: CustomApp[] = []; const components: ComponentInstance[] = [];
  for (const w of data.widgets) if (isObj(w)) {
    if (w.type === 'text' || w.type === 'quote' || w.type === 'mood' || w.type === 'countdown')
      components.push({ id:'pentw-' + str(w.id,40), componentId:'widget-text', size:'M',
        text: (str(w.name,30) + (w.content ? ':' + str(w.content,200) : '')).slice(0,80) });
    else customApps.push(pentItemToCustom(w, 'pentw-'));
  }
  for (const a of data.apps) if (isObj(a)) customApps.push(pentItemToCustom(a, 'penta-'));
  return { customApps, components,
    report:`已导入 p-ent 工坊包:${customApps.length} 个自定义页、${components.length} 个文字组件(校验通过)` };
}
export function exportPentCustom(recipe: Recipe): Record<string, unknown> {
  const apps = (recipe.customApps || []).map(ca => ({
    id: ca.id, name: ca.name, icon: ca.icon || '⭐',
    type: ca.kind === 'list' ? 'list' : ca.kind === 'counter' ? 'counter'
      : ca.kind === 'link' ? 'link' : 'note',
    content: ca.kind === 'list' ? '' : ca.body,
    items: ca.kind === 'list' ? ca.body.split('\n').filter(Boolean).map(t => ({ text:t, done:false })) : [],
    url: ca.kind === 'link' ? ca.body.trim() : '', count:0, target:10, unit:'', date:'',
    desc:'由掌间造物 PocketForge 导出', useApi:false, aiLockable:false, updatedAt:0 }));
  const widgets = (recipe.components || []).filter(c => c.componentId === 'widget-text')
    .map(c => ({ id:c.id, name:'文字组件', icon:'📌', type:'text', content:c.text || '',
      items:[], url:'', count:0, target:10, unit:'', date:'', desc:'由掌间造物导出',
      useApi:false, aiLockable:false, updatedAt:0 }));
  const lockSettings = { widgets:Object.fromEntries(widgets.map(w => [w.id,{aiLockable:false}])),
    apps:Object.fromEntries(apps.map(a => [a.id,{aiLockable:false}])) };
  const pack: Record<string, unknown> = { v:2, kind:'pent-custom',
    format:'p-ent-phone 自定义工坊包 v2（JSON）', widgets, apps, lockSettings, t:0 };
  pack.checksum = customChecksum(JSON.stringify([widgets, apps, lockSettings]));
  return pack;
}

export function memoryChecksum(data: Record<string, unknown>): string {
  return checksum(JSON.stringify({ type:data.type, topics:data.topics || null,
    conv:data.conv || '', memories:data.memories || null, settings:data.settings || null }));
}
export function convertPentMemory(data: unknown):
  { customApps: CustomApp[]; count:number; report:string } {
  let topics: { name:string; memories:unknown[] }[] = [];
  if (Array.isArray(data)) topics = [{ name:'导入记忆', memories:data }];
  else if (isObj(data) && (data.type === 'pent-memory' || data.type === 'pent-memory-all')) {
    if (data.checksum && data.checksum !== memoryChecksum(data))
      throw new Error('记忆包校验和不匹配,文件可能损坏或被改过,已整份拒绝');
    if (data.type === 'pent-memory-all' && Array.isArray(data.topics))
      topics = data.topics.filter(isObj).map(t => ({
        name: [isObj(t.room) ? str(t.room.name,40) : '', isObj(t.topic) ? str(t.topic.name,40) : '']
          .filter(Boolean).join('-') || '记忆',
        memories: Array.isArray(t.memories) ? t.memories : [] }));
    else topics = [{ name:'导入记忆', memories:Array.isArray(data.memories) ? data.memories : [] }];
  } else throw new Error('不是 p-ent-phone 记忆包');
  let count = 0;
  const customApps = topics.map((t, i) => {
    const lines = t.memories.slice(0, 8000).map(m => {
      if (!isObj(m)) return '';
      const text = str(m.text, 2000); if (!text) return '';
      count++;
      return (m.pin || m.pinned ? '📌 ' : '') + text;
    }).filter(Boolean);
    return { id:'pentmem-' + i, name:(t.name + '·记忆').slice(0,30), icon:'🧠',
      kind:'note' as const, body:lines.join('\n') };
  }).filter(c => c.body);
  return { customApps, count,
    report:`已导入 p-ent 记忆:${count} 条存为 ${customApps.length} 个记忆页(配方不含私人数据,完整记忆请在成品救急页导入)` };
}

export function validatePentBackup(data: unknown):
  { ls:Record<string,unknown>; idb:Record<string,unknown>; report:string } {
  if (!isObj(data)) throw new Error('无效备份文件');
  const v = data.v === undefined ? 1 : Number(data.v);
  if (![1,2,3].includes(v)) throw new Error('不支持的 p-ent 备份版本:' + data.v);
  const ls = isObj(data.ls) ? data.ls : {};
  const idb = isObj(data.idb) ? data.idb : {};
  if (data.checksum && data.checksum !== checksum(JSON.stringify({ ls, idb })))
    throw new Error('p-ent 备份校验和不匹配,文件可能损坏或被改过,已整份拒绝');
  return { ls, idb, report:`p-ent 全量备份 v${v} 校验通过:本地 ${Object.keys(ls).length} 项 + 大库 ${Object.keys(idb).length} 项` };
}
