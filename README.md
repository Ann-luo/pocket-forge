# 掌间造物 · PocketForge

> 将想象装进口袋。自由创造 · 无需编程 · 无限可能。

**阶段 0 · 概念机 / 原型机（初始版，2026-12-31）**

这是掌间造物 PocketForge 的第一版，保留它最初的样子当作纪念。它还很小：一个可视化编辑器，选功能、挑样子、预览，再把配方导出成一个能独立运行的小手机 HTML。后面的版本会重新做界面、自带封面；这一版**没有单独做 APK 封面/图标**，Android 壳沿用阶段0源包的占位图。

## 这是什么

免费、非商业的可视化创造工具：让没有编程基础的人，也能创造一个属于自己的小手机。

- 主要形态：Android APK（Web 编辑器 + Android WebView 壳，触屏优先）
- 也有生成器自身的单 HTML：`dist/generator.html`，可离线打开，导出一个独立小手机 HTML
- 阶段0只做了骨架与契约，不是完整玩法版；别拿它当已经能用 AI 生成一切的成品

## 阶段0已经有的东西

- 编辑器是 Vue 3 + TypeScript 写的，esbuild 打成单个 `dist/editor.js`，再内联成 `dist/generator.html`
- 选功能：从模块注册表勾选，自动补齐依赖，显式提示缺的模块；底线模块不可删
- 挑样子：五套基础配色（樱桃汽水、月夜星尘、抹茶奶盖、像素王宫、雾蓝海盐），可改背景、文字、强调色、圆角
- 预览：预览与导出调同一个打包函数 `packRecipe`，同配方同注册表版本得到逐字相同的成品
- 导出：独立的“小手机”单 HTML（成品带 `#rescue` 救急页与 CC BY-NC 4.0 署名）、可再编辑的配方 JSON；支持导入配方、撤销一步、高级模式看 JSON
- 配方校验：含 API Key 的选项直接拒绝、未接入模块不可选、注入 `<script>` 的自定义 App 被拒、低对比度给警告
- AI Diff 目前只是核心算法：白名单操作、底线模块不可删；**阶段0没有接在线模型，也没有实际的 AI 调用入口**

## 下载

- [GitHub Releases](https://github.com/Ann-luo/pocket-forge/releases)
- 第一版：[v0.1.0-stage0](https://github.com/Ann-luo/pocket-forge/releases/tag/v0.1.0-stage0)
  - APK：`pocket-forge-v0.1.0-stage0-release.apk`（`com.annluo.pocketforge`，versionCode 1，正式签名）
  - 单 HTML：`pocket-forge-v0.1.0-stage0.html`
  - 各附一份 `.sha256`

> 阶段0 APK 沿用原 `p-ent-phone` Android 壳（所以源码里保留了旧的原生桥名 `PentNative` 和壳自带权限）；这只是原型机的底，不是最终产品形态。APK 封面/图标按约定这版不单独做，后续版本自带。

## 构建与测试

需要 Node.js（本机用 v24.14.0 构建；CI 用 Node 24）和 npm：

```powershell
npm ci
npm run build      # src/editor/main.ts -> dist/editor.js -> dist/generator.html，并生成 dist/core
npm test           # 先 build，再跑阶段0核心契约测试（当前 10/10 PASS）
```

要打正式签名 APK，还需要 Windows + PowerShell、Android SDK（build-tools 35 / android-35 / JDK 21）：

```powershell
$env:POCKETFORGE_SIGN_CONFIG = '<含 plus.distribute.google 的 manifest.json 路径>'
pwsh tools/build-apk.ps1
```

脚本只从配置读 keystore/alias/密码，不打印不落盘；会重新执行 `tools/build.mjs`，编译资源/Java/dex，手工写正斜杠 `assets/www/index.html`，zipalign + apksigner 后校验证书指纹、包名、权限、APK 内文件 sha256 与 dex 类。产物在 `dist/release/`（已在 `.gitignore`，只放 Release 附件，不提交进源码）。没有签名配置无法出正式包。

## 目录

- `index.html` — 编辑器页面壳（构建时把 `dist/editor.js` 内联成 `dist/generator.html`）
- `src/` — 契约类型、模块注册表、校验、依赖解析、确定性打包器、AI Diff、Vue 编辑器
- `schema/` — 配方与模块清单 JSON Schema
- `tests/run.mjs` — 阶段0契约测试（当前 10 项）
- `tools/build.mjs` — 编辑器 + 核心库 + 单 HTML 构建
- `tools/build-apk.ps1` — 正式签名 APK 打包与自检
- `android-shell/` — 从 p-ent-phone 复制的 Android 壳（独立副本，已改包名/应用名/导出目录；原生桥名保留 `PentNative`）
- `dist/` — 构建产物；`dist/generator.html` 是提交的初始单 HTML 快照
- `.github/workflows/ci.yml` — Node 24 上 `npm ci` + `npm test`

## 来源与许可

本项目延续 [p-ent-phone](https://github.com/Ann-luo/p-ent-phone) 本体与原始阶段0源码，采用 **CC BY-NC 4.0**（见 [LICENSE](./LICENSE)）：个人使用、学习研究、修改、二次创作、非商业分享须保留署名与许可声明，不允许未经授权的商业使用。用户自创的独立内容归其本人；第三方代码与素材遵循各自许可证（Vue MIT、esbuild MIT 等）。

- 阶段0原型机留念：2026-12-31
