// 掌间造物 PocketForge · 阶段3 降门槛:灵感库 + 本地智能搭配
// 全部本地运行,不依赖付费 API:风格库是审美预设的集合,智能搭配用
// 种子随机在「和谐区间」内组合(同种子同结果,可复现/可分享),
// 锁定喜欢的元素后重搭只换没锁的部分。AI 自然语言/参考图只预留
// 结构化配方接口(见文末),本地关键词与取色先行可用。
import type { Recipe, ThemeTokens, DesignRecipe, RecipeDiffOp } from './types';
import { defaultDesign } from './meta';
import { fixThemeContrast } from './color';

export type LockKey = 'palette'|'layout'|'typography'|'iconography'|'card'|
  'bubble'|'navigation'|'decor'|'motion'|'spacing';
export const LOCKABLE: { id: LockKey; name: string }[] = [
  { id: 'palette', name: '配色' }, { id: 'layout', name: '布局' },
  { id: 'typography', name: '字体' }, { id: 'iconography', name: '图标' },
  { id: 'card', name: '卡片' }, { id: 'bubble', name: '气泡' },
  { id: 'navigation', name: '导航' }, { id: 'decor', name: '装饰' },
  { id: 'motion', name: '动效' }, { id: 'spacing', name: '间距' },
];

