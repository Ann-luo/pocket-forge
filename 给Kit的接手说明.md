# Dot 与 Kit 接手说明 · 0.8.2

先看 [0.8.2 救急与锁屏接手](docs/0.8.2-接手与验收.md)，以及 [0.8.1 结构、完成情况与复测方法](docs/0.8.1-接手与验收.md)，以及 [0.8.0 架构交接](docs/0.8.0-接手.md)。下方为 0.7.6 及之前的开发记录，涉及构建、版本和权限的部分以新文档为准。

# Kit 接手说明 · 从 0.7.6 继续

以本包为新基线，原 p-ent-phone 源码只用来对照。保留现有授权。优先按 App 逐个完成，避免重写生成器。每轮报告已完成、未完成和验证结果。

## 跑起来

在包根目录执行，已用 Node 24 验证。首次 npm ci 需要获取依赖。

    npm ci
    npm run check
    npm test

npm test 先构建再运行回归。日常构建执行 npm run build，成果为 dist/generator.html。不要直接编辑 dist、src/art.ts 和 src/extensions.generated.ts。手机使用者只要单 HTML。

## 新建 App

    npm run new:app -- wishes 愿望清单 topic
    npm run check
    npm test

这条命令已在临时副本跑通。示范应用在 src/apps/mood。每个新应用只需维护自己的三个文件。

- manifest.json 声明名称、图标、说明、帮助、依赖、作用域和版本。功能及设置 ID 用应用 ID 加短横线开头。requires 自动补齐，optional 缺席时要提供降级显示。需要跟随子功能隐藏的设置写 featureId。
- main.ts 默认导出 App<T>。mount(ctx) 只操作 ctx.root，离开时自动取消 ctx.signal，定时器等在返回的清理函数里释放。ctx.enabled、ctx.installed、ctx.setting 提供当前选项。ctx.open 跳转，ctx.toast 提示。ctx.on/emit 是当前页面的临时事件，跨页面状态请持久化。
- style.css 构建时限制在应用容器内。优先使用 --surface、--text、--accent、--on-accent、--radius、--muted 和 src/framework/ui.ts 的通用组件。用户文字用 textContent。

ctx.read()/write() 读写当前应用。topic 按房间和话题隔离，device 由当前成品共享。格式变化时增加 dataVersion，实现纯函数 migrate 和 validate，保留旧样本测试。不要保存密钥。只打包可信本地源码，不能执行用户配方中的脚本。ctx.ai.ready()/ask() 复用成品接口，新应用调用前会确认，测试用模拟响应。

## 维护位置

- tools/extensions.mjs 扫描目录，tools/verify.mjs 检查冲突与依赖。src/framework/sdk.ts 定义协议，host.ts 负责挂载、卸载、存档及事件。
- src/editor/main.ts 管理编辑器。src/features.ts、registry.ts、resolve.ts 管理配置与依赖。src/pack.ts 负责生成单文件，src/skin.ts 管公共手机样式，src/meta.ts 和 themes.ts 管外观。
- 原有应用已按文件分拆到 src/builtin，仍走旧运行方式。逐项迁移时保留原 ID 和存档迁移路径，移除旧注册后再启用同名新模块。先迁一个简单应用验证，再碰聊天与记忆。群聊、小屋等尚未接入的模块继续隐藏。

## 数据与验收

src/transfer.ts 管理存储、导入预检、写入回滚、备份及回传。分享配方和私人备份分开。原机普通备份可读取匹配话题的记忆、文字消息、待办，以及部分备忘、论坛文字和工坊内容。另支持单话题和多话题记忆包。回传要选原机最新的普通备份作为底稿，只追加匹配话题的新记忆、文字消息、待办和全局备忘，输出变化分区。同 ID 的修改、删除、附件、加密备份和原机全部个性化数据未做双向同步。请保留原文件。

本轮通过类型检查、旧回归及 tests/framework.mjs。可设置 PENT_SRC 为可信原机源码根目录，再执行 node tests/framework.mjs，额外运行原机备份预检与记忆校验。模拟数据已通过。安装 Python Playwright 和 Chromium 后可运行 python tools/smoke.py，可选 CHROMIUM_PATH。已测撤销、刷新草稿、反复预览、两次独立导出、8 个页面在 320/390/430 宽度的横向溢出、双话题记忆导入和切换。

待做 Android 真机、实际大备份、真实 API、更多应用逐项适配。Android 调试壳保留，npm run apk:test 需 JDK、Android SDK 34、build-tools 34.0.0、ANDROID_SDK_ROOT 和本地调试签名 DEBUG_KEYSTORE。仅做过脚本语法检查，未构建 APK。不要上传签名或私人存档。


## 0.7.1 分页专项交付（接手要点）

