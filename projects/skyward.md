# Skyward Recovery（TB710FU 移植）

![Skyward Recovery Banner](../media/projects/skyward_banner.webp)

纯 Rust 从零编写的现代 Android Recovery（Skyward）的个人移植仓库，在保留其原生级双系统与现代化交互特性的基础上，在 `tb710fu` 分支完成了对联想小新 Pad Pro GT（TB710FU）的深度硬件适配。

## 项目地址

- GitHub：[WASDDestroy/skyward](https://github.com/WASDDestroy/skyward)（TB710FU 适配位于 [`tb710fu` 分支](https://github.com/WASDDestroy/skyward/tree/tb710fu)）
- 上游项目：[kirklin/skyward](https://github.com/kirklin/skyward)（GPL-3.0-or-later）

## Highlights

### 纯 Rust 从零实现的现代 Recovery

上游 Skyward 完全脱离传统 TWRP 的历史代码栈，从零用 Rust 实现图形界面、解密、安装、备份恢复、文件管理、内置终端与 MTP/ADB 连接；支持浅色/深色主题、15 种语言自动跟随、拼音首字母搜索、电池健康与循环次数查看、无系统救砖，以及无需实机即可渲染检查排版的 `skyward-preview` 预览工具。

### 无痛双系统与智能分区刷写

支持在 `/data` 分区中以镜像文件形式安装第二系统，切换时仅改写下次启动槽位的 `boot` 与 `init_boot` 分区并通过 `/metadata` 记录状态保障断电可恢复，不改动 `super`、`vendor_boot` 与底层固件。刷机引擎支持按镜像内容自动识别目标分区、动态调整 `super` 内逻辑分区大小、自动展开 sparse 镜像，并向刷机脚本提供 `7za`、`zstd`、`avbctl` 与 `resetprop`。

### 小新 Pad Pro GT（TB710FU）显示子系统适配

在 `tb710fu` 分支中针对联想小新 Pad Pro GT 的 11.1 英寸 3200×2000 双 DSI Video-Mode DSC 屏幕，扩展了 DRM 渲染管线以支持 Quadpipe 叠加层（overlay plane）与 Video-Mode 息屏唤醒流程，并补充了背光最大亮度回退与无线性马达设备的容错处理。

### 横屏触控映射与早期固件打包

针对平板横屏下 `nt36532_ts` 驱动的 90° 坐标旋转问题，在设备配置中新增可声明的触控坐标轴交换（`swap_xy`）与反转（`invert_x`）支持；同时扩展 `skyward-pack` 增加 `--firmware` 参数，将 `novatek_ts_fw.bin` 直接打包入早期启动 ramdisk，避免挂载 `/vendor` 前触发面板重置。

### 非扁平 GKI 模块加载与通用化封装

增强了 `skyward-modules` 以兼容非扁平目录结构的 GKI `system_dlkm`，使 `rfkill` 与 `qca_cld3_kiwi_v2` 无线驱动能够在联想设备上顺利加载；在 `skyward-pack` 中新增二进制 `sepolicy` permissive 补丁与通用 USB/ADB 初始化脚本，让 Skyward 更容易移植到更多非小米平台设备。
