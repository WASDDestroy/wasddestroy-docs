# AVBDroid (AVBTool Android Compose)

一款基于 Jetpack Compose 开发的 Android 应用，通过 Chaquopy 内嵌 Python 3.13 与原生 FEC 编码库，让你直接在设备上运行 AOSP `avbtool.py` 并可视化管理 AVB 签名配置。

## 项目地址

- GitHub：[WASDDestroy/avbtool-android-compose](https://github.com/WASDDestroy/avbtool-android-compose)
- 站内相关文档：[在 Android 上创建签名配置](/tb710fu-doc/without_unlock/high_versions/create_profile_avbdroid)、[AVB 机制入门](/misc/avb_guide)、[avbtool.py 简易教程](/misc/avbtool_tutorial)

## Highlights

### 图形界面表单与终端控制台双模式

首页提供按使用频率排序的常用 `avbtool` 命令列表，点入即可在表单中配置映像文件、签名算法、RSA PEM 密钥与可折叠高级参数，并实时预览拼接后的命令行；同时内置基于 TermOnePlus `emulatorview` 的终端控制台，直接对接同进程 Python 运行器以执行任意自定义参数。

### 完整的 AVB 签名配置（Profile）管理

与 `AVBPowerTool2` 签名配置格式完全互通，支持 `.zip` 配置包导入/导出、RSA 密钥库管理以及从工作区目录批量读取多分区镜像并自动解析 AVB 描述符；长按任意分区即可打开可视化配置弹窗编辑签名参数，并在保存前完成分区大小对齐、链式分区槽位冲突、盐值与 FEC 根数等规则校验。

### 零拷贝 SAF 文件描述符桥接

通过 `android_bridge.py` 挂钩 Python 的 `builtins.open`，将 Android 存储访问框架（SAF）返回的 `content://` 文件以 `/saf/fd/<fd>` 路径直接透传给 `avbtool.py`，避免大体积镜像反复拷贝。对于需要解析同级链式分区的 `verify_image`、`print_partition_digests` 等命令，则自动改用私有副本保障解析正确。

### 纯设备端原生 FEC 编码与密码学实现

对 AOSP `avbtool.py` 进行适配，用 `cryptography` 替换外部 OpenSSL 进程调用，并将 AOSP `external/fec` 的 RS(255, N) 编码器编译为 `arm64-v8a` 原生共享库 `libavbfec.so`（已与主机端 `fec` 逐字节比对一致，并内置 `avbtool_fec_self_test` 自检命令），无需电脑即可在手机上完成完整哈希树与纠错码签名。

### 轻量 MVVM 架构与合规动态库拆分

界面完全基于 Jetpack Compose 构建，采用无 DI 框架的轻量 MVVM（`StateFlow<UiState>`），支持预测性返回手势与中/英双语切换；工程中将 LGPL-2.1 许可的 `fec_rs` 单独编译为 `libfec_rs.so` 动态库，使之可与主工程的 Apache-2.0 代码清晰隔离与独立替换。
