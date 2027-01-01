import { settings as extrasettings } from './extensions.generated';
import { features as extrafeatures } from './extensions.generated';
// 掌间造物 PocketForge · 阶段4 细粒度功能装配 + 统一设置注册 + 功能预设
// 每个 App 可拆子功能独立选择;每个模块/子功能声明自己的设置项,
// 设置页按所选功能动态组装。未选功能不出现对应设置;隐藏可选设置用默认值。
export interface FeatureDef {
  id: string; name: string; desc: string; moduleId: string;
  requiresModules?: string[]; requiresFeatures?: string[];
  cost: 'free' | 'api-optional'; defaultOn: boolean; available: boolean; source: string;
}
export interface SettingDef {
  id: string; label: string; group: string;
  type: 'toggle' | 'select' | 'number' | 'text';
  default: boolean | string | number;
  options?: { value: string; label: string }[];
  min?: number; max?: number; help?: string;
  moduleId?: string; featureId?: string; required?: boolean; // required=系统/安全设置不可隐藏
}
export const FEATURES: FeatureDef[] = [
 ...extrafeatures,
  { id:'chat-emoji', name:'聊天·表情面板', desc:'点表情只弹面板,不弹键盘', moduleId:'chat-core', cost:'free', defaultOn:true, available:true, source:'本体聊天表情区形态' },
  { id:'chat-quote', name:'聊天·引用回复', desc:'点气泡引用再回复', moduleId:'chat-core', cost:'free', defaultOn:true, available:true, source:'本体聊天引用形态' },
  { id:'chat-regen', name:'聊天·重新生成', desc:'对上一条 AI 回复重新生成', moduleId:'chat-core', requiresModules:['ai-engine'], cost:'api-optional', defaultOn:false, available:true, source:'本体聊天重生成;走 AI 时产生费用' },
  { id:'chat-image', name:'聊天·发图片', desc:'从相册选图发进聊天(本地保存)', moduleId:'chat-core', cost:'free', defaultOn:false, available:true, source:'本体聊天图片形态;图片只存成品本地' },
  { id:'chat-voice', name:'聊天·语音朗读/输入', desc:'系统/自填兼容 API 语音输入、朗读；默认不自动使用 API', moduleId:'chat-core', cost:'api-optional', defaultOn:false, available:true, source:'本体语音双层：系统语音、独立 TTS/STT 兼容 API' },
  { id:'chat-proactive', name:'聊天·主动消息', desc:'每天第一次打开主动打招呼(本地)', moduleId:'chat-core', cost:'free', defaultOn:false, available:true, source:'本体主动消息的本地版;API 主动后续' },
  { id:'chat-inner', name:'聊天·心理活动', desc:'AI 回复附一句内心独白(同一次调用)', moduleId:'chat-core', requiresModules:['ai-engine'], cost:'api-optional', defaultOn:false, available:true, source:'本体心理活动 [INNER] 标记协议' },
  { id:'chat-signature', name:'聊天·AI 签名', desc:'AI 按人设话题生成签名(同一次调用)', moduleId:'chat-core', requiresModules:['ai-engine'], cost:'api-optional', defaultOn:false, available:true, source:'本体 AI 自定义签名思想' },
  { id:'worldbook', name:'聊天·世界书入口', desc:'保留旧版聊天内世界书；也可选独立世界书 App', moduleId:'chat-core', cost:'free', defaultOn:false, available:true, source:'本体世界书轻量版:条目增删+注入' },
  { id:'music-listen', name:'音乐·一起听', desc:'本地陪听点评;开 API 点评才烧', moduleId:'music', cost:'api-optional', defaultOn:false, available:true, source:'本体一起听形态;API 点评默认关' },
  { id:'album-import', name:'相册·导入照片', desc:'导入照片本地保存查看', moduleId:'album', cost:'free', defaultOn:true, available:true, source:'本体相册轻量版' },
  { id:'forum-post', name:'论坛·发帖回复', desc:'本地帖子与回复', moduleId:'forum', cost:'free', defaultOn:true, available:true, source:'本体论坛轻量版(本地)' },
  { id:'workshop-templates', name:'工坊·模板造页', desc:'用模板造自己的小页/App', moduleId:'workshop', cost:'free', defaultOn:true, available:true, source:'本体自定义工坊模板思想(不运行代码)' },
  // 登记未接入:不可选,不冒充
  { id:'group-chat', name:'群聊', desc:'多角色群聊', moduleId:'chat-core', cost:'api-optional', defaultOn:false, available:false, source:'本体 paGroup 高耦合,后续阶段' },
  { id:'mcp-tools', name:'MCP 工具', desc:'逐台服务器绑角色/话题', moduleId:'chat-core', cost:'api-optional', defaultOn:false, available:false, source:'本体 paMcp,后续阶段' },
  { id:'cottage-life', name:'小屋生活', desc:'小屋/宠物/惊喜组合包', moduleId:'cottage', cost:'free', defaultOn:false, available:false, source:'本体高耦合组合包,后续阶段' },
];
export const featureById = (id: string) => FEATURES.find(f => f.id === id);

