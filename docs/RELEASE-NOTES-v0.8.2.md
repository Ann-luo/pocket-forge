# 掌间造物 PocketForge 0.8.2 · 公开测试

**2027-01-01 发布 · 正式签名 Android APK + 单文件 HTML**

从公开测试版 0.7.6 更新到 0.8.2：新增作品库与成品内页、相册/相机与完整记忆编辑、公开 Release 手动检查更新，以及独立的备份救急中心和五主题锁屏。仍是个人兴趣驱动的免费、非商业公开测试项目，按现状提供，不承诺逐条回复、修复全部问题或定期更新。更新或重新导出前请先备份重要数据。

## 这一版能做什么

- **0.8.0 作品库与内页**：编辑器首页可另存多份设计、切回旧稿；「挑样子」可选主题插画、纸感手帐、留白极简；「预览 → 直达应用」可检查实际内页后再导出。随包带新版可运行示例「星夜来信」。
- **0.8.1 相册与相机**：生成手机可选「相机」（依赖相册）；拍照确认后进入同一台手机的相册。支持多选、批量删除/下载、单张前后切换、JSON 相册包合并恢复、独立离线相册网页；可在相册入口读取小手机（p-ent-phone）普通备份里的 `pent_photos` 照片分区（只兼容该分区，不是全量媒体兼容）。旧 `gen_album` 格式保留，空间不足或到上限不覆盖旧图。
- **0.8.1 记忆宫殿**：完整字段编辑、原文修订与证据、手动关联、复习计数、从当前话题聊天选择收藏；保留既有记忆包格式、话题隔离、星图、日历、召回和本地免费模式。未引入额外模型调用、向量库或自动提炼。
- **0.8.1 版本与更新**：生成器导出页可手动检查公开 GitHub Release，默认每日首次启动查询、可关闭。HTML 只下载新的单文件，需先另存并备份；生成手机不会自行升级。测试渠道只显示检测结果，不提供正式 APK 下载/安装；正式 APK 只提供官方下载链接，由用户决定是否安装，不静默安装。测试包 `com.annluo.pentgenerator.test` 与正式包 `com.annluo.pocketforge` 独立。
- **0.8.2 备份救急中心**：设置顶部大横幅、桌面页脚、锁屏都可进入。单文件 HTML 在原地址后加 `#rescue` 直达；救急中心在主应用前初始化，主界面无法启动时仍可读取本地数据并导出备份。提供一键备份（排除密钥/PIN）、预览确认恢复、普通重启、安全模式重启/退出、仅清除 PIN、复制非敏感诊断。安全模式禁用动画、过渡和无密码开场，但不绕过 PIN；不会删除数据或回滚版本，退出救急后原有 PIN 仍生效。
- **0.8.2 主题锁屏**：主题插画、极简、大字时钟三种锁屏外观；樱桃漂浮、星尘闪烁、抹茶叶片、像素阶跃、雾蓝漂浮跟随五主题配色/插画/自定义壁纸，动画尊重低动态偏好、关闭动效和安全模式；无 PIN 装饰屏与已设 PIN 密码锁互斥。
- **权限收紧**：0.8.2 正式 APK 只声明 `INTERNET` 和 `RECORD_AUDIO`；不再声明 `POST_NOTIFICATIONS`、`REQUEST_INSTALL_PACKAGES`，相机走系统相机且不声明 `CAMERA`。仍不声明通讯录、定位、短信、存储读写等权限。

## 安装与校验

| 项目 | 值 |
|---|---|
| APK | `pocket-forge-v0.8.2-release.apk` · **562,456 字节** |
| APK SHA-256 | `a77a73676596cb6ba726beadb8c9fe0839cf877c7018aeaeb6dedda25ec2e90c` |
| 包名 / 版本 | `com.annluo.pocketforge` / versionCode **82** / versionName **0.8.2** |
| SDK | minSdk 24 / targetSdk 34（本机用 android-35 资源编译，清单 SDK 级别与上游一致） |
| 签名 | 原正式证书 SHA-256 `2F46BE86C7FC30EFAFD7F4ECAFF1F8DC2F0146BD0C1DABC8A608E0A3670BB25D`；`apksigner verify` v2+v3 通过、`zipalign -c -p 4` 通过、非 debuggable；可直接覆盖 0.7.6 正式包 |
| 权限 | 仅 `INTERNET` / `RECORD_AUDIO`；`uses-feature android.hardware.camera required=false` |
| APK 包内 | `assets/www/index.html` 与 `dist/generator.html` 逐字节一致（SHA-256 `0dea0649…af0b541`）；不含签名、密码或测试资源 |
| 单 HTML | `pocket-forge-v0.8.2.html` · **1,035,616 字节** · SHA-256 `0dea064970a84ffaba62a74c664c35efcd0eb0772c8c61660d2c507feaf0b541` |

**HTML 三种来源一致**：从合入源码 `npm test` 重建的 `dist/generator.html`、源码包自带 `dist/generator.html`、另外发来的参考 HTML 逐字节一致。正式 APK 构建时再次重建后仍为该哈希，并从 APK 包内直接读出 `assets/www/index.html` 重算核对。

