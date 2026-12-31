# 掌间造物 PocketForge · v0.1.0-stage0

**阶段 0 概念机 / 原型机 · 初始版留念 · 2026-12-31**

> 将想象装进口袋。自由创造 · 无需编程 · 无限可能。

这是掌间造物 PocketForge 的第一版。它还是一个很小的概念机：没有接入在线 AI，没有做完整功能，界面也是最朴素的原型。这一版保留初始阶段的样子当纪念。

## 这一版有什么

- Vue 3 + TypeScript 可视化编辑器（esbuild 打包成单个 `editor.js`，内联为单文件 `generator.html`）
- 选功能：从模块清单勾选，自动补依赖、显式提示降级/未接入模块，底线模块不可删
- 挑样子：樱桃汽水 / 月夜星尘 / 抹茶奶盖 / 像素王宫 / 雾蓝海盐五套基础配色，可改背景、文字、强调色、圆角
- 预览与导出共用同一个确定性打包函数：同样的配方和注册表版本得到逐字相同的成品
- 导出一个可独立运行的小手机 HTML（内含 `#rescue` 救急页和 CC BY-NC 4.0 署名），以及可再编辑的配方 JSON；支持导入配方、撤销一步、高级模式看 JSON
- 配方校验：拒绝含 Key 的选项、拒绝未接入模块、拒绝自定义 App 里的脚本注入、低对比度给警告
- AI Diff 核心算法：白名单操作、底线模块不可删；阶段0**没有接在线模型**

## 关于名字和封面

- 产品名、生成器标题、页面抬头、导出标签统一为 **掌间造物 PocketForge**；仓库名 `pocket-forge`
- **这一版没有新做 APK 封面/图标**：按约定后面的新版本会自带封面，到时候再做；当前 Android 壳的启动图标沿用阶段0源包的占位图
- 与参考单 HTML 的区别：最终交付的 HTML 由仓库最终源码重新构建，除了相同的品牌抬头，还把原生保存成功提示里的旧目录名改成了 `Download/PocketForge/`（其余内容与参考件一致）。参考 HTML 是 211,905 字节，最终重建也是 211,905 字节，仅该提示文本不同

## 安装与校验

| 项目 | 值 |
|---|---|
| APK | `pocket-forge-v0.1.0-stage0-release.apk` |
| 大小 | **173,336 字节** |
| SHA-256 | `429f9a86c00af77762af75ee4b20f61458becc9801a7717741654e627990af0f` |
| 包名 / 版本 | `com.annluo.pocketforge` / versionCode **1** / versionName **0.1.0-stage0** |
| SDK | minSdk 24 / targetSdk 34 |
| 签名 | 正式自签名证书（SHA-256 `2F46BE86C7FC30EFAFD7F4ECAFF1F8DC2F0146BD0C1DABC8A608E0A3670BB25D`），apksigner v2+v3 通过，zipalign 通过，非 debuggable |
| 权限 | 沿用阶段0 Android 壳的四项：INTERNET / RECORD_AUDIO / POST_NOTIFICATIONS / REQUEST_INSTALL_PACKAGES（原型机壳的旧能力，后续正式版会按新架构收紧） |
| 单 HTML | `pocket-forge-v0.1.0-stage0.html` · **211,905 字节** · SHA-256 `173a88b587bfe6865ce1c9cf33e4f214ecd599d4ad8ddefc7d8258195e594a4b` |

APK 内 `assets/www/index.html` 与仓库 `dist/generator.html` 逐字节一致；包内仅一个网页文件和 `classes.dex`，无签名/配置文件；dex 含 `com.annluo.pocketforge.MainActivity`、`CameraFileProvider`、`NativeBridge`。

## 验证

- `npm ci` 可独立安装（不再借用 p-ent-phone 的 `node_modules`）
- `npm run build`：`dist/generator.html` 211,891 字符 / 211,905 字节（UTF-8）；`dist/editor.js` 重新生成
- `npm test`：**10/10 PASS**（确定性打包、救急页/授权声明、所选模块及依赖、校验拒绝、AI Diff 白名单）
- 无头 Chrome（Chrome 159，390×844，`file://`）：标题「掌间造物 PocketForge(测试版)」、页头「掌间造物 PocketForge · 测试版」、8 张功能卡、4 个底部 Tab；**0 个外部请求、0 个 JS 错误**；截图 `pocket-forge-v0.1.0-stage0-android15.png` 是下面模拟器真实截图
- Android 模拟器 Pixel_API_35（Android 15）：`adb install -r` Success，`am start -W` 冷启动 `com.annluo.pocketforge/.MainActivity`，TotalTime 4099ms；5s 已显示掌间造物编辑器界面，15/30s 稳定；`topResumedActivity` 是本 App；logcat 0 FATAL、0 `ERR_FILE_NOT_FOUND`
- 只验了安装、冷启动和编辑器首屏；没有在模拟器里逐个点选功能/导出，也没有真机实测

## 许可

延续 p-ent-phone 本体与阶段0源码的 **CC BY-NC 4.0**：个人使用、学习研究、修改、二次创作、非商业分享须保留署名与许可声明，不允许未经授权的商业使用；用户自创独立内容归其本人；三方组件守各自许可（Vue MIT、esbuild MIT 等）。详见仓库 `LICENSE` 与 `README.md`。
