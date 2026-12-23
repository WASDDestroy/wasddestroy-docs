# Xiaomi SM8750 TWRP 设备树

基于上游仓库二次维护的小米 SM8750（骁龙 8 至尊版 / Thales）系列 TWRP 16.0 设备树，面向小米 15 系列完善了 WLAN、线性马达触觉反馈与 Virtual A/B 分区支持。

## 项目地址

- GitHub：[WASDDestroy/twrp_device_xiaomi_sm8750_thales](https://github.com/WASDDestroy/twrp_device_xiaomi_sm8750_thales)
- 配套自定义 Recovery 仓库：[WASDDestroy/android_bootable_recovery（xiaomi 分支）](https://github.com/WASDDestroy/android_bootable_recovery/tree/xiaomi)
- 上游来源：[YuKongA/twrp_device_xiaomi_sm8750_thales](https://github.com/YuKongA/twrp_device_xiaomi_sm8750_thales)

## Highlights

### 单一设备树覆盖小米 15 全系 SKU

通过启动脚本 `variant-script.sh` 动态读取 `ro.boot.hardware.sku`，自动区分小米 15（`dada`）、小米 15 Pro（`haotian`）与小米 15 Ultra（`xuanyuan`），并按机型应用对应的屏幕偏移量、触控配置文件、USB 设备名与 `/odm/variant/` 差异化覆写资源。

### 针对多款马达驱动的线性触觉调校

按不同 SKU 分别配置触觉参数与驱动路径（高通 `qcom-haptics`、Cirrus `cs40l26` 及小米触觉服务），重点在小米 15（`dada`）与小米 15 Pro（`haotian`）上打通并调校了 PMIC FIFO 波形与点击反馈手感。

### 全功能 Recovery 体验与 WLAN 异步拉起

支持显示、触控、数据解密（集成 Thales eSE Weaver 服务）、ADB、MTP、Sideload、Fastbootd、USB OTG 与 WLAN；修复了 SM8750 平台 WLAN 模块加载问题，将无线网卡初始化移出主 init 线程并补齐 `wpa_supplicant` 配置与启动脚本。

### Virtual A/B 与 BootControl 启动修复

将 `mi_ext`、`mi_product` 与 `recovery` 分区补充纳入 VAB 分区列表，调整 `BootControl` HAL 在 `misc` 分区就绪后启动，并修正了 `modem` 固件分区 `vfat` 只读挂载标志语法，提升刷机与槽位切换的稳定性。

### 与定制 Recovery 源码协同构建

配套维护了 [WASDDestroy/android_bootable_recovery](https://github.com/WASDDestroy/android_bootable_recovery/tree/xiaomi) 的 `xiaomi` 分支，同步 `TWRP-Test/platform_manifest_twrp_aosp`（`twrp-16.0`）并替换自定义 `bootable/recovery` 后即可完整复现发布版镜像。
