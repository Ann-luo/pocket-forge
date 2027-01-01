# Android 权限与能力边界（0.8.2 公测）

正式包名 `com.annluo.pocketforge`，versionCode 82 / versionName 0.8.2。构建使用正式渠道 `AndroidManifest.release.xml`，只声明下面两项权限；不授权可选权限不影响基本选功能/挑样子/预览/导出。测试渠道另有独立包名 `com.annluo.pentgenerator.test`，不会当作正式包发布。

| 权限 | 用途边界 | 不授权/未触发时 |
|---|---|---|
| `INTERNET` | 用户主动配置并启用 AI、语音等接口后的联网请求；手动检查更新或打开外部链接也可能需要 | 不配置/不启用时不主动调 AI；基本编辑和本地导出可用 |
| `RECORD_AUDIO` | 成品内用户主动点麦克风语音输入/API 录音时，系统会先询问授权；离开/释放时停止 | 不点语音不启动录音；不授予仍可打字输入 |

## 没有声明/使用的

- 没有声明 `POST_NOTIFICATIONS`、`REQUEST_INSTALL_PACKAGES`、相机 `CAMERA`、存储读写（`READ/WRITE_EXTERNAL_STORAGE`）、读取媒体、通讯录、定位、电话状态、短信、通话记录、日历、蓝牙等权限。
- 0.8.1 起可选择「相机」功能，但拍照走系统相机并依赖相册；清单只保留可选的 `android.hardware.camera` 特性声明（`required=false`），不申请 `CAMERA` 权限。相册选图/导入配方走系统选择器（SAF）；导出由系统 MediaStore/应用私有目录写入 `Download/PocketForge-掌间造物/`，不索要全盘存储权限。
- 0.8.1 起版本更新由用户手动检查，正式 APK 只提供下载链接，由用户自行下载并通过系统安装；不声明安装未知应用或系统通知权限，不静默安装。
- `android:allowBackup="false"`：不参与系统自动云备份；不要依赖系统整机自动备份，换机/卸载前请自行导出备份。
- `usesCleartextTraffic="true"`：允许用户填写 HTTP 接口，但明文网络不安全，请优先 HTTPS（详见 `SECURITY.md`）。

## 提醒

- 第三方 AI/语音服务的联网行为由你填写的服务商决定；Key 在本机本地存储，不是独立加密保险箱（见 `PRIVACY.md`、`SECURITY.md`）。
- 本文件描述当前 0.8.2 正式包清单，不构成未来版本承诺。
