# TB710FU TWRP 设备树

联想小新 Pad Pro GT（TB710FU，代号 `topaz`）的 TWRP 16.0 设备树，支持全功能解密、WLAN / HTTPS 工具链以及扩展分支中的一键 KernelSU Root 能力。

## 项目地址

- GitHub：[WASDDestroy/android_device_TB710FU_recovery](https://github.com/WASDDestroy/android_device_TB710FU_recovery)
- 配套 Recovery 仓库（`twrp-16.0-mod` 分支）：[WASDDestroy/android_bootable_recovery](https://github.com/WASDDestroy/android_bootable_recovery)
- 站内相关文档：[TB710FU Doc](/tb710fu-doc/index)

## Highlights

### 完整的 TWRP 16.0 基础能力

基于 `TWRP-Test/platform_manifest_twrp_aosp`（`twrp-16.0`）构建，显示、触控、数据分区解密、完整 OTA / Payload 刷写、Fastbootd、ADB、MTP、Sideload、USB OTG 与 WLAN 等核心功能均可正常工作。

### 防回滚解密时序与动态 WLAN 模块加载

针对高版本安全补丁调整了解密流程，优先完成 `/data` 解密再覆写 SPL，避免安全世界（TA）防回滚机制拒绝 keyblob 更新请求。WLAN 驱动改为从 ROM 分区动态加载，且在固件加载完毕后主动卸载挂载分区，防止后续 `super` 逻辑分区解除映射时出现 `dm` 设备占用报错。

### 内置 OpenSSL 3.3.2 与轻量化 HTTPS `curl`

在 ramdisk 中预置 OpenSSL 3.3.2 运行时、`curl 8.23.0`（静态链接 libcurl 并复用 ramdisk 中的 OpenSSL 动态库，体积仅约 1 MB）以及 Mozilla 根证书包（`cacert.pem`），且为所有预编译二进制固定了 SHA-256 摘要并提供 `tools/build-curl.sh` 复现脚本，便于在 Recovery 中直接通过 WLAN 完成 HTTPS 下载与校验。

### AOSP 测试密钥签发支持

构建配置默认使用 AOSP 测试密钥对 Recovery 镜像执行 AVB 签名，使其可通过联想 ZUXOS `1.5.04.445` 以下版本的原厂校验（面向历史免解锁研究与兼容场景）。

### `twrp-16.0-mod` 扩展分支内置 AVBPowerTool 与一键 Root

在 `twrp-16.0-mod` 分支中向 Recovery 集成了完整的 Python 3.12 环境与 `avbpowertool`，提供 `ksu_oneroot.sh` 与 `kernel_avb_flash.sh` 脚本：在已解锁设备上可直接修补当前槽位 `init_boot` 刷入 KernelSU；在历史免解锁场景下亦支持自动备份、重建 8 分区 AVB 信任链，并在写入失败时自动按备份与 `SHA256SUMS` 回滚恢复。