export interface InspirationStyle {
  id: string; name: string; mood: string; desc: string; tags: string[];
  dark: boolean; hue: number; sat: number; accentHue: number; accentSat: number;
  layouts: string[]; radius: number;
  iconShape: DesignRecipe['iconography']['shape'];
  font: DesignRecipe['typography']['display'];
  nav: DesignRecipe['navigation']['style'];
  bubbleTail: DesignRecipe['bubble']['tail'];
  motion: DesignRecipe['motion']['level'];
  density: DesignRecipe['spacing']['density'];
  shadow: DesignRecipe['card']['shadow'];
  border: DesignRecipe['card']['border'];
}
const S = (s: Partial<InspirationStyle> & Pick<InspirationStyle,'id'|'name'|'mood'|'desc'|'hue'|'accentHue'>): InspirationStyle => ({
  tags: [], dark: false, sat: 45, accentSat: 70, layouts: ['blocks','grid','cards'],
  radius: 18, iconShape: 'rounded', font: 'system', nav: 'dock', bubbleTail: 'soft',
  motion: 'gentle', density: 'regular', shadow: 'soft', border: 'hairline', ...s,
});
// 灵感库:不局限于官方五主题,按感觉找,不用懂设计术语
export const INSPIRATIONS: InspirationStyle[] = [
  S({ id:'strawberry-cream', name:'奶油草莓', mood:'治愈', desc:'粉粉软软,像草莓奶油蛋糕', tags:['粉色','可爱','甜','少女','奶油'], hue:345, sat:55, accentHue:348, accentSat:75, radius:24, iconShape:'circle', font:'rounded', motion:'lively' }),
  S({ id:'mint-soda', name:'薄荷苏打', mood:'清新', desc:'凉凉的气泡感,夏天午后', tags:['绿色','清凉','夏天','汽水','清爽'], hue:155, sat:40, accentHue:168, accentSat:65, radius:20, iconShape:'squircle' }),
  S({ id:'grape-soda', name:'葡萄汽水', mood:'梦幻', desc:'紫色气泡,带一点星星', tags:['紫色','星空','梦','汽水'], hue:262, sat:45, accentHue:275, accentSat:70, radius:22, iconShape:'circle', motion:'lively' }),
  S({ id:'caramel-latte', name:'焦糖拿铁', mood:'治愈', desc:'暖棕奶咖,安安静静', tags:['棕色','咖啡','温暖','秋天','复古'], hue:28, sat:42, accentHue:24, accentSat:62, radius:16, font:'serif' }),
  S({ id:'sea-salt-lemon', name:'海盐柠檬', mood:'清新', desc:'蓝黄撞色,海边阳光', tags:['蓝色','黄色','海边','阳光','明亮'], hue:198, sat:45, accentHue:46, accentSat:85, radius:18, iconShape:'squircle', motion:'lively' }),
  S({ id:'sakura-jelly', name:'樱花奶冻', mood:'治愈', desc:'淡淡樱粉,轻轻柔柔', tags:['粉色','樱花','春天','柔软','日系'], hue:335, sat:38, accentHue:338, accentSat:60, radius:26, iconShape:'circle', font:'rounded', density:'roomy' }),
  S({ id:'moss-forest', name:'森系苔原', mood:'自然', desc:'深绿与原木,森林呼吸', tags:['绿色','森林','植物','自然','安静'], hue:120, sat:32, accentHue:95, accentSat:45, radius:14, font:'serif', density:'roomy' }),
  S({ id:'desert-sunset', name:'沙漠落日', mood:'复古', desc:'橙红渐层,黄昏公路', tags:['橙色','落日','黄昏','旅行','暖'], hue:22, sat:55, accentHue:12, accentSat:78, radius:14, font:'serif', shadow:'hard' }),
  S({ id:'neon-night', name:'极夜霓虹', mood:'夜晚', desc:'深蓝底霓虹光,夜里最亮', tags:['深色','霓虹','夜晚','酷','赛博'], dark:true, hue:232, sat:55, accentHue:190, accentSat:90, radius:16, iconShape:'squircle', motion:'lively', shadow:'none', border:'bold' }),
  S({ id:'cyber-arena', name:'电竞黑红', mood:'酷', desc:'黑底红光,干脆利落', tags:['黑色','红色','电竞','酷','游戏','深色'], dark:true, hue:0, sat:18, accentHue:355, accentSat:85, radius:8, iconShape:'square', font:'mono', shadow:'hard', border:'bold', motion:'lively', density:'compact' }),
  S({ id:'mono-minimal', name:'黑白极简', mood:'极简', desc:'只有黑白灰,干净克制', tags:['黑白','极简','干净','高级','简约'], hue:220, sat:6, accentHue:220, accentSat:10, radius:10, layouts:['minimal','list','grid'], nav:'none', shadow:'none', density:'roomy', motion:'none' }),
  S({ id:'newspaper', name:'报纸编辑', mood:'复古', desc:'衬线大标题,纸面排版', tags:['报纸','文字','复古','文艺','纸'], hue:42, sat:28, accentHue:8, accentSat:55, radius:4, iconShape:'square', font:'serif', layouts:['list','cards','minimal'], shadow:'none', border:'bold' }),
  S({ id:'film-photo', name:'复古胶片', mood:'复古', desc:'褪色暖调,旧照片感', tags:['胶片','怀旧','照片','暖','旧'], hue:36, sat:35, accentHue:18, accentSat:55, radius:10, font:'serif', shadow:'hard' }),
  S({ id:'cloud-dream', name:'云朵梦境', mood:'梦幻', desc:'浅蓝浅紫,像躺在云上', tags:['云','梦','浅蓝','柔软','睡前'], hue:215, sat:42, accentHue:258, accentSat:55, radius:28, iconShape:'circle', font:'rounded', density:'roomy' }),
  S({ id:'deep-sea', name:'海洋深潜', mood:'夜晚', desc:'深海蓝绿,安静发光', tags:['深海','蓝色','深色','安静','夜晚'], dark:true, hue:205, sat:58, accentHue:172, accentSat:70, radius:20, iconShape:'squircle', density:'roomy' }),
  S({ id:'rose-gold', name:'玫瑰金', mood:'梦幻', desc:'粉金细闪,精致一点', tags:['粉金','精致','轻奢','玫瑰'], hue:350, sat:35, accentHue:36, accentSat:65, radius:20, font:'serif', density:'roomy' }),
  S({ id:'ink-porcelain', name:'水墨青花', mood:'自然', desc:'青花蓝与宣纸白', tags:['水墨','青花','中国风','蓝白','文艺'], hue:212, sat:38, accentHue:218, accentSat:62, radius:8, font:'serif', layouts:['cards','list','blocks'], shadow:'none' }),
  S({ id:'winter-snow', name:'冬日雪原', mood:'极简', desc:'雪白与冰蓝,呼吸都轻', tags:['冬天','雪','白色','冰蓝','干净'], hue:202, sat:30, accentHue:200, accentSat:55, radius:22, iconShape:'squircle', density:'roomy', motion:'none' }),
  S({ id:'watermelon-summer', name:'夏日西瓜', mood:'活泼', desc:'红绿撞色,冰镇西瓜', tags:['西瓜','夏天','红色','绿色','活泼'], hue:140, sat:42, accentHue:352, accentSat:78, radius:22, iconShape:'circle', motion:'lively', font:'rounded' }),
  S({ id:'peach-oolong', name:'蜜桃乌龙', mood:'治愈', desc:'蜜桃粉配茶香,温温的', tags:['蜜桃','粉色','茶','温暖','可爱'], hue:14, sat:48, accentHue:345, accentSat:62, radius:24, iconShape:'circle', font:'rounded' }),
];
export const MOODS = [...new Set(INSPIRATIONS.map(s => s.mood))];
export const inspirationById = (id: string) => INSPIRATIONS.find(s => s.id === id);

