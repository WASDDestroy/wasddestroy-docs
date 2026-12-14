---
output: word_document
---

# sn.img 鉴权机制技术分析

> [!note] 阅读前提
> 在利用 IDA Pro 复现研究结果前，请先利用 UEFITool 提取 `abl.elf` 或 `abl.img` 中 Application/LinuxLoader 部分的 PE32 Image Body。
>
> 关联关键词：解锁研究、`sn.img` 鉴权、`Bootloader_SN` 绕过。

## 背景

联想平板的 Bootloader 解锁流程涉及两个关键步骤：

1. 通过官方渠道（[ZUI 解锁网站](https://www.zui.com/iunlock)）提交 GSN 和 `Bootloader_SN`，获取解锁授权文件 `sn.img`。
2. 通过 `fastboot flash unlock sn.img` 刷入授权文件，再执行 `fastboot oem unlock-go` 完成解锁。

历史上曾存在一种“邪修”方法：通过修改 `sn.img` 中的 `Bootloader_SN` 字段，使一个已授权的 `sn.img` 可用于多台不同设备。

> [!warning]
> 经过对新版 ABL（Android Bootloader）的逆向分析，此绕过方法已被完整的签名链验证机制封堵，**已确认不可行**。

## 分析对象

从联想 TB710FU（小新 Pad Pro GT）最新版系统固件中提取的 ABL 镜像：

| 项目 | 说明 |
| ---- | ---- |
| 固件版本 | 最新正式版系统 |
| 架构 | AArch64（ARM64）PE32+ |
| 函数数量 | 1998 个 |
| 代码量 | `.text` 约 536 KB |

## 鉴权全流程

### 第一步：刷入 sn.img

```batch
fastboot flash unlock sn.img
```

`flash:` 命令处理入口检测到分区名为 `"unlock"` 后进入专用处理路径：

- **尺寸校验**：`sn.img` 必须恰好为 356 字节。
  - 不匹配则报错 `"FlashNumDataBytes is %lu, not UNLOCK_IMG_SIZE"`。
- **数据存储**：将 356 字节复制到全局解锁数据缓冲区。
- **确认消息**：打印 `"get unlock.img success"`。

### 第二步：执行解锁

```batch
fastboot oem unlock-go
```

命令 `"oem unlock"` 的处理入口调用命令 `UnlockVerify`，完成核心验证与解锁分支。

### 核心验证：UnlockVerify

```text
UnlockVerify(sn_img = 解锁数据缓冲区, token = 64 字节 token 缓冲区)

  1. 初始化 SHA256 上下文
     使用硬编码密钥 "1a2blenovo3c4d5e"（16 字节）
  2. 复制 64 字节 token
  3. 计算 SHA256 哈希
     失败 → 返回 CALC_ERROR → 打印 "oem unlock fail, CALC"
  4. 通过 EFI 协议调用 QSEE（Qualcomm TrustZone）
     读取证书公钥（256 字节）与证书信息（3 字节）
  5. 执行 RSA-2048/SHA256 签名验证
     输入：SHA256 哈希、sn.img 中的 256 字节签名、证书公钥、64 字节 token
  6. 验证结果按 8 路 switch 分发
       ├── 0               → 成功
       │    检查“解锁能力标志”
       │    ├── 非零 → 执行解锁
       │    └── 零   → 打印 "Device dose not allow unlock"
       ├── -5              → 打印 "oem unlock fail, VERIFY"
       ├── -4              → 打印 "oem unlock fail, PROTOCAL"
       ├── -7              → 打印 "oem unlock fail, CALC"
       └── 其他            → 打印 "oem unlock fail, OTHERS"
```

## sn.img 文件格式

```text
[0, 100)    元数据头部
  · Bootloader_SN（64 字符 ASCII hex）
  · GSN（8 位，如 "HA2899VJ"）的派生摘要
  · 其他设备凭据

[100, 356)  RSA-2048 数字签名（256 字节）
  · 由 Lenovo 私钥签发
  · 算法：RSA-PSS/SHA256（或 RSA-PKCS1v15/SHA256）
```

## 证书链

ABL 的证书存储区包含 4 个 Lenovo X.509 证书：

| 证书层级 | 主题关键信息 |
| -------- | ------------ |
| Root CA | `LENOVO Root CA1`，Beijing，SecTools1 |
| Attestation CA | `LENOVO Attestation CA1`，California，San Diego |
| Keys | `LENOVO Keys1`，Beijing，SecTools1 |
| Root CA（副本） | `LENOVO Root CA1`（不同有效期） |

有效期（UTC）：2025-04-09 至 2045-04-04。

## 摘要算法推测

```text
Digest = SHA256(
    "1a2blenovo3c4d5e"  ||   // 固定密钥（16 字节）
    Token_64bytes       ||   // 申请时下发的 64 字节 token
    Bootloader_SN_ASCII ||   // 64 字符 Bootloader SN（hex 编码）
    GSN_8bytes          ||   // 8 位设备串号
    Other_Credentials        // 其他设备凭据
)
```

## “绕过鉴权”可行性分析

### 旧方法的失效原因

过去的绕过方式是修改 `sn.img` 中的 `Bootloader_SN` 字段以复用已授权的解锁文件，其成立前提是 ABL 仅做字符串级别的 `Bootloader_SN` 比对，而不验证签名的完整性。

新版 ABL 的鉴权机制不再给这种篡改留余地：

| 绕过方式 | 阻断层 | 原因 |
| -------- | ------ | ---- |
| 修改 `sn.img` 中的 `Bootloader_SN` | 签名校验 | `sn.img` 含有 RSA 签名，任何字节篡改都会导致签名验证失败 |
| 直接替换 `sn.img` 中的签名 | 私钥缺失 | 签名需要 Lenovo 私钥，不可获取 |
| 修改 ABL 绕过验证 | 启动校验 | ABL 所在的 FV（Firmware Volume）被加密保护 |
| 利用 TEE 侧漏洞绕过 QSEE 验证 | 极高门槛 | 需要 TrustZone 级别的高危漏洞 |

### 根本原因

新版鉴权体系是端到端签名链验证：

```text
Lenovo 私钥（服务器端，不可获取）
  ├──→ 签发 sn.img（RSA-2048 签名）
  │      ├── Bootloader_SN（绑定具体设备）
  │      ├── GSN（绑定具体设备）
  │      └── Token（一次性，绑定申请会话）
  └──→ 由 QSEE（TrustZone）完成验证
         ├── 公钥来自 ABL 内置证书区
         ├── 用户态无法篡改
         └── 验证过程在 TEE 隔离环境中执行
```

四个关键防护层：

1. **签名不可伪造**：RSA-2048 签名需要 Lenovo 私钥。
2. **设备绑定**：`sn.img` 嵌入 `Bootloader_SN` 与 GSN，无法在不同设备间复用。
3. **一次一密**：每次申请下发不同的 token，防止重放。
4. **TEE 隔离**：验证在 TrustZone 内执行，ABL 本身无法绕过。

## 结论

- `sn.img` 的鉴权基于完整的 RSA-2048/SHA256 签名链，核心密码学操作在 QSEE（TrustZone）内完成。
- 任何对 `sn.img` 内容的修改都会被签名校验发现。
- 私钥仅 Lenovo 服务器端持有，不可获取。
- 修改 ABL 绕过验证的方法受 FV 加密阻挡。
- 在当前版本下，绕过解锁鉴权的方法已完全不可行。

唯一的合法途径是通过 [ZUI 解锁网站](https://www.zui.com/iunlock) 提交申请，获取对应自己设备的 `sn.img`。

## 附：Bootloader SN 的来源

GSN 存储在 `persist` 分区（`devinfo` 分区另有一份拷贝），可以轻易修改，PSN 也是一样。顺着这个思路，只要 `Bootloader_SN` 也可以被修改，就可以伪造一台身份与申请解锁的机器完全一致的设备，复用已有的 `sn.img`，解锁后还原相关唯一识别号。

但现在已经确定 `Bootloader_SN` 的来源：

```text
UFS Serial
  → SHA256 摘要
  → 取摘要的十六进制形式，拆分成两个 32 字符的 ASCII 字符串
  → 注册为 Fastboot 变量
```

验证方式如下：

```python
import hashlib

src = input("UFS SN: ").strip()
print(hashlib.sha256(src.encode("ascii")).digest().hex())
```

我的运行结果如下，你可以查阅 [TB710FU 官解教程](/lenovo/qualcomm/flash_unlocked_device) 来确定我的 Bootloader SN：

```text
UFS SN: 55fdf741
506d9326b25caf7c7bb6e9844a9f25708999fc067ced8136c71291a8e5cd6695
```

UFS SN 不可修改，每个 `sn.img` 绑定一个闪存芯片。

## 附：关于 NO AVB

以下分析基于 TB710FU 1.1.04.279 的 ABL，其 NO_AVB 路径尚未被彻底修复。

VB1/NO_AVB 加载器 `LoadBootImageNoAuth` 直接按分区名读取 `boot`、`recovery`、`init_boot`、`vendor_boot` 的分区头并加载，全程不接触 `vbmeta`。

```text
LoadImageAndAuth(...)
  ├── 设置 BootState = 3（orange），定位 VB protocol
  ├── VB2 路径
  │     ├── 执行 Lenovo osP_version/PSN 反回滚逻辑
  │     └── 分支 → 设置 milestone
  ├── VB1 路径 → 设置 milestone
  ├── NO_AVB 路径
  │     ├── 调用 NotifyVerifiedBoot2Unavailable(3)
  │     │     原因：Is_VERIFIED_BOOT_2 为假 → 直接返回 EFI_NOT_FOUND，不显示任何信息
  │     ├── 打印 "The dm-verity is not started in restart"
  │     └── 所有分支汇合 → 设置 milestone
  └── 公共出口
        ├── 打印 "Sending Milestone Call"
        ├── 写 DevInfo milestone 标志
        └── 发送 SCM 调用
```

联想的 `osP_version`/PSN 反回滚逻辑都只在 VB2 路径里，NO_AVB 下不执行，这部分和 NOAVB 参考实现一致；但 milestone 被联想保留了。

也就是说，TB710FU 固件里 `LoadImageAndAuth` 的每一个出口都会设置 milestone，VB2、VB1、NO_AVB 一视同仁。NO_AVB 虽然可以开机，但不能利用 TA 里程碑在 NO_AVB 路径下未设置的漏洞。

在新设备上，NO_AVB 按照 EDK II 参考实现修复，NO_AVB 开机也不再可能。

## 附：关于 GSN

`sn.img` 鉴权过程不涉及 GSN 验证，解锁申请时可以随意输入 GSN（不建议），但这么做不能绕过保修检查。根据 2 名用户使用虚构 GSN 提交解锁申请的实验，联想应当在服务器侧维护了一个映射表，能够通过 `Bootloader_SN` 反查对应 GSN 的设备，由此保证用户不能伪造解锁历史骗取保修。
