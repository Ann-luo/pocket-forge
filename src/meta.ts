// 掌间造物 PocketForge · 元模板系统(阶段2)
// 核心:功能逻辑 / 页面结构 / 布局 / 视觉 / 素材 / 交互解耦。
// 官方五主题只是「一组设计配置的集合」(预设),不是设计空间上限。
// 布局库/主题库/组件库/素材库/功能库均为可注册扩展接口:
// 新增风格 = 注册一条声明,不改打包器底层;未知 id 由校验器报错,不静默失效。
import type { Recipe, ThemeTokens, DesignRecipe, LayoutTemplate, ComponentDef,
  AssetDef, ThemeRecipe, CreationMode } from './types';
import { THEMES, themeById } from './themes';
import { fixThemeContrast } from './color';

export const META_VERSION = '2.0.0';

// ---------- 通用基础模板(不绑定任何现有主题) ----------
export const NEUTRAL_THEME: ThemeTokens = {
  id: 'blank', name: '空白画布', tagline: '从零创造 · 无预设装饰',
  bg: '#f6f6f8', surface: '#ffffff', text: '#22242a', muted: '#5c6068',
  accent: '#5b5bd6', onAccent: '#ffffff', radius: 16,
  tile: '#ececf2', tileBorder: 'rgba(34,36,42,.12)', iconInk: '#3c3f47', heroInk: '#22242a',
  bubbleSelf: '#dedeF8', bubbleOther: '#ffffff', headerBg: 'rgba(246,246,248,.92)',
  inputBg: '#ececf2', dockBg: 'rgba(255,255,255,.82)', tileRadius: '16px',
  decor: 'none', art: '',
  fontDisplay: 'system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',
};

export function defaultDesign(): DesignRecipe {
  return {
    palette: {}, // 空 = 跟随主题令牌;填了则逐项覆盖(独立维度)
    typography: { family: 'system', display: 'theme', scale: 1 },
    iconography: { shape: 'theme', style: 'line', size: 60 },
    wallpaper: { kind: 'theme', value: '' },
    card: { radius: -1, shadow: 'soft', border: 'hairline' }, // radius -1 = 跟随主题
    bubble: { radius: 18, tail: 'soft' },
    navigation: { style: 'dock', labels: true },
    lockscreen: { enabled: false, style: 'minimal' },
    decor: { kind: 'theme', intensity: 1 },
    motion: { level: 'gentle' },
    spacing: { density: 'regular', gap: 14, padding: 16 },
    iconOverrides: {},
  };
}

// 从一套完整主题拆解出独立设计维度(主题配方化:拆解)
export function decomposeTheme(t: ThemeTokens): DesignRecipe {
  const d = defaultDesign();
  d.palette = { bg: t.bg, surface: t.surface, text: t.text, muted: t.muted,
    accent: t.accent, onAccent: t.onAccent, tile: t.tile, iconInk: t.iconInk,
    heroInk: t.heroInk, bubbleSelf: t.bubbleSelf, bubbleOther: t.bubbleOther };
  d.card.radius = t.radius;
  d.iconography.shape = t.tileRadius === '50%' ? 'circle'
    : t.tileRadius === '8px' ? 'square' : t.tileRadius === '24px' ? 'squircle' : 'rounded';
  d.decor.kind = (t.decor && t.decor !== 'none') ? t.decor : 'none';
  d.wallpaper = { kind: 'theme', value: t.art || '' };
  d.typography.display = t.id === 'pixel' ? 'mono' : t.id === 'moonlight' ? 'serif' : 'theme';
  return d;
}

// 混搭:以 base 为底,按维度从 other 抽取(主题配方化:混搭)
export type DesignDimension = keyof DesignRecipe;
export function mixDesign(base: DesignRecipe, other: DesignRecipe,
  dims: DesignDimension[]): DesignRecipe {
  const out: DesignRecipe = JSON.parse(JSON.stringify(base));
  for (const dim of dims) (out as unknown as Record<string, unknown>)[dim] =
    JSON.parse(JSON.stringify(other[dim]));
  return out;
}