// ---- 颜色工具:HSL 生成和谐配色,对比度由 fixThemeContrast 兜底 ----
export function hslHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const c = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(c * 255).toString(16).padStart(2, '0');
  };
  return '#' + f(0) + f(8) + f(4);
}
export function styleTokens(style: InspirationStyle, hueShift = 0): ThemeTokens {
  const h = style.hue + hueShift, ah = style.accentHue + hueShift;
  const t: ThemeTokens = style.dark ? {
    id: 'inspire-' + style.id, name: style.name, tagline: style.desc,
    bg: hslHex(h, style.sat, 12), surface: hslHex(h, style.sat - 6, 19),
    text: hslHex(h, 30, 92), muted: hslHex(h, 22, 72),
    accent: hslHex(ah, style.accentSat, 62), onAccent: hslHex(ah, 60, 12),
    radius: style.radius, tile: hslHex(h, style.sat - 4, 28),
    tileBorder: hslHex(h, style.sat, 34), iconInk: hslHex(ah, style.accentSat, 72),
    heroInk: hslHex(h, 35, 94), bubbleSelf: hslHex(ah, style.accentSat - 18, 30),
    bubbleOther: hslHex(h, style.sat - 6, 19), decor: 'none', art: '',
  } : {
    id: 'inspire-' + style.id, name: style.name, tagline: style.desc,
    bg: hslHex(h, style.sat, 94), surface: hslHex(h, Math.min(style.sat, 40), 98),
    text: hslHex(h, Math.min(style.sat + 8, 55), 24), muted: hslHex(h, 26, 42),
    accent: hslHex(ah, style.accentSat, 48), onAccent: '#ffffff',
    radius: style.radius, tile: hslHex(h, style.sat, 81),
    tileBorder: hslHex(h, style.sat, 70), iconInk: hslHex(ah, style.accentSat, 42),
    heroInk: hslHex(ah, style.accentSat, 38), bubbleSelf: hslHex(ah, style.accentSat, 86),
    bubbleOther: hslHex(h, Math.min(style.sat, 40), 98), decor: 'none', art: '',
  };
  return fixThemeContrast(t);
}
export function styleDesign(style: InspirationStyle, t: ThemeTokens): DesignRecipe {
  const d = defaultDesign();
  d.palette = { bg: t.bg, surface: t.surface, text: t.text, muted: t.muted,
    accent: t.accent, onAccent: t.onAccent, tile: t.tile, iconInk: t.iconInk,
    heroInk: t.heroInk, bubbleSelf: t.bubbleSelf, bubbleOther: t.bubbleOther };
  d.typography.display = style.font;
  d.iconography.shape = style.iconShape;
  d.card = { radius: style.radius, shadow: style.shadow, border: style.border };
  d.bubble = { radius: Math.min(28, style.radius + 2), tail: style.bubbleTail };
  d.navigation = { style: style.nav, labels: style.nav !== 'none' };
  d.decor = { kind: 'none', intensity: 0.6 };
  d.motion = { level: style.motion };
  d.spacing = style.density === 'compact' ? { density: 'compact', gap: 9, padding: 11 }
    : style.density === 'roomy' ? { density: 'roomy', gap: 18, padding: 20 }
    : { density: 'regular', gap: 14, padding: 16 };
  d.wallpaper = { kind: 'color', value: t.bg };
  return d;
}
export function applyInspiration(r: Recipe, styleId: string): Recipe {
  const style = inspirationById(styleId);
  if (!style) throw new Error('未知灵感风格:' + styleId);
  const out: Recipe = JSON.parse(JSON.stringify(r));
  const t = styleTokens(style);
  out.theme = t; out.design = styleDesign(style, t);
  out.layoutTemplate = style.layouts[0];
  out.creationMode = 'quick';
  return out;
}

