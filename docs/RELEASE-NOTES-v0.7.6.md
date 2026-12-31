# 掌间造物 PocketForge 0.7.6 · 公开测试

**第二版公开包 · 2026-12-31**

从阶段0概念机（`v0.1.0-stage0`）走到现在的 `0.7.6`：阶段0只验证了“选功能/挑样子/预览/导出”的骨架；这一版已经变成能用的公开测试版编辑器。它仍然是免费、非商业的个人兴趣项目，按现状提供，不承诺回复每条反馈、修复所有问题或定期更新。

## 这一版能做什么

- **0.7.1–0.7.2 桌面分页与滑动手感**：单页上下滚动 / 多页左右滑 / 分类分页；密度可调；页可加、命名、删、调序、固定当时分页；共用桌面规划器，预览与导出同一套分页。桌面滑动改成单一合成层位移 + 每帧合并触摸输入，不再逐指针写横向滚动。
- **0.7.3 编辑器与成品 UI**：编辑器改成雾面紫色创作工作台（开头欢迎教程、预设回显、密度选项）；成品各 App 统一雾面骨架并保留五主题各自的质感。
- **0.7.4 三格式接口 / 语音 / 世界书**：可选 AI 模块默认不配置不发请求，支持 OpenAI 兼容、Claude Messages、Gemini 原生；聊天语音可选系统或 API，自动朗读默认关；世界书成为可选 App，可新增/编辑/搜索/删除条目。Key 和接口配置只在本机成品里，不进配方和备份。
- **0.7.5 成品桌面编辑与数据入口**：长按应用编辑名称、图标形状/颜色、选择目标页、拖动换位、拖到中心合并文件夹；文件夹可改名/移动/拆分。设置里直接导入导出整机私人备份、桌面布局；记忆宫殿提供当前/全部话题记忆包和 Obsidian 导出，聊天本地回忆用同一套试召回评分。世界里可独立导入导出 JSON；兼容读取部分 p-ent-phone 普通备份和记忆包，不是原版全部高级功能的完整移植，保留原备份。
- **0.7.6 名称与迁移说明**：只统一文案/标签——「小手机（p-ent-phone）」是独立项目，「掌间造物（PocketForge）」是生成器，「生成版」是导出的独立小手机；不改存档、功能或兼容协议。
- 本版 Android 壳自带的原创图标（`android-shell/res/mipmap-*` 与 `assets/icon-*`）已经在源包里；发布时直接使用，没有另画封面或修改图标。

## 安装与校验

| 项目 | 值 |
|---|---|
| APK | `pocket-forge-v0.7.6-release.apk` |
| 大小 | **550,168 字节** |
| SHA-256 | `646e066bb15904d7cc138e74834a75e9e1c000260b10d54806f9930a4149a5c0` |
| 包名 / 版本 | `com.annluo.pocketforge` / versionCode **21** / versionName **0.7.6** |
| SDK | minSdk 24 / targetSdk 34 |
| 签名 | 同一把正式自签名证书（SHA-256 `2F46BE86C7FC30EFAFD7F4ECAFF1F8DC2F0146BD0C1DABC8A608E0A3670BB25D`），apksigner v2+v3 通过，zipalign 通过，非 debuggable |
| 权限 | 沿用 Android 壳四项：INTERNET / RECORD_AUDIO / POST_NOTIFICATIONS / REQUEST_INSTALL_PACKAGES |
| 单 HTML | `pocket-forge-v0.7.6.html` · **958,417 字节** · SHA-256 `21f9b7b88ced37aa8def25458b1b3402598d88bbf2cf87dd94709b8c6bf55d68` |

