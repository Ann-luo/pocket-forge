// 掌间造物 PocketForge · 五主题完整令牌(阶段1)
// 令牌值复用小手机 V4 本体 css/03-style.css 的 body[data-ptheme] 变量
// (月夜星尘/抹茶奶盖/像素王宫/雾蓝海盐/樱桃汽水),插画复用本体
// assets/*-art.webp 与 cherry-soda-art.svg(同项目原创素材,CC BY-NC 4.0)。
// 不是只换颜色:每套含图标底座、气泡、顶栏、Dock、展示字体与装饰语言。
import type { ThemeTokens } from './types';
import { fixThemeContrast } from './color';

export const THEMES: ThemeTokens[] = [
  { id: 'cherry', name: '樱桃汽水', tagline: '复古甜品 · 红格纹奶油',
    bg: '#fff3e6', surface: '#fffaf2', text: '#6b3230', muted: '#8a554f', accent: '#d63a3a', onAccent: '#ffffff',
    radius: 20, tile: '#fde8d8', tileBorder: 'rgba(214,58,58,.25)', iconInk: '#c93a3a', heroInk: '#c92f2f',
    bubbleSelf: '#fbd9d2', bubbleOther: '#fffaf2', headerBg: 'rgba(255,246,236,.92)', inputBg: '#fde8d8',
    dockBg: 'rgba(255,235,225,.78)', tileRadius: '50%', decor: 'cherry', art: 'cherry-soda-art',
    fontDisplay: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
  { id: 'moonlight', name: '月夜星尘', tagline: '深海蓝 · 星轨金环',
    bg: '#0e1e3d', surface: '#16294d', text: '#f2e7cd', muted: '#b9c4da', accent: '#e8c87a', onAccent: '#231a05',
    radius: 16, tile: '#1b3159', tileBorder: 'rgba(232,200,122,.35)', iconInk: '#e8c87a', heroInk: '#f2e7cd',
    bubbleSelf: '#27436e', bubbleOther: '#16294d', headerBg: 'rgba(14,30,61,.9)', inputBg: '#1b3159',
    dockBg: 'rgba(18,37,68,.78)', tileRadius: '18px', decor: 'moonlight', art: 'moonlight-art',
    fontDisplay: '"Songti SC","STSong","SimSun",serif' },
  { id: 'matcha', name: '抹茶奶盖', tagline: '植物奶油 · 自然光影',
    bg: '#f4f2df', surface: '#fdfcf2', text: '#4c5238', muted: '#5f6a45', accent: '#5f7f3e', onAccent: '#ffffff',
    radius: 22, tile: '#e7ecd2', tileBorder: 'rgba(110,125,75,.2)', iconInk: '#5d7a40', heroInk: '#5a4a2e',
    bubbleSelf: '#dfe8c8', bubbleOther: '#fdfcf2', headerBg: 'rgba(247,244,227,.92)', inputBg: '#e7ecd2',
    dockBg: 'rgba(253,252,242,.78)', tileRadius: '24px', decor: 'matcha', art: 'matcha-art',
    fontDisplay: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
  { id: 'pixel', name: '像素王宫', tagline: '复古 RPG · 描金方角',
    bg: '#241547', surface: '#33205f', text: '#f3e3bd', muted: '#c9b8e8', accent: '#e8c87a', onAccent: '#1d1403',
    radius: 6, tile: '#33205f', tileBorder: '#c9a44e', iconInk: '#f0d48a', heroInk: '#f0d48a',
    bubbleSelf: '#4a2f86', bubbleOther: '#33205f', headerBg: 'rgba(36,21,71,.92)', inputBg: '#33205f',
    dockBg: 'rgba(42,26,82,.82)', tileRadius: '8px', decor: 'pixel', art: 'pixel-art',
    fontDisplay: 'ui-monospace,"Courier New",monospace' },
  { id: 'mist', name: '雾蓝海盐', tagline: '海洋水彩 · 薄雾轻透',
    bg: '#e9f1f6', surface: '#fbfdfe', text: '#33506b', muted: '#4f6d87', accent: '#3f6d94', onAccent: '#ffffff',
    radius: 16, tile: '#eef5f9', tileBorder: 'rgba(80,120,155,.22)', iconInk: '#4a7396', heroInk: '#2c4a66',
    bubbleSelf: '#d6e6f2', bubbleOther: '#fbfdfe', headerBg: 'rgba(238,244,248,.92)', inputBg: '#eef5f9',
    dockBg: 'rgba(251,253,254,.75)', tileRadius: '18px', decor: 'mist', art: 'mist-art',
    fontDisplay: '"PingFang SC","Microsoft YaHei",system-ui,sans-serif' },
];
export const themeById = (id: string) => THEMES.find(t => t.id === id);
// 旧配方(阶段0)只有基础令牌:按 id 用完整主题打底,用户改过的颜色覆盖,
// 最后自动修正对比度,保证浅色按钮文字也看得清。
export function resolveTheme(t: ThemeTokens): ThemeTokens {
  const base = themeById(t?.id) || THEMES[0];
  const merged: ThemeTokens = { ...base, ...t };
  // 阶段0旧 id 兼容:moon -> moonlight
  if (t?.id === 'moon') Object.assign(merged, { ...themeById('moonlight'), ...t, id: 'moonlight', decor: 'moonlight' as const, art: 'moonlight-art' });
  return fixThemeContrast(merged);
}
