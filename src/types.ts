// 掌间造物 PocketForge · 阶段0 核心契约类型
// 配方(Recipe)是唯一真相:只含创作选择,不含 Key/聊天记录/私人数据。
export interface ThemeTokens {
  id: string; name: string;
  bg: string; surface: string; text: string; muted: string; accent: string; onAccent: string;
  radius: number; // px
  // 阶段1:五主题完整令牌(复用小手机 V4 css/03-style.css 主题变量)。
  // 全部可选,阶段0旧配方缺省时由 themes.ts 按 id 补齐,不破坏兼容。
  tile?: string;          // 桌面图标底座色
  tileBorder?: string;    // 图标底座描边
  iconInk?: string;       // 图标线条色
  heroInk?: string;       // 桌面大时钟色
  bubbleSelf?: string;    // 聊天自己气泡
  bubbleOther?: string;   // 聊天对方气泡
  headerBg?: string;      // App 顶栏底色
  inputBg?: string;       // 输入框底色
  dockBg?: string;        // Dock 底色
  tileRadius?: string;    // 图标底座圆角(如樱桃 50%、像素 8px)
  fontDisplay?: string;   // 展示字体栈(像素等宽/月夜衬线等)
  decor?: 'cherry'|'moonlight'|'matcha'|'pixel'|'mist'|'none'; // 主题装饰语言
  art?: string;           // 主题插画 key(assets/themes,打包时内嵌)
  tagline?: string;       // 主题一句话(编辑器展示)
}
export interface LayoutItem { moduleId: string; size: 'S'|'M'|'L'|'XL'; hidden?: boolean; }
// ---- 阶段2 元模板:独立设计维度(每项可单独配置/混搭) ----
export interface DesignRecipe {
  palette: Partial<Pick<ThemeTokens,'bg'|'surface'|'text'|'muted'|'accent'|'onAccent'|'tile'|'iconInk'|'heroInk'|'bubbleSelf'|'bubbleOther'>>;
  typography: { family: string; display: 'theme'|'system'|'serif'|'mono'|'rounded'|'custom'; scale: number; fontAssetId?: string };
  iconography: { shape: 'theme'|'circle'|'squircle'|'rounded'|'square'; style: 'line'|'filled'|'image'; size: number };
  wallpaper: { kind: 'theme'|'color'|'gradient'|'image'|'none'; value: string; assetId?: string };
  card: { radius: number; shadow: 'none'|'soft'|'hard'; border: 'none'|'hairline'|'bold' };
  bubble: { radius: number; tail: 'soft'|'sharp'|'none' };
  navigation: { style: 'dock'|'floating'|'bar'|'none'; labels: boolean };
  lockscreen: { enabled: boolean; style: 'minimal'|'art'|'clock' };
  decor: { kind: string; intensity: number };
  motion: { level: 'none'|'gentle'|'lively' };
  spacing: { density: 'compact'|'regular'|'roomy'; gap: number; padding: number };
  iconOverrides: Record<string,string>; // moduleId/customId -> assetId
}
export interface LayoutTemplate { id: string; name: string; desc: string; version: string;
  structure: 'blocks'|'grid'|'cards'|'minimal'|'list'; columns: number;
  hero: 'split'|'title'|'clock'|'none'; dock: boolean; }
export interface ComponentDef { id: string; name: string; kind: 'clock'|'art'|'text'|'note';
  version: string; desc: string; }
export interface ComponentInstance { id: string; componentId: string; size: 'S'|'M'|'L'|'XL';
  text?: string; assetId?: string; }
export interface AssetDef { id: string; name: string; kind: 'image'|'font'; dataUrl: string; }
export interface ThemeRecipe { kind: 'pocketforge-theme'; version: 1; name: string;
  theme: ThemeTokens; design: DesignRecipe; layoutId: string; license: string; }
