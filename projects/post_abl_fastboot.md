# Post-ABL Fastboot (PABL-FB)

![Post-ABL Fastboot Logo](../media/projects/pabl-fb-logo.svg)

面向高通平台 Android 设备的 Project Mu / EDK2 Post-ABL UEFI 引导与多设备适配项目，在原厂 ABL 之后运行图形化 Fastboot 菜单、UEFI ESP 系统引导及增强调试环境。

> [!warning] 项目状态与许可说明
> 本项目仍处于早期实验阶段（Alpha），并采用自定义非商业个人使用许可，仅允许个人学习、研究与自用设备刷入，严禁商业分发、售卖或有偿代刷服务。

## 项目地址

- GitHub：[WASDDestroy/post-abl-fastboot](https://github.com/WASDDestroy/post-abl-fastboot)
- 站内相关文档：[TB522FU Doc](/tb522fu-doc/index)

## Highlights

### 三目标引导与多机型解耦适配

支持在 PABL-FB、UEFI ESP 与 Android 三个引导目标之间灵活切换，并可通过音量组合键强制进入菜单或使用 `fastboot set-primary-boot` 设定默认首选系统。通用核心与厂商扩展完全解耦，已完整支持联想拯救者 Y900 13"（TB522FU / `mojito`）、小米 15 Pro（`haotian`）、小米 15（`dada`）与小米 12S（`mayfly`，非 NO_AVB / AVB2 透传参考实现）等机型。

### 增强型图形化 Fastboot 体验

内置中/英双语图形界面，实时显示设备信息、引导状态、板号、系统版本与电池电压。USB Fastboot 扩展能力包括：

- 低电压刷机拦截与醒目警告；
- 小米风格的 `partition_ab` 目标，单条命令同步刷写双槽位；
- 按 UFS LUN 刷写分区表（`fastboot flash partition:<LUN>`，默认不擦除 LUN 数据）；
- `fastboot fetch` 导出物理与逻辑分区、`fastboot boot` 从内存引导二进制；
- 通过 `fastboot stage emergencyunlockplz` 配合 `fastboot oem unlock-go` 在变砖场景下解锁自救。

### NO_AVB 尾随内核与双向保留数据

将 PABL-FB 本体与尾随内核（Trailing Kernel）共存于同一 `boot` 分区，在 NO_AVB 场景下支持直接引导 Android 内核，并提供受门控保护的 RPMB 回滚索引查询与清零能力。同版本下与原厂引导及分区表的双向切换均已实机验证可保留用户数据，即使系统 OTA 覆盖了 PABL-FB 也不会导致数据丢失。

### 分级安全门控与 `logfs` 日志持久化

常规刷写操作默认放行，关键底层校准分区与单端分区表写入受 `flashing unlock_critical` 保护，RPMB 写操作则由易失开关单独门控，降低误操作风险。启动过程与内核异常日志会自动留存至 `logfs` 日志分区，方便事后导出排查。

### 事件驱动 OTA Bridge 与插件架构

配套无需元模块的 KernelSU 附加模块与 WebUI 管理面板，支持检测固件与模块更新、开机界面与菜单内更新提示、全量及增量 OTA 自动桥接以及 OTA 后自动修补目标槽位 `init_boot`。底层守护进程 `pabld` 采用事件总线与插件架构，支持统一插件 ZIP 安装及自定义配置界面。
