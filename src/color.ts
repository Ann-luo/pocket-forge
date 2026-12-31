// 掌间造物 PocketForge · 对比度计算与自动修正(阶段1)
// 目标:浅色按钮文字不可见、配色对比不足时,一键把文字色推到 >=4.5:1,
// 只动文字/次要文字/按钮文字,不改用户选的背景与强调色本身。
function parseHex(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (rgb: [number, number, number]) =>
  '#' + rgb.map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');
function lum(hex: string): number {
  const rgb = parseHex(hex); if (!rgb) return 0;
  const f = (c: number) => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  return .2126 * f(rgb[0]) + .7152 * f(rgb[1]) + .0722 * f(rgb[2]);
}
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
}
// 把 fg 朝黑或白(取能更快达标的方向)逐步混合,直到对 bg 达到 target。
export function fixContrast(fg: string, bg: string, target = 4.5): string {
  if (!parseHex(fg) || !parseHex(bg)) return fg;
  if (contrast(fg, bg) >= target) return fg.toLowerCase();
  const rgb = parseHex(fg)!;
  const towardBlack = contrast('#000000', bg) >= contrast('#ffffff', bg);
  const end: [number, number, number] = towardBlack ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const mixed: [number, number, number] = [
      rgb[0] + (end[0] - rgb[0]) * t,
      rgb[1] + (end[1] - rgb[1]) * t,
      rgb[2] + (end[2] - rgb[2]) * t,
    ];
    const hex = toHex(mixed);
    if (contrast(hex, bg) >= target) return hex;
  }
  return towardBlack ? '#000000' : '#ffffff';
}
export interface ContrastFixable {
  bg: string; surface: string; text: string; muted: string; accent: string; onAccent: string;
}
// 返回修正后的副本(不改入参):正文对 bg/surface、次要文字、按钮文字全部 >=4.5:1。
export function fixThemeContrast<T extends ContrastFixable>(t: T): T {
  // 默认自动配好达标,不用用户调:正文/次要/按钮文字对所有实际底色 >=4.5:1,
  // 图标线条(非文字) >=3:1。只推文字/线条色,不改用户选的背景与强调色。
  const out = { ...t } as T & Record<string, string> & {heroInk?:string;iconInk?:string};
  const extra = ['tile', 'bubbleSelf', 'bubbleOther', 'inputBg']
    .map(k => out[k]).filter(v => typeof v === 'string' && v.startsWith('#'));
  for (let round = 0; round < 2; round++) {
    for (const bg of [out.bg, out.surface, ...extra]) {
      out.text = fixContrast(out.text, bg);
      out.muted = fixContrast(out.muted, bg);
    }
    if (out.heroInk) for (const bg of [out.surface, out.bg])
      out.heroInk = fixContrast(out.heroInk, bg);
    if (out.iconInk) for (const bg of [out.tile, out.surface].filter(Boolean))
      out.iconInk = fixContrast(out.iconInk, bg, 3);
  }
  out.onAccent = fixContrast(out.onAccent, out.accent);
  return out;
}
export function contrastReport(t: ContrastFixable) {
  return {
    textOnBg: contrast(t.text, t.bg),
    textOnSurface: contrast(t.text, t.surface),
    mutedOnBg: contrast(t.muted, t.bg),
    onAccent: contrast(t.onAccent, t.accent),
  };
}