export type CreationMode = 'quick'|'free'|'blank';
export interface Recipe {
  schemaVersion: 1;
  name: string;
  modules: string[];              // 已选模块 id(依赖由解析器补齐并报告)
  theme: ThemeTokens;
  layout: LayoutItem[];           // 桌面顺序与尺寸
  options: Record<string, boolean|string|number>; // 模块选项(费用类默认关)
  customApps: CustomApp[];        // 工坊式自定义 App(模板型,不运行用户代码)
  // 阶段2 元模板(全部可选,旧配方缺省 = 积木布局+跟随主题,不破坏兼容)
  /** 内页风格独立于桌面和配色。旧配方省略时使用插画。 */
  appStyle?: 'illustrated'|'paper'|'quiet';
  layoutTemplate?: string;
  design?: DesignRecipe;
  assets?: AssetDef[];            // 用户上传素材(图片/字体 data URL,有上限)
  components?: ComponentInstance[]; // 桌面组件实例
  creationMode?: CreationMode;
  // 阶段4 细粒度装配/统一设置/桌面分页密度(全部可选,旧配方兼容)
  features?: string[];            // 已选子功能 id(依赖由解析器补齐并解释)
  hiddenSettings?: string[];      // 用户选择隐藏的可选设置项(用默认值,必填项不可隐藏)
  desktop?: DesktopRecipe;
  iconStyles?: Record<string, IconStyle>; // 单个 App 图标:改名/形状/颜色(上传图走 design.iconOverrides)
}
export interface IconStyle { name?: string; shape?: 'circle'|'squircle'|'rounded'|'square';
  color?: string; ink?: string; }
// 桌面分页与密度:单页滚动/多页滑动/分类分页;紧凑标准宽松预设+高级精细
// 每页可覆盖默认网格；旧版只有 moduleIds 的配方仍可读。
export interface DesktopGrid { perPage: number; rows: number; cols: number; iconSize: number; gap: number; padding: number; }
export interface DesktopPage { id: string; name: string; moduleIds: string[]; componentIds?: string[]; grid?: Partial<DesktopGrid>; }
export interface DesktopRecipe extends DesktopGrid {
  mode: 'scroll' | 'swipe' | 'category';
  density: 'comfy' | 'compact' | 'standard' | 'roomy' | 'custom';
  internalDensity: 'compact' | 'standard' | 'roomy'; // App 内部页独立密度
  pages: DesktopPage[];
}
export interface CustomApp { id: string; name: string; icon: string; kind: 'note'|'list'|'counter'|'link'; body: string; }
export type Layer = 'L0-platform'|'L1-engine'|'L2-experience'|'L3-tool'|'L4-content';
export interface ModuleManifest {
  id: string; name: string; icon: string; iconName?: string; layer: Layer; version: string;
  requires: string[]; optional: string[];
  dataKeys: string[];             // 唯一 owner 声明,防串话
  cost: 'free'|'api-optional'|'api-required';
  defaultOn: boolean; removable: boolean; // L0 系统底线 removable=false
  source: string;                 // 本体来源路径/状态:已接入|待接入(计划)
  runtime?: string;               // 阶段0最小运行时片段(HTML+JS字符串)
}
export interface ValidationIssue { level: 'error'|'warn'; code: string; message: string; }
export type RecipeDiffOp =
  | { op: 'addModule'; moduleId: string }
  | { op: 'removeModule'; moduleId: string }
  | { op: 'setTheme'; patch: Partial<ThemeTokens> }
  | { op: 'setName'; name: string }
  | { op: 'setOption'; key: string; value: boolean|string|number }
  // 阶段2 AI 创造:只能改结构化设计配方,不能注入代码
  | { op: 'setLayoutTemplate'; layoutId: string }
  | { op: 'setDesign'; dimension: string; patch: Record<string, unknown> }
  | { op: 'addComponent'; componentId: string; text?: string }
  | { op: 'setCreationMode'; mode: CreationMode };