// 把设计维度应用到主题令牌上(功能与外观分离:只产出令牌,不碰功能/数据)
export function applyDesign(theme: ThemeTokens, design?: DesignRecipe): ThemeTokens {
  if (!design) return theme;
  const t: ThemeTokens = { ...theme };
  const p = design.palette || {};
  for (const k of ['bg','surface','text','muted','accent','onAccent','tile','iconInk',
    'heroInk','bubbleSelf','bubbleOther'] as const)
    if (p[k]) (t as unknown as Record<string, unknown>)[k] = p[k];
  if (design.card && design.card.radius >= 0) t.radius = design.card.radius;
  const shapeRadius: Record<string, string> = { circle: '50%', squircle: '24px',
    rounded: '18px', square: '8px' };
  if (design.iconography && shapeRadius[design.iconography.shape])
    t.tileRadius = shapeRadius[design.iconography.shape];
  if (design.decor && design.decor.kind !== 'theme')
    t.decor = design.decor.kind === 'none' ? 'none'
      : (design.decor.kind as ThemeTokens['decor']);
  if (design.wallpaper && design.wallpaper.kind === 'theme' && design.wallpaper.value)
    t.art = design.wallpaper.value;
  if (design.wallpaper && design.wallpaper.kind !== 'theme') t.art = '';
  const fonts: Record<string, string> = {
    system: 'system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',
    serif: '"Songti SC","STSong","SimSun",serif',
    mono: 'ui-monospace,"Courier New",monospace',
    rounded: '"Yuanti SC","PingFang SC","Microsoft YaHei",sans-serif',
  };
  if (design.typography?.display && fonts[design.typography.display])
    t.fontDisplay = fonts[design.typography.display];
  return fixThemeContrast(t);
}

// ---------- 布局库(可注册扩展) ----------
export const LAYOUTS: LayoutTemplate[] = [
  { id: 'blocks', name: '积木桌面', desc: '时钟块+插画块+应用簇+Dock,方案C', version: '1.0.0',
    structure: 'blocks', columns: 4, hero: 'split', dock: true },
  { id: 'grid', name: '经典图标网格', desc: '大标题+整齐图标网格+Dock', version: '1.0.0',
    structure: 'grid', columns: 4, hero: 'title', dock: true },
  { id: 'cards', name: '卡片布局', desc: '每个应用一张大卡片,信息优先', version: '1.0.0',
    structure: 'cards', columns: 2, hero: 'title', dock: false },
  { id: 'minimal', name: '极简布局', desc: '大时钟+文字列表,几乎无装饰', version: '1.0.0',
    structure: 'minimal', columns: 1, hero: 'clock', dock: false },
  { id: 'list', name: '列表布局', desc: '一行一个应用,图标加名称加箭头', version: '1.0.0',
    structure: 'list', columns: 1, hero: 'title', dock: true },
];
const layoutRegistry = new Map(LAYOUTS.map(l => [l.id, l]));
export function registerLayout(l: LayoutTemplate): void {
  if (!l.id || !l.structure) throw new Error('布局模板必须声明 id 与 structure');
  layoutRegistry.set(l.id, l);
}
export const layoutById = (id?: string) => layoutRegistry.get(id || 'blocks');
export const listLayouts = () => [...layoutRegistry.values()];

// ---------- 组件库(桌面组件,可注册扩展;模板型,不运行用户代码) ----------
export const COMPONENTS: ComponentDef[] = [
  { id: 'widget-clock', name: '时钟组件', kind: 'clock', version: '1.0.0', desc: '大时间与日期' },
  { id: 'widget-art', name: '插画组件', kind: 'art', version: '1.0.0', desc: '主题插画或自传图片' },
  { id: 'widget-text', name: '文字组件', kind: 'text', version: '1.0.0', desc: '一句自己写的话' },
  { id: 'widget-note', name: '便签组件', kind: 'note', version: '1.0.0', desc: '可编辑便签,存在成品本地' },
];
const componentRegistry = new Map(COMPONENTS.map(c => [c.id, c]));
export function registerComponent(c: ComponentDef): void {
  if (!c.id || !c.kind) throw new Error('组件必须声明 id 与 kind');
  componentRegistry.set(c.id, c);
}
export const componentById = (id: string) => componentRegistry.get(id);
export const listComponents = () => [...componentRegistry.values()];

// ---------- 主题库 / 素材库 / 功能库扩展接口 ----------
// 主题库:官方五套 + 空白画布为内置预设;用户主题以 ThemeRecipe 形式导入注册。
const themeRegistry = new Map<string, ThemeTokens>(
  [...THEMES, NEUTRAL_THEME].map(t => [t.id, t]));