export const SETTINGS: SettingDef[] = [
 ...extrasettings,
  // 系统/安全(必填,不可隐藏)
  { id:'sys-backup', label:'数据备份与救急', group:'系统与安全', type:'toggle', default:true, required:true, moduleId:'core-platform', help:'救急页 #rescue 始终可用,备份不含 Key/PIN' },
  { id:'lock-auto', label:'切后台自动上锁', group:'系统与安全', type:'toggle', default:true, moduleId:'lockscreen-pin', help:'忘密码可在救急页清除,不锁死' },
  // 角色
  { id:'role-name', label:'角色名', group:'角色', type:'text', default:'伙伴', moduleId:'identity-engine' },
  { id:'role-persona', label:'人设', group:'角色', type:'text', default:'', moduleId:'identity-engine', help:'比如:温柔、话不多、记得我的喜好' },
  // AI 接口(三格式;Key 只存成品本地,不进配方)
  { id:'ai-format', label:'接口格式', group:'AI 接口', type:'select', default:'openai', moduleId:'ai-engine', required:true,
    options:[{value:'openai',label:'OpenAI 兼容'},{value:'claude',label:'Claude'},{value:'gemini',label:'Gemini'}] },
  { id:'ai-base', label:'接口地址', group:'AI 接口', type:'text', default:'', moduleId:'ai-engine', required:true,
    help:'OpenAI 如 https://api.deepseek.com/v1;Claude 如 https://api.anthropic.com/v1;Gemini 如 https://generativelanguage.googleapis.com/v1beta' },
  { id:'ai-model', label:'模型', group:'AI 接口', type:'text', default:'', moduleId:'ai-engine', required:true },
  { id:'ai-temperature', label:'温度(0-2)', group:'AI 接口', type:'number', default:0.9, min:0, max:2, moduleId:'ai-engine', help:'越高越发散,默认 0.9' },
  { id:'ai-max-tokens', label:'单次回复上限 token', group:'AI 接口', type:'number', default:800, min:64, max:8000, moduleId:'ai-engine' },
  // 聊天
  { id:'chat-history', label:'最近显示聊天条数', group:'聊天', type:'number', default:100, min:10, max:1000, moduleId:'chat-core' },
  { id:'chat-context', label:'带给 AI 的上下文条数', group:'聊天', type:'number', default:12, min:2, max:60, moduleId:'chat-core' },
  { id:'chat-enter-send', label:'回车发送', group:'聊天', type:'toggle', default:true, moduleId:'chat-core' },
  { id:'chat-proactive-hour', label:'主动消息时段(小时)', group:'聊天', type:'number', default:9, min:0, max:23, featureId:'chat-proactive' },
  { id:'voice-stt-mode', label:'语音输入（STT）', group:'语音', type:'select', default:'system', featureId:'chat-voice',required:true,
    options:[{value:'system',label:'系统语音识别'},{value:'api',label:'自填兼容 API'},{value:'off',label:'关闭'}] },
  { id:'voice-tts-mode', label:'朗读（TTS）', group:'语音', type:'select', default:'system', featureId:'chat-voice',required:true,
    options:[{value:'system',label:'系统朗读'},{value:'api',label:'自填兼容 API'},{value:'off',label:'关闭'}] },
  { id:'voice-auto', label:'自动朗读新回复', group:'语音',type:'toggle',default:false,featureId:'chat-voice',required:true,
    help:'默认关闭。开启后若选 API，可能按服务商用量计费。也可在聊天中手动朗读。' },
  { id:'voice-stt-lang',label:'系统识别语言',group:'语音',type:'text',default:'zh-CN',featureId:'chat-voice' },
  { id:'voice-tts-lang',label:'系统朗读语言',group:'语音',type:'text',default:'zh-CN',featureId:'chat-voice' },
  { id:'chat-voice-rate', label:'朗读语速', group:'语音', type:'number', default:1, min:0.5, max:2, featureId:'chat-voice' },
  // 记忆宫殿(完整常开,不分档;只留上限与给AI两个设置)
  { id:'memory-limit', label:'记忆宫殿上限(条)', group:'记忆宫殿', type:'number', default:8000, min:100, max:20000, moduleId:'memory-engine', help:'与本体软上限口径一致' },
  { id:'memory-to-ai', label:'记忆宫殿给 AI 模型', group:'记忆宫殿', type:'toggle', default:false, moduleId:'memory-engine', help:'默认关:记忆只存本地、本地可用不烧API;用户打开后相关与钉选记忆随聊天发给模型,按模型用量计费' },
  // 音乐/相册/论坛/工坊
  { id:'music-listen-api', label:'一起听 API 点评', group:'音乐', type:'toggle', default:false, featureId:'music-listen', help:'默认关=本地点评不烧;开=按人设调用模型,少量费用' },
  { id:'album-limit', label:'相册上限(张)', group:'相册', type:'number', default:200, min:10, max:2000, moduleId:'album',featureId:'album-import' },
  { id:'forum-anon', label:'论坛匿名发帖', group:'论坛', type:'toggle', default:false, moduleId:'forum',featureId:'forum-post' },
  // 工具
  { id:'calc-history', label:'计算历史条数', group:'工具', type:'number', default:30, min:0, max:200, moduleId:'calculator' },
  { id:'clock-24h', label:'24 小时制', group:'工具', type:'toggle', default:true, moduleId:'clock' },
  { id:'memo-sort', label:'备忘排序', group:'工具', type:'select', default:'pin', moduleId:'memo',
    options:[{value:'pin',label:'置顶优先'},{value:'new',label:'最新优先'}] },
];
export const settingById = (id: string) => SETTINGS.find(s => s.id === id);

