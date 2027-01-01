import { WORLDBOOK_RUNTIME } from './builtin/worldbook';
import { modules as extramodules } from './extensions.generated';
import type { ModuleManifest } from './types';
import { CALC_RUNTIME, CHAT_RUNTIME, CLOCK_RUNTIME, CALENDAR_RUNTIME, MEMO_RUNTIME, MEMORY_RUNTIME, TODO_RUNTIME, LOCK_RUNTIME, MUSIC_RUNTIME, ALBUM_RUNTIME, CAMERA_RUNTIME, FORUM_RUNTIME, WORKSHOP_RUNTIME } from './runtime';
// 模块注册表:阶段1第一梯队+聊天核心已接入成熟运行时(见 runtime.ts);
// source 标注本体来源与接入状态,
// 未接入模块不得出现在可选清单里冒充已实现(available=false 的只登记不展示)。
export interface RegistryEntry extends ModuleManifest { available: boolean; }
const esc = (s: string) => s.replace(/&/g,'&amp;') .replace(/</g,'&lt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/>/g,'&gt;');
export const REGISTRY: RegistryEntry[] = [
 ...extramodules,
 { id:'core-platform', iconName:'shield', name:'系统底线(救急/备份/存储)', icon:'🛟', layer:'L0-platform', version:'0.2.0',
   requires:[], optional:[], dataKeys:['gen_backup_meta'], cost:'free', defaultOn:true, removable:false, available:true,
   source:'本体 assets/rescue.html 思想;救急页/备份导出已接入成品' },
 { id:'identity-engine', iconName:'heart', name:'角色与话题', icon:'👤', layer:'L1-engine', version:'0.2.0',
   requires:['core-platform'], optional:[], dataKeys:['gen_agents','gen_rooms'], cost:'free', defaultOn:true, removable:false, available:true,
   source:'阶段1:角色名/人设在聊天内设置;完整角色话题系统后续阶段' },
 { id:'ai-engine', iconName:'sparkle', name:'AI 接口(三格式)', icon:'🤖', layer:'L1-engine', version:'0.2.0',
   requires:['core-platform'], optional:[], dataKeys:['gen_ai_cfg'], cost:'api-optional', defaultOn:false, removable:true, available:true,
   source:'阶段4接入:OpenAI兼容/Claude/Gemini三格式+连接测试+错误处理(复用本体 provider.js 口径);Key只存成品本地' },
 { id:'chat-core', iconName:'chat', name:'聊天', icon:'💬', layer:'L2-experience', version:'0.2.0',
   requires:['identity-engine'], optional:['ai-engine','memory-engine'], dataKeys:['gen_chat'], cost:'api-optional',
   defaultOn:true, removable:true, available:true, source:'阶段4:气泡聊天+子功能装配(表情/引用/重生成/图片/语音/主动/心理/签名/世界书),三格式 AI 真调用',
   runtime:CHAT_RUNTIME },
 { id:'worldbook-app', iconName:'book', name:'世界书', icon:'📖', layer:'L2-experience', version:'0.7.4',
   requires:['chat-core'], optional:[], dataKeys:['gen_worldbook'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'话题独立世界设定，支持增删改查，复用聊天世界书条目及上下文', runtime:WORLDBOOK_RUNTIME },
 { id:'memory-engine', iconName:'book', name:'记忆宫殿', icon:'🧠', layer:'L1-engine', version:'0.3.0',
   requires:['identity-engine'], optional:[], dataKeys:['gen_memory'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'直接搬自家 p-ent-phone 完整记忆宫殿:分层类别/钉选/衰减强度/双链反链/矛盾/归档/星图日历时间线/做梦试召回巩固/Obsidian与pent-memory双向互通,完整常开不分档,本地不烧API',
   runtime:MEMORY_RUNTIME },
 { id:'todo', iconName:'check', name:'待办', icon:'✅', layer:'L3-tool', version:'0.3.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_todos'], cost:'free', defaultOn:false, removable:true, available:true, source:'阶段3接入成熟运行时(复用本体今日待办形态)',
   runtime:TODO_RUNTIME },
 { id:'clock', iconName:'clock', name:'时钟', icon:'🕐', layer:'L3-tool', version:'0.2.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_alarms'], cost:'free', defaultOn:true, removable:true, available:true, source:'阶段1接入成熟运行时(复用本体同名 App 形态与口径)',
   runtime:CLOCK_RUNTIME },
 { id:'calculator', iconName:'calc', name:'计算器', icon:'🧮', layer:'L3-tool', version:'0.2.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_calc_hist'], cost:'free', defaultOn:true, removable:true, available:true, source:'阶段1接入:键盘计算器+历史,安全求值复用本体 pcalcEval 口径',
   runtime:CALC_RUNTIME },
 { id:'memo', iconName:'note', name:'备忘录', icon:'📝', layer:'L3-tool', version:'0.2.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_memos','gen_memo'], cost:'free', defaultOn:true, removable:true, available:true, source:'阶段1接入成熟运行时(复用本体同名 App 形态与口径)',
   runtime:MEMO_RUNTIME },
 { id:'calendar', iconName:'calendar', name:'日历', icon:'📅', layer:'L3-tool', version:'0.2.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_calendar_notes'], cost:'free', defaultOn:false, removable:true, available:true, source:'阶段1接入成熟运行时(复用本体同名 App 形态与口径)',
   runtime:CALENDAR_RUNTIME },
 { id:'lockscreen-pin', iconName:'shield', name:'锁屏密码', icon:'🔐', layer:'L0-platform', version:'0.4.1',
   requires:['core-platform'], optional:[], dataKeys:['gen_lock_pin'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'可选安全模块:PIN 只存加盐迭代哈希,不进配方/备份;救急页可清除不锁死',
   runtime:LOCK_RUNTIME },
 { id:'music', iconName:'music', name:'音乐', icon:'🎵', layer:'L2-experience', version:'0.5.0', requires:['core-platform'], optional:['ai-engine'],
   dataKeys:['gen_music'], cost:'api-optional', defaultOn:false, removable:true, available:true,
   source:'阶段4接入:导入/直链播放+一起听子功能(本体 playlist 形态);平台链接跳转播放', runtime:MUSIC_RUNTIME },
 { id:'album', iconName:'image', name:'相册', icon:'🖼️', layer:'L2-experience', version:'0.5.0', requires:['core-platform'], optional:[],
   dataKeys:['gen_album'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'本地相册、相机联动、多选和独立备份恢复', runtime:ALBUM_RUNTIME },
 { id:'camera', iconName:'camera', name:'相机', icon:'📷', layer:'L2-experience', version:'0.8.1', requires:['album'], optional:[], dataKeys:[], cost:'free', defaultOn:false, removable:true, available:true, source:'设备相机拍摄并保存至生成版相册', runtime:CAMERA_RUNTIME },
 { id:'forum', iconName:'chat', name:'论坛', icon:'💬', layer:'L2-experience', version:'0.5.0', requires:['identity-engine'], optional:['ai-engine'],
   dataKeys:['gen_forum'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'阶段4接入:本地发帖回复(本体论坛轻量版);AI 帖子后续', runtime:FORUM_RUNTIME },
 { id:'workshop', iconName:'palette', name:'自定义工坊', icon:'🧩', layer:'L2-experience', version:'0.5.0', requires:['core-platform'], optional:['ai-engine'],
   dataKeys:['gen_workshop'], cost:'free', defaultOn:false, removable:true, available:true,
   source:'阶段4接入:模板造页四型不运行代码(本体工坊思想);9型/8型/17模板全量后续', runtime:WORKSHOP_RUNTIME },
 // 以下为登记待接入(available=false):只进依赖梳理,不进可选清单
 { id:'cottage', iconName:'home', name:'小屋', icon:'🏠', layer:'L2-experience', version:'0.0.0', requires:['identity-engine'], optional:['memory-engine'],
   dataKeys:['gen_cottage'], cost:'free', defaultOn:false, removable:true, available:false, source:'本体高耦合组合包,阶段5' },

];
export const byId = (id: string) => REGISTRY.find(m => m.id === id);
export { esc };