// ---- 本地智能搭配:种子随机,和谐区间内组合,锁定元素不换 ----
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rngFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export interface ComposeResult { recipe: Recipe; style: InspirationStyle; seed: number;
  summary: string; }
export function smartCompose(base: Recipe, seed: number,
  locks: LockKey[] = [], mood?: string): ComposeResult {
  const rnd = rngFrom(seed);
  const pool = mood ? INSPIRATIONS.filter(s => s.mood === mood) : INSPIRATIONS;
  const style = pool[Math.floor(rnd() * pool.length)] || INSPIRATIONS[0];
  const hueShift = Math.round((rnd() - 0.5) * 24); // 和谐区间内微调,不乱跳色
  const t = styleTokens(style, hueShift);
  const design = styleDesign(style, t);
  // 维度内小变化:圆角/图标大小/间距在风格附近浮动
  design.card.radius = Math.max(0, style.radius + Math.round((rnd() - 0.5) * 8));
  design.iconography.size = 54 + Math.round(rnd() * 16);
  design.spacing.gap = Math.max(6, design.spacing.gap + Math.round((rnd() - 0.5) * 6));
  const layout = style.layouts[Math.floor(rnd() * style.layouts.length)];
  const out: Recipe = JSON.parse(JSON.stringify(base));
  const cur: DesignRecipe = { ...defaultDesign(), ...(out.design || {}) };
  const lockSet = new Set(locks);
  // 锁定的维度保留当前值,其余换新搭配
  const dimOf: Record<LockKey, (keyof DesignRecipe)[]> = {
    palette: ['palette','wallpaper'], layout: [], typography: ['typography'],
    iconography: ['iconography'], card: ['card'], bubble: ['bubble'],
    navigation: ['navigation'], decor: ['decor'], motion: ['motion'], spacing: ['spacing'],
  };
  for (const lock of lockSet)
    for (const dim of dimOf[lock])
      (design as unknown as Record<string, unknown>)[dim] =
        JSON.parse(JSON.stringify(cur[dim]));
  if (!lockSet.has('palette')) out.theme = t;
  else design.palette = { ...cur.palette };
  out.design = design;
  if (!lockSet.has('layout')) out.layoutTemplate = layout;
  out.creationMode = 'free';
  const kept = locks.length ? `,保留了你锁定的${locks.map(l =>
    LOCKABLE.find(x => x.id === l)?.name || l).join('、')}` : '';
  return { recipe: out, style, seed,
    summary: `「${style.name}」${style.desc}${kept}` };
}
// 换一组:一次给 4 个不同候选,点哪个用哪个
export function composeGroup(base: Recipe, seed: number,
  locks: LockKey[] = [], mood?: string, count = 4): ComposeResult[] {
  const out: ComposeResult[] = []; const seen = new Set<string>();
  for (let i = 0; out.length < count && i < count * 6; i++) {
    const c = smartCompose(base, seed + i * 7919, locks, mood);
    const key = c.style.id + c.recipe.layoutTemplate + c.recipe.theme.bg;
    if (seen.has(key)) continue;
    seen.add(key); out.push(c);
  }
  return out;
}