- **APK 可直接覆盖安装 0.1.0-stage0**：包名和正式证书相同，versionCode 从 1 升到 21；模拟器 `adb install -r` 已实测成功。代码版升级不是卸载重装，原有应用数据按版本间兼容规则保留，重要数据仍建议先备份。
- APK 内网页资源仅一个 `assets/www/index.html`，与仓库 `dist/generator.html` 及用户给的 `掌间造物-0.7.6(1).html` **逐字节一致**（都是 958,417 字节、sha256 `21f9b7b8…55d68`），源包 `dist/generator.html` 与用户参考 HTML 也完全一致。
- dex 含 `com.annluo.pocketforge.MainActivity`、`CameraFileProvider`、`NativeBridge`；包内无 keystore / manifest.json。

## 验证

- `npm ci` 成功（65 包，本机 Node v24.14.0）；`npm run check`（扩展目录生成核对 + `tsc --noEmit`）通过。
- `npm test`（重新构建后跑回归）通过；12 组回归共 **255 项 PASS**（各组输出：9/9、16/16、5/5、21/21、25/25、21/21、29/29、12/12、31/31、27/27、30/30、29/29）。无 FAIL。
- **HTML 无头实测**（Chrome 159，390×844，`file://`）：`dist/generator.html` 标题 `掌间造物 PocketForge`、h1 `掌间造物`、品牌行 `POCKETFORGE / 0.7.6`、slogan「9 个模块 · 将想象装进口袋」；紫色雾面编辑器首屏渲染正常，**0 个 JS 错误、0 个外部请求**；本地截图 `dist/release/pocket-forge-v0.7.6-html-headless.png`。
- **Android 模拟器 Pixel_API_35（Android 15）**：从 v0.1.0-stage0 覆盖 `adb install -r` → `Success`；`am start -W` 冷启动 `com.annluo.pocketforge/.MainActivity`，TotalTime 2581ms；5s 还在启动过渡，15s 已显示 0.7.6 编辑器「欢迎来到掌间造物」教程与紫色 0.7.6 工作台，30s 一致稳定。`dumpsys package` 显示 versionCode=21 / versionName=0.7.6；logcat 0 `FATAL EXCEPTION`、0 `ERR_FILE_NOT_FOUND`。未在模拟器里逐项点选/导出/真实 API，也未真机实拍；截图本地保留在 `dist/release/pocket-forge-v0.7.6-android15.png`（不随 Release 上传）。

## 仓库改动说明

- 新基线：用户发来的 `PocketForge-0.7.6-source(1).zip`（sha256 `52a3fd7f…b577b`），保留 `给Kit的接手说明.md`、`NOTICE-Vue.txt`、`docs/`、`examples/` 及全部测试。
- 为让新包**能直接升级**上一版，保留我们上一版的正式包名 `com.annluo.pocketforge` 与签名；把上游源包里复用的 `com.annluo.pentphone` Java 包/权限 authority 改到 `com.annluo.pocketforge`，应用名「掌间造物」，versionCode 21 / versionName 0.7.6。原生桥名 `PentNative`、Widget/资源等保留。更新下载地址指向 `Ann-luo/pocket-forge`。
- 保留并适配 Windows 正式签名脚本 `tools/build-apk.ps1`（重新 build → 校验 HTML 哈希 → aapt2/javac/d8 → 手写正斜杠 entry → zipalign/apksigner）；保留 Node 24 CI（`npm ci` → `npm run check` → `npm test`）。上游调试脚本 `tools/build-test-apk.sh` 原样留着，不是发布流程。
- `dist/editor.js` 现在是构建中间产物，已从仓库跟踪中移除并交给 `.gitignore`；`dist/generator.html` 保留为直接可用的正式单文件。

## 许可与声明

延续 p-ent-phone 与阶段0源码的 **CC BY-NC 4.0**（详见仓库 `LICENSE`）：个人使用、学习研究、修改、二次创作、非商业分享须保留署名和许可声明，不允许未授权商业使用。用户自创内容归其本人；Vue、esbuild 等第三方依赖守各自许可，见 `NOTICE-Vue.txt`。这是公开测试版，可能有兼容性问题、缺失功能与 bug；请自行判断使用并备份重要数据。