export interface AssembledSetting extends SettingDef { visible: boolean; value: boolean | string | number; }
// 按所选模块/子功能动态组装设置:未选功能不出现;隐藏的可选设置仍带默认值。
export function assembleSettings(modules: string[], features: string[],
  hidden: string[] = [], values: Record<string, boolean|string|number> = {}): AssembledSetting[] {
  return SETTINGS
    .filter(s => (!s.moduleId || modules.includes(s.moduleId)) &&
                 (!s.featureId || features.includes(s.featureId)))
    .map(s => ({ ...s, visible: !!s.required || !hidden.includes(s.id),
      value: values[s.id] ?? s.default }));
}
export function settingDefaults(modules: string[], features: string[],
  values: Record<string, boolean|string|number> = {}): Record<string, boolean|string|number> {
  const out: Record<string, boolean|string|number> = {};
  for (const s of assembleSettings(modules, features, [], values)) out[s.id] = s.value;
  return out;
}

export interface FeatureResolved { features: string[]; modules: string[]; notes: string[]; }
// 子功能依赖解析:自动补齐模块/子功能并解释原因。
export const LEGACY_MEMORY_FEATURES = ['memory-pin', 'memory-auto'];
export function resolveFeatures(modules: string[], features: string[]): FeatureResolved {
  const mods = new Set(modules); const feats = new Set<string>(); const notes: string[] = [];
  // 旧配方兼容:记忆宫殿只有一个模块开关,旧子开关并入模块常开,不再单独选
  if (features.some(id => LEGACY_MEMORY_FEATURES.includes(id))) {
    if (!mods.has('memory-engine')) mods.add('memory-engine');
    notes.push('旧配方的记忆子开关已并入「记忆宫殿」一个开关,完整功能常开');
    features = features.filter(id => !LEGACY_MEMORY_FEATURES.includes(id));
  }
  const visit = (id: string) => {
    if (feats.has(id)) return;
    const f = featureById(id); if (!f || !f.available) return;
    feats.add(id);
    if (!mods.has(f.moduleId)) { mods.add(f.moduleId);
      notes.push(`「${f.name}」需要先有「${f.moduleId}」,已自动加入`); }
    for (const m of f.requiresModules || []) if (!mods.has(m)) { mods.add(m);
      notes.push(`「${f.name}」依赖「${m}」,已自动加入`); }
    for (const dep of f.requiresFeatures || []) if (!feats.has(dep)) {
      notes.push(`「${f.name}」依赖子功能「${featureById(dep)?.name || dep}」,已自动加入`); visit(dep); }
  };
  features.forEach(visit);
  return { features: [...feats], modules: [...mods], notes };
}
// 取消模块时同步移除其子功能(入口与设置随之消失)
export function featuresAfterModuleRemoval(features: string[], removedModule: string): string[] {
  let keep = features.filter(id=>{const f=featureById(id);return f&&f.moduleId!==removedModule&&!f.requiresModules?.includes(removedModule)});
  while(true){
    const next=keep.filter(id=>(featureById(id)?.requiresFeatures||[]).every(dep=>keep.includes(dep)));
    if(next.length===keep.length)return next;
    keep=next;
  }
}

export interface FeaturePreset { id: string; name: string; desc: string; modules: string[]; features: string[]; }
export const FEATURE_PRESETS: FeaturePreset[] = [
  { id:'minimal-chat', name:'极简聊天版', desc:'聊天、AI 接口和计算器；支持可选系统/API 语音',
    modules:['core-platform','identity-engine','ai-engine','chat-core','calculator'],
    features:['chat-emoji','chat-quote','chat-voice'] },
  { id:'daily-companion', name:'日常陪伴版', desc:'聊天+记忆宫殿+待办+备忘+日历,陪你过日子',
    modules:['core-platform','identity-engine','ai-engine','chat-core','worldbook-app','memory-engine','todo','memo','calendar','clock'],
    features:['chat-emoji','chat-quote','chat-regen','chat-proactive','chat-voice','worldbook'] },
  { id:'full-fun', name:'完整娱乐版', desc:'音乐相册论坛工坊全开,热热闹闹',
    modules:['core-platform','identity-engine','ai-engine','chat-core','worldbook-app','memory-engine','todo','memo','calendar','clock','calculator','music','album','camera','forum','workshop'],
    features:['chat-emoji','chat-quote','chat-regen','chat-image','chat-voice','chat-inner','chat-signature','worldbook','music-listen','album-import','forum-post','workshop-templates'] },
];