// ---- 本地自然语言理解(无 API):说感觉 -> 匹配风格与色相 ----
const KEYWORDS: [RegExp, string][] = [
  [/粉|少女|可爱|甜|草莓|樱花|蜜桃/, 'strawberry-cream'],
  [/薄荷|清凉|汽水|清爽|夏天.*凉/, 'mint-soda'],
  [/紫|葡萄|星星|梦幻/, 'grape-soda'],
  [/咖啡|拿铁|棕|秋天|温暖/, 'caramel-latte'],
  [/海边|柠檬|阳光|明亮/, 'sea-salt-lemon'],
  [/森林|植物|自然|森/, 'moss-forest'],
  [/落日|黄昏|橙|旅行/, 'desert-sunset'],
  [/霓虹|赛博|夜里|夜晚.*亮/, 'neon-night'],
  [/电竞|游戏|黑红|酷/, 'cyber-arena'],
  [/极简|黑白|干净|简约|高级/, 'mono-minimal'],
  [/报纸|文艺|文字|编辑/, 'newspaper'],
  [/胶片|怀旧|旧照片|复古/, 'film-photo'],
  [/云|睡前|柔软|梦/, 'cloud-dream'],
  [/深海|深蓝|安静.*蓝/, 'deep-sea'],
  [/玫瑰|粉金|精致/, 'rose-gold'],
  [/水墨|青花|中国风|国风/, 'ink-porcelain'],
  [/雪|冬天|冰/, 'winter-snow'],
  [/西瓜|活泼|热闹/, 'watermelon-summer'],
];
export function composeFromFeeling(base: Recipe, text: string,
  locks: LockKey[] = []): ComposeResult & { matched: string } {
  const hit = KEYWORDS.find(([re]) => re.test(text));
  const seed = hashSeed(text || '随便');
  if (!hit) {
    const c = smartCompose(base, seed, locks);
    return { ...c, matched: '没听出具体偏好,先按你的话随机搭了一组,不喜欢就换一组' };
  }
  const style = inspirationById(hit[1])!;
  // 用命中风格为底做一次智能搭配(同种子可复现)
  const c = smartCompose(base, seed, locks, style.mood);
  const forced = applyInspiration(base, style.id);
  const out: Recipe = locks.length ? c.recipe : forced;
  if (locks.length) { // 锁定时只借风格名义,维度仍尊重锁定
    out.theme = locks.includes('palette') ? out.theme : forced.theme;
  }
  return { recipe: out, style, seed,
    summary: `听懂了:「${style.name}」${style.desc}`,
    matched: `从「${text.slice(0, 24)}」匹配到${style.mood}感觉` };
}