- 不重构框架，新增 `src/desktop.ts` 纯数据分页规划器，`desktopConfig`、`desktopItems`、`planDesktop`、`pinDesktopPages` 为编辑器和打包器共用。不要在预览或导出另写一套分页算法。
- Recipe schemaVersion 仍为 1。DesktopPage 保留原 `moduleIds`，新增可选 `componentIds`、`grid`；内置 App ID 仍按原 registry，自定义页仍用 `custom-<id>`，组件按实例 ID。旧配方的无归属组件走自动分页，不迁移私人存储键。
- 每页容量由项目数量上限与大小占列、行列数共同决定；组件在同页 App 之前，S 组件半宽，其它组件满宽，原 M/L/XL 应用仍占多列。一页溢出自动续页，空白手动页保留。未分配项目根据模式自动分页或分类。固定当前分页可生成可编辑页。
- 预览 iframe 与成品共用 packRecipe。触屏拖动需要正确处理子元素隐式 pointer capture 转移，子元素的 lostpointercapture 冒泡不能提前结束容器拖动；这是实际触屏回归发现并修复的关键问题。不要回退为仅改 CSS 或只靠点击箭头。
- 本轮保留现有功能、模块注册、主题、存档、导入导出/回传、Android 壳与签名路径。后续按 App 逐个完善，别顺手大范围重写。
- 测试步骤与手机尺寸证据见 `docs/分页验收记录.md`。验证不使用真实模型，不声称 Android 物理真机/APK 已验收。


## 0.7.2 滑动流畅度修复

只调整 pack.ts 桌面共用手势层（以及版本、测试和文档）。运行时将 swipe 页放在单一 .desk-track 下，用 transform/translate3d + requestAnimationFrame 合并输入，结束时一次 210ms 归位动画；不再在指针事件内修改横向 scrollLeft 或在每次 scroll 事件中重算所有按钮。主动页与页码/无障碍状态一次同步，分类模式仍按 hidden 切换。不要恢复旧版 scroll-snap 和主动滚动的组合。移动浏览器测试已新增实际画面与页码对齐断言。可复现性能比较见 tools/desktop-motion.py。用户真机仍需试手感。


## 0.7.3 两端 UI 与预设状态

- 生成器在 editor/main.ts 用 canonical featureSignature 对模块与子功能做依赖解析后排序比较，基于配方真实内容推导选中状态；不要另引入易失的 UI 标志。默认密度实际参数与预设匹配时高亮对应选项，独立修改显示自定义。
- 成品 UI 独立于功能模块：src/app-polish.ts 提供每个 App 特有的表现层 CSS 和标题说明，pack.ts 在现有 skin、分页 CSS 之后注入；主题颜色和用户设计令牌仍为唯一来源。不要把 CSS 复制到各 App 或重新实现运行逻辑。
- src/pack.ts 仅调整各 App 标题区包装以及样式注入。未启用模块不会产生页面或运行时。App SDK、原模块源码、资源、Android 壳、许可均保持原样。
- 验证新增 tools/ui-browser.py：真实旧/新选中状态、切页、刷新、重导入、5 主题 × 3 手机尺寸、全部注册 App、主要本地操作。Python 需 Playwright 和 Pillow；不调用真实模型。

## 0.7.4 公测迭代

- AI 三格式仍使用 ai-engine 模块和原 provider 路径；成品设置 AI、语音置顶。旧配方不强制加模块。新默认配方及预设允许用户主动关闭。
- src/builtin/voice.ts 为语音状态机，系统识别只在按钮点击时启动，API 录音停录后发兼容端点，离开聊天释放资源；语音 Key 和地址放 gen_ai_cfg，原有备份过滤保持排除，语音设置在 features.ts 注册。
- worldbook-app 独立可选，复用 topicDB 的 gen_worldbook 字符串数组，聊天注入保持兼容。
- 公开测试不承诺反馈答复、全部修复或定期维护。README 和关于页同口径。不要替作者变更许可证、签名、发布仓库，也不要调用真实 API 测试。

## 0.7.5

- src/desktop-edit.ts 是成品运行态编辑，复用现有 DOM 和横向翻页控制器。gen_desktop_edit 用原始布局签名校验、独立备份，整机备份自然收集，不改生成器配方。
- 设置直接导入导出，记忆宫殿单/全话题导出，世界书单独导入导出。聊天使用记忆宫殿的本地评分；未完整移植向量模型与自动摘要。

## 0.7.6：帮助文案

固定称呼「小手机（p-ent-phone）」=独立项目；「掌间造物（PocketForge）」=生成器；「掌间造物生成的小手机（生成版）」=独立运行的成品。只改文案和版本，不改迁移机制。
