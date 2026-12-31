// 小手机生成器 · 阶段0 核心契约类型
// 配方(Recipe)是唯一真相:只含创作选择,不含 Key/聊天记录/私人数据。
export interface ThemeTokens {
  id: string; name: string;
  bg: string; surface: string; text: string; muted: string; accent: string; onAccent: string;
  radius: number; // px
}
export interface LayoutItem { moduleId: string; size: 'S'|'M'|'L'|'XL'; }
export interface Recipe {
  schemaVersion: 1;
  name: string;
  modules: string[];              // 已选模块 id(依赖由解析器补齐并报告)
  theme: ThemeTokens;
  layout: LayoutItem[];           // 桌面顺序与尺寸
  options: Record<string, boolean|string|number>; // 模块选项(费用类默认关)
  customApps: CustomApp[];        // 工坊式自定义 App(模板型,不运行用户代码)
}
export interface CustomApp { id: string; name: string; icon: string; kind: 'note'|'list'|'counter'|'link'; body: string; }
export type Layer = 'L0-platform'|'L1-engine'|'L2-experience'|'L3-tool'|'L4-content';
export interface ModuleManifest {
  id: string; name: string; icon: string; layer: Layer; version: string;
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
  | { op: 'setOption'; key: string; value: boolean|string|number };