// ---- 参考图取色(本地):像素样本 -> 和谐配色,不上传不联网 ----
export function paletteFromSamples(samples: [number, number, number][]): ThemeTokens {
  const px = samples.filter(p => p.every(v => v >= 0 && v <= 255));
  if (!px.length) throw new Error('参考图没有可用像素');
  const avg = [0, 1, 2].map(i => px.reduce((a, p) => a + p[i], 0) / px.length);
  const satOf = (p: [number, number, number]) =>
    (Math.max(...p) - Math.min(...p)) / (Math.max(...p) || 1);
  const vivid = [...px].sort((a, b) => satOf(b) - satOf(a))[0];
  const lumOf = (p: number[]) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
  const dark = lumOf(avg) < 110;
  const hex = (p: number[]) => '#' + p.map(v =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (p: number[], q: number[], t: number) => p.map((v, i) => v + (q[i] - v) * t);
  const bg = dark ? mix(avg, [10, 10, 18], 0.55) : mix(avg, [255, 255, 255], 0.78);
  const surface = dark ? mix(avg, [30, 30, 44], 0.45) : mix(avg, [255, 255, 255], 0.9);
  const accent = mix(vivid, dark ? [255, 255, 255] : [0, 0, 0], dark ? 0.12 : 0.08);
  const t: ThemeTokens = {
    id: 'inspire-reference', name: '参考图配色', tagline: '从你的参考图取色',
    bg: hex(bg), surface: hex(surface),
    text: dark ? '#f4f1ea' : hex(mix(avg, [20, 18, 24], 0.82)),
    muted: dark ? '#c9c4d8' : hex(mix(avg, [60, 58, 66], 0.62)),
    accent: hex(accent), onAccent: lumOf(accent) > 150 ? '#221c14' : '#ffffff',
    radius: 20, tile: hex(mix(bg, accent, 0.16)), iconInk: hex(accent),
    heroInk: hex(accent), bubbleSelf: hex(mix(bg, accent, 0.28)),
    bubbleOther: hex(surface), decor: 'none', art: '',
  };
  return fixThemeContrast(t);
}
export function applyReferencePalette(r: Recipe, samples: [number, number, number][]): Recipe {
  const out: Recipe = JSON.parse(JSON.stringify(r));
  const t = paletteFromSamples(samples);
  out.theme = t;
  const d: DesignRecipe = { ...defaultDesign(), ...(out.design || {}) };
  d.palette = { bg: t.bg, surface: t.surface, text: t.text, muted: t.muted,
    accent: t.accent, onAccent: t.onAccent, tile: t.tile, iconInk: t.iconInk,
    heroInk: t.heroInk, bubbleSelf: t.bubbleSelf, bubbleOther: t.bubbleOther };
  d.wallpaper = { kind: 'color', value: t.bg };
  out.design = d; out.creationMode = 'free';
  return out;
}

// ---- AI 辅助设计预留(阶段4 接模型):只产出结构化配方 Diff ----
// 自然语言/参考图 -> AI -> RecipeDiffOp[] -> 校验 -> 预览 -> 用户确认。
// 本地智能搭配不依赖此接口;没有 Key 时手动与本地搭配完整可用。
export interface AiDesignRequest {
  prompt: string; hasReferenceImage: boolean;
  system: string; allowedOps: string[];
}
export function buildAiDesignRequest(prompt: string, hasReferenceImage = false): AiDesignRequest {
  return {
    prompt: prompt.slice(0, 500), hasReferenceImage,
    allowedOps: ['setLayoutTemplate', 'setDesign', 'addComponent', 'setCreationMode', 'setName'],
    system: '你是小手机设计助手。只输出 JSON 数组,元素为配方操作:' +
      'setLayoutTemplate{layoutId:blocks|grid|cards|minimal|list}、' +
      'setDesign{dimension:palette|typography|iconography|card|bubble|navigation|decor|motion|spacing,patch}、' +
      'addComponent{componentId:widget-clock|widget-art|widget-text|widget-note,text}。' +
      '禁止输出代码/HTML/CSS/外链,配色须保证文字对比度>=4.5:1。' +
      (hasReferenceImage ? '用户附了参考图,请提炼其配色与氛围。' : ''),
  };
}
export function parseAiDesignOps(raw: string): RecipeDiffOp[] {
  const start = raw.indexOf('['), end = raw.lastIndexOf(']');
  if (start < 0 || end <= start) throw new Error('AI 回复里没有配方操作数组');
  const arr = JSON.parse(raw.slice(start, end + 1)) as RecipeDiffOp[];
  if (!Array.isArray(arr)) throw new Error('AI 配方不是数组');
  const allowed = new Set(['setLayoutTemplate','setDesign','addComponent','setCreationMode','setName']);
  for (const op of arr) {
    if (!allowed.has(op.op)) throw new Error('AI 配方含不允许的操作:' + op.op);
    if (/<script|javascript:|https?:\/\//i.test(JSON.stringify(op)))
      throw new Error('AI 配方含代码或外链,已拒绝');
  }
  return arr.slice(0, 24);
}
