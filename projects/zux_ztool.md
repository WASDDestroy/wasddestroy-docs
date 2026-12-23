# ZTool (ZUX-ZTool)

![ZTool Logo](../media/projects/zux_ztool_logo.webp)

一款专为联想 ZUXOS 打造的 LSPosed 系统增强与自定义模块——“Make ZUXOS Great, Not 'Again'.”

> [!note] 适用环境
> 已适配 Android 16（ZUXOS 1.5–2.0）与 Android 17（ZUXOS 2.5），运行需具备 Root 与官方 LSPosed 框架环境。

## 项目地址

- GitHub：[ZTool-Project/ZUX-ZTool](https://github.com/ZTool-Project/ZUX-ZTool)

## Highlights

### 覆盖全系统的作用域模块化设计

将增强能力按系统进程作用域清晰拆分，涵盖 `system`、`com.android.systemui`、`com.zui.launcher`、`com.android.settings`、`com.lenovo.ota`、`com.lenovo.tbengine`、`com.zui.game.service` 等十余个目标。模块内支持动态探测缺失作用域并一键跳转 LSPosed 管理器勾选，且随系统版本迭代维护明确的弃用状态与迁移路径。

### 系统框架解锁与核心破解

在 `system` 作用域提供强制允许截屏（移除 `FLAG_SECURE`）、解除受限设置与非可信触摸拦截、跳过弱生物识别超时、禁用高温降亮度、150 阶精细音量调节、工作模式竖屏旋转及全局沉浸模式等功能；同时内置适配 Android 16–17 的核心破解，支持允许降级安装、绕过签名校验、`sharedUserId` 与 `resources.arsc` 限制。

### 状态栏、控制中心与锁屏深度定制

- 状态栏支持时钟显秒与“红 1”样式、双排实时网速、外部电量百分比及实况/灵动胶囊过滤；
- 控制中心支持磁贴无字模式、自定义背景色/圆角/模糊强度、亮度与音量滑动条样式调整，以及长按音量条呼出分应用音量详情面板；
- 锁屏支持一言 API 与本地文件随机签名、实时充电瓦数/电压/电流/温度拼接展示、AOD 开启以及自定义横竖屏视频充电动画。

### 桌面、自由小窗与一视界增强

解除 ZUI 桌面 Dock 固定数量上限，支持自定义网格宽度、去除图标蒙版、应用第三方图标包、大文件夹样式对齐与后台划卡保护名单；支持消除自由小窗额头、自定义小窗非线性动画与贴边气泡；内置一视界拓展模块（挂载 3111 个应用平行视窗适配策略），并在 Android 16+ 上支持解锁系统原生浮窗与分屏应用列表。

### 系统净化、OTA 掌控与游戏优化

接管应用安装器（支持切换 AOSP 原生安装器、去广告、跳过安全扫描与保留安装包）并拦截安全中心、设备服务的静默安装与隐私上报；在 OTA 与 UDS 引擎中支持拉取更新包下载直链与 MD5、伪装目标机型/版本号、禁止静默下载与自动安装及本地包重签；游戏服务支持修正 CPU 频率与温度传感器读数、伪装拯救者机型与降低游戏音频延迟。