export function registerTheme(t: ThemeTokens): void {
  if (!t.id || !t.bg) throw new Error('主题必须声明 id 与基础令牌');
  themeRegistry.set(t.id, t);
}
export const listThemes = () => [...themeRegistry.values()];
export const registeredTheme = (id: string) => themeRegistry.get(id) || themeById(id);

// 素材库:用户上传素材以 data URL 进配方(图片/字体),有类型与体积上限;
// 素材是创作内容不是私人数据,但仍禁止脚本类素材(SVG 需清洗后才允许,本阶段不收)。
export const ASSET_LIMITS = { image: 1_500_000, font: 2_000_000, total: 6_000_000 };
export function validateAsset(a: AssetDef): string | null {
  if (!a.id || !a.name) return '素材缺少 id 或名称';
  if (a.kind === 'image') {
    if (!/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i.test(a.dataUrl || ''))
      return `素材「${a.name}」只接受 PNG/JPEG/WebP/GIF 图片`;
    if ((a.dataUrl || '').length > ASSET_LIMITS.image) return `素材「${a.name}」超过 1.5MB 上限`;
  } else if (a.kind === 'font') {
    if (!/^data:(font\/(woff2|woff|ttf|otf)|application\/(x-font-ttf|font-woff2|octet-stream));base64,[a-z0-9+/]+={0,2}$/i.test(a.dataUrl || ''))
      return `素材「${a.name}」只接受 woff2/woff/ttf/otf 字体`;
    if ((a.dataUrl || '').length > ASSET_LIMITS.font) return `素材「${a.name}」超过 2MB 上限`;
  } else return `未知素材类型:${a.kind}`;
  return null;
}

// ---------- 主题配方(独立导入导出 / 另存为新主题) ----------
export function exportThemeRecipe(name: string, theme: ThemeTokens,
  design: DesignRecipe, layoutId: string): ThemeRecipe {
  return { kind: 'pocketforge-theme', version: 1, name: name.slice(0, 40),
    theme: { ...theme }, design: JSON.parse(JSON.stringify(design)), layoutId,
    license: 'CC BY-NC 4.0' };
}
export function importThemeRecipe(raw: unknown): ThemeRecipe {
  const t = raw as ThemeRecipe;
  if (!t || t.kind !== 'pocketforge-theme' || t.version !== 1)
    throw new Error('不是掌间造物主题配方(pocketforge-theme v1)');
  if (!t.theme?.bg || !t.design) throw new Error('主题配方缺令牌或设计维度');
  if (JSON.stringify(t).match(/api[_-]?key|secret|password/i))
    throw new Error('主题配方不允许包含密钥字段');
  return { ...t, design: { ...defaultDesign(), ...t.design } };
}
export function applyThemeRecipe(r: Recipe, tr: ThemeRecipe): Recipe {
  const out: Recipe = JSON.parse(JSON.stringify(r));
  out.theme = { ...tr.theme };
  out.design = JSON.parse(JSON.stringify(tr.design));
  if (tr.layoutId && layoutById(tr.layoutId)) out.layoutTemplate = tr.layoutId;
  return out;
}

// ---------- 三种创造方式 ----------
export function blankRecipe(name = '我的小手机'): Recipe {
  return { schemaVersion: 1, name, modules: ['core-platform', 'identity-engine', 'ai-engine', 'chat-core', 'calculator', 'memo'],
    theme: { ...NEUTRAL_THEME }, layout: [], options: {}, customApps: [],
    layoutTemplate: 'grid', design: defaultDesign(), assets: [], components: [],
    creationMode: 'blank' };
}
export function presetRecipe(themeId: string, name = '我的小手机'): Recipe {
  const t = registeredTheme(themeId) || THEMES[0];
  return { schemaVersion: 1, name,
    modules: ['core-platform', 'identity-engine', 'ai-engine', 'chat-core', 'clock', 'calculator', 'memo'],
    theme: { ...t }, layout: [], options: {}, customApps: [],
    layoutTemplate: 'blocks', design: decomposeTheme(t), assets: [], components: [],
    creationMode: 'quick' };
}
export const CREATION_MODES: { id: CreationMode; name: string; desc: string }[] = [
  { id: 'quick', name: '快速套用', desc: '选一套官方主题,一键生成' },
  { id: 'free', name: '自由组合', desc: '布局、配色、字体、图标逐项自己搭' },
  { id: 'blank', name: '空白创造', desc: '无预设装饰,从零搭出自己的样子' },
];