## 验证结果

- **依赖与检查**：`npm ci` 安装锁定依赖 65 包；`npm run check`（扩展注册表生成/核对 + TypeScript `tsc --noEmit`）通过。
- **Node 回归**：`npm test` 重新构建并运行全部 `tests/*.mjs`，**261 条 PASS、0 FAIL**。覆盖旧功能、桌面分页/滑动、打包确定性、旧配方兼容、长按编辑、成品脚本语法、备份/迁移、语音与世界书密钥隔离、成品设置等。
- **Chromium 真浏览器**（本机 Playwright Chromium 148、`file://`、无真实收费模型；相册脚本用本地假图片，Pillow 装在 workspace 临时依赖目录）：
  - `tools/studio-browser.py` 退出 0：作品库另存/刷新/恢复/撤销/删除、目录定位、预览直达返回；预览存档隔离、草稿恢复、失败重试、重答保留、停止后迟到、10 次连点、清空后迟到、存储写满；名片安全回显、备份、待办统计自动更新（3 条 PASS）。
  - `tools/album-memory-update-browser.py` 退出 0：HTML 更新/当前版本/测试渠道仅检测/正式 APK 资产/失败降级；相册导入、拍照联动、下载、备份恢复去重、多选删除、重启、存储失败不丢旧照片；记忆完整编辑/手动关联/历史/复习/全部导出/重启（3 条 PASS）。
  - `tools/rescue-lock-browser.py` 退出 0：五主题 320/390/430 锁屏、时间、设置大横幅、救急返回；直达 `#rescue`、锁屏返回仍需 PIN、备份排除 Key/PIN、普通/安全重启与退出、清 PIN、真实恢复；去掉主界面全部脚本和 DOM 后仍可独立读取/导出备份（7 条 PASS）。
- **Android 模拟器实测正式 APK**（Pixel_API_35 / Android 15，只读启动、软件 GPU）：
  - AVD 原有同包名正式旧版 `com.annluo.pocketforge versionCode 21 / 0.7.6`；`adb install -r` 直接覆盖成功（`Success`），装后 `versionCode=82 / versionName=0.8.2`，无需卸载。
  - 首次升级启动 `am start -W`：`COLD / Status ok / TotalTime 7359ms`，5 秒截图仍为黑屏过渡（软件渲染的 WebView 尚未完成首绘）；稍后完整显示紫色工作台、`POCKETFORGE · 0.8.2` 标识、欢迎教程。WebView 标题「掌间造物 PocketForge」、地址 `file:///android_asset/www/index.html`、视口 412×842。
  - ADB 点「跳过教程」后欢迎层消失、工作台可操作；点底部「挑样子」后显示「灵感画室」、主题插画/纸感手帐/留白极简内页选项与主题库。`adb force-stop` 再启动 `COLD / Status ok / TotalTime 2831ms`；软件渲染下 9 秒仍黑、17 秒显示工作台且已记住跳过教程。黑屏阶段 Activity 已顶层 resumed，WebView 进程正常创建，无 FATAL/ERR_FILE/JS 异常；属于该无窗口软件渲染模拟器的绘制延迟，非真机性能结论。
  - 日志：`FATAL EXCEPTION` 0、`ERR_FILE_NOT_FOUND` 0、Chromium `Uncaught` 0；截图在 `dist/release/pocket-forge-v0.8.2-android15-*.png`，原始状态/日志在 `_work\pocketforge-emulator-0.8.2\`。
  - 范围：模拟器实际验证了从 0.7.6 正式包升级、冷启动、欢迎教程、工作台、跳过教程、「挑样子」入口；没有在 APK 里逐项点导出/拍照/更新下载/真实 API，也没有实体机。导出、相册、记忆、更新与救急锁屏的浏览器场景由上面的 Chromium 本地用例覆盖。

## 仓库侧构建与兼容说明

- 上游 0.8.2 用独立 `AndroidManifest.release.xml` 声明正式包名，Activity/Provider 类名仍为 `com.annluo.pentgenerator.test.*`，普通 `AndroidManifest.xml` 仅供测试渠道。仓库移除旧 `com.annluo.pocketforge.*` Java 目录，避免两套原生类混入；正式 APK 由 `AndroidManifest.release.xml` 打包，独立验证了包名、证书、两项权限与包内类。
- `tools/build-apk.ps1` 已更新为 Windows 正式渠道打包：重建 HTML、使用正式 Manifest、编译新 Java 目录、签名并核对原证书/包名/版本/两项权限/无反斜杠包内 HTML 哈希。没有修改上游 App 功能或降低证书校验。
- 保留本仓库的 `DISCLAIMER.md` / `PRIVACY.md` / `SECURITY.md` / `PERMISSIONS.md`（版本、权限描述更新到 0.8.2）、下载与搜索关键词、`.gitignore` 扩展和 Node 24 CI。旧版本发布说明/截图/示例仅作历史留档。

本项目按现状提供；详见仓库内免责声明与边界文件。知识来源、授权与第三方许可见 `LICENSE`、`NOTICE-Vue.txt` 与 `package-lock.json`。本次未写博客。
