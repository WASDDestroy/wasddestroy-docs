---
output: word_document
---

# 小米工程 ROM 通过 FastbootD 清除回滚索引的原理

> [!warning]
> 本文以 `EraseNV_mondrian_factory_images_FACTORY-MONDRIAN_23.1.6_13.0` 这个工程包为样本分析原理。下文 mondrian 样本的无条件清零路径已经在真机上确认会触发，本文用静态分析解释它为什么能触发。
>
> 工程包清除回滚索引已经是小米设备上常见的降级和售后处理手段。不过不同工程包的 ABL 行为并不完全一样：有的在锁定状态下也会清，有的会先检查解锁状态。后者会在后文说明。
>
> 工程包、机型和操作步骤必须匹配，操作不当仍可能导致设备无法开机、数据丢失或者保修失效。

## 结论

清除 RPMB 中的 AVB 回滚索引发生在 `abl.elf` 中，不是 `fastbootd` 干的。

启动到 FastbootD 只是触发条件：ABL 需要加载并校验 FastbootD 所在的 `recovery` 镜像，清零就在这次校验中完成。等用户态的 `fastbootd` 跑起来时，RPMB 里的回滚索引已经被写掉了。

这份 mondrian 样本在锁定状态下也会清（清零分支没有检查解锁状态）。但不能把这个结论直接套到所有工程包上，后文会给出一个会检查解锁状态的反例。

## 背景

AVB 回滚保护会给镜像记录一个回滚指数。设备启动时，BootLoader 会把它和防篡改存储中的已记录值比较：

- 镜像的回滚指数不低于设备记录值，并且签名验证通过，则更新记录值并继续启动；
- 镜像的回滚指数低于设备记录值，则拒绝启动。

在这台设备上，这份记录由 RPMB 持久化保存。于是会出现一种常见需求：如果要把设备降回一个回滚指数更低的系统，就需要先想办法清除或者降低 RPMB 中的记录值。

本文分析的工程 ROM 已经包含了允许这件事发生的 ABL。

### 两种回滚计数不是一回事

本文所说的回滚索引是 AVB 的 `stored_rollback_index`，由 RPMB 持久化。

它和 `fastboot getvar anti` 返回的 Xiaomi ARB 计数不是同一种东西。这个包的 `anti_version.txt` 值是 `1`，刷机脚本仍然会用 `getvar anti` 做检查。清除了 AVB 回滚索引，不代表 Xiaomi ARB 计数也会被清除。

## 适用范围与实际用途

本文拿 mondrian 的工程包做样本，只是因为它的代码比较容易拆开讲。工程包这条途径在小米设备上被广泛使用，也是售后流程中的常见操作；只要能拿到行为符合预期的工程包，就可以通过“刷入工程包，再进入 FastbootD”清掉 RPMB 中的 AVB 回滚索引。

> [!important]
> 但“有工程包”不等于“任何工程包都能在锁定设备上降级”。有些工程包的 ABL 会在锁定状态下跳过清零，详见后文。

### 真正的关键是工程包里的 ABL

清零依赖的是工程包里的 ABL，而且依赖具体版本。换成零售版 ABL 后，这条路径不一定还存在；同样叫工程包，只要 ABL 里的清零条件不同，结果也会不同。

因此不要把“进入 FastbootD”单独看作清除手段，它必须配合工程包使用。

## 过程

一次“进入 FastbootD 后回滚索引消失”的过程如下：

1. `fastboot reboot fastboot` 把命令交给当前运行中的 ABL。
2. ABL 向 BCB 写入 `boot-fastboot`，记录“下一次启动进入 fastbootd”，然后重启。
3. 设备再次启动时，ABL 加载并校验 `recovery` 分区。这个工程包的 FastbootD 位于 `recovery` 镜像的 ramdisk 里，路径是 `system/bin/fastbootd`。`boot.img` 的 ramdisk 里没有它。
4. 校验流程进入 `LoadImageAndAuthVB2`，随后调用 libavb 的 `avb_slot_verify` 逻辑。
5. 在本文的 mondrian 样本中，`avb_slot_verify` 读取该回滚指数位置已经保存的值。如果读到的值不是 0，就调用 `WriteRollbackIndex` 把它写成 0，并重新读取确认。其他工程包的 ABL 可能在清零前多一道解锁状态判断，见后文。
6. ABL 通过 UEFI 的 `VBRwDevice` 协议持久化 DeviceInfo，再通过 `UpdateRollbackSyscall` 把新的回滚值提交给 TZ。最后，TZ 把回滚信息落到 RPMB。
7. 内核启动，FastbootD 的用户态程序开始运行。

### 为什么用户态 fastbootd 不参与

对 `recovery` ramdisk 里的 `system/bin/fastbootd` 做字符串检查，没有任何与 RPMB 相关的字符串。它里面的 `rollback` 字样来自 Android 虚拟 A/B 的 snapshot 逻辑，和 RPMB 回滚索引无关。

清零发生在 ABL 阶段，早于 `fastbootd` 进程启动，因此可以理解为“启动到 FastbootD 的过程附带完成了清零”，而不是 FastbootD 程序执行了清零命令。

## 代码层面的证据

这个工程包的 `abl.elf` 是一层 ELF 包装的 UEFI Firmware Volume，里面是 AArch64 的 PE32 镜像 `LinuxLoader`。解包后可以在其中的 `avb_slot_verify` 相关代码里找到下面的逻辑。

下面的地址是解包后 `LinuxLoader` PE 中的相对虚拟地址，方便复核，不代表在原始 `abl.elf` 文件中的偏移。

### 关键片段

伪代码大致是这样的：

```c
// 从 RPMB 对应的回滚位置读出已保存的回滚索引
ReadRollbackIndex(location, &stored_rollback_index);

if (stored_rollback_index != 0) {
    log("the stored_rollback_index is: %d\n", stored_rollback_index);
    log("the vbmeta_header.rollback_index is: %d\n", vbmeta_header.rollback_index);
    log("the Unlock status is : %d\n", is_unlocked);

    WriteRollbackIndex(location, 0);

    ReadRollbackIndex(location, &stored_rollback_index);
    log("After Unlock user write, the stored_rollback_index is : %d\n",
        stored_rollback_index);
}

if (vbmeta_header.rollback_index < stored_rollback_index) {
    return ERROR_ROLLBACK_INDEX;
}
```

对应的汇编里，调用写回函数前的两条指令尤其直接：

```text
ldr w0, [x29]    ; 回滚位置
mov x1, xzr      ; 要写入的值：0
bl  WriteRollbackIndex
```

这些字符串也保留在 `abl.elf` 中，可以用于在 IDA 等工具里定位：

- `the stored_rollback_index is`
- `WriteRollbackIndex failed! %r`
- `After Unlock user write, the stored_rollback_index is : %d`
- `: Image rollback index is less than the stored rollback index.`
- `TZ_UPDATE_ROLLBACK_VERSION_ID failed`

### 这份 mondrian 样本的判断条件与解锁状态无关

在这份 `abl` 里，清零分支判断的是读到的 `stored_rollback_index` 是否为 0；解锁状态只被读出来写进日志，没有用来决定是否跳过清零。

因此，这不是一个“解锁后才允许清 0”的分支。只要运行的是这份工程 ABL，走到这段 `avb_slot_verify` 校验代码，就会触发清零。零售版 ABL 是否也有同样的逻辑，不在本次对比范围内。

这只代表 mondrian 的这份 ABL。后文的 zeus 工程包就是一个会在清零前检查解锁状态的例子。

### 写入 RPMB 的路径

ABL 本身并不直接操作 RPMB，它的写入路径分成两层：

1. `WriteRollbackIndex(location, 0)` 先更新 ABL 内存中的 DeviceInfo 回滚索引数组，并调用持久化函数。
2. 持久化函数通过 UEFI 协议 `VBRwDevice` 把 DeviceInfo 交给 UEFI 侧的 `VerifiedBootDxe`。
3. `uefi.elf` 中的 `VerifiedBootDxe` 会通过 QSEECom 和 TZ 通信，日志里能看到 `VB: RWDeviceState: Succeed using rpmb!`、`VB: RWDeviceState: Cannot locate gQcomQseecomProtocolGuid!` 这样的字符串。
4. 验证结束后，`LoadImageAndAuthVB2` 还会调用一次 `UpdateRollbackSyscall`，通过安全调用 `TZ_UPDATE_ROLLBACK_VERSION_ID` 把回滚版本信息提交给 TZ。
5. `tz.mbn` 中存在 `tzbsp application rpmb version rollback label` 等字符串，说明 TZ 侧管理着 RPMB 中的回滚版本数据。

整个链条可以简化成：

```text
abl.elf 的 avb_slot_verify
    │  stored_rollback_index != 0
    ▼
WriteRollbackIndex(location, 0)
    │
    ├── VBRwDevice → uefi.elf 的 VerifiedBootDxe → QSEECom / TZ → RPMB
    │
    └── UpdateRollbackSyscall → TZ_UPDATE_ROLLBACK_VERSION_ID → RPMB
```

## 这个工程包里的回滚索引

用 `avbtool.py info_image` 查看这个包里的镜像，可以得到下面的对应关系：

- `vbmeta.img`：主 vbmeta 的回滚索引是 `0`，回滚位置为 0。
- `vbmeta.img` 里有两条链式分区描述符：
  - `recovery`，回滚位置为 1；
  - `vbmeta_system`，回滚位置为 2。
- `recovery.img` 的 AVB footer 中，回滚索引为 `1`。
- `vbmeta_system.img` 的回滚索引为 `1664582400`，对应 2022-10-01 这个时间。
- `boot.img` 和 `vendor_boot.img` 的 footer 中，回滚索引为 `0`。

所以对降级影响最大的是位置 2（`vbmeta_system`，`1664582400`）和位置 1（`recovery`，`1`）。ABL 在进入 FastbootD 时校验这些链式分区，就会把它们对应的已保存回滚值按上面的逻辑写成 0。

### 关于工程包本身

这个包的 `vbmeta.img` 属性里能看到 `userdebug/test-keys` 指纹，包括 `Redmi/mondrian/mondrian:13/SKQ1.220303.001/23.1.6:userdebug/test-keys` 和 `Xiaomi/mi_ext_mondrian_factory/missi:13/TKQ1.220905.001/23.1.6:userdebug/test-keys`。

这类工程构建包含与零售构建不同的 bootloader 行为并不奇怪。上面观察到的清零路径，就是本文要说明的核心差异。

工程包能成为广泛使用的降级手段，关键就在这个工程 ABL。FastbootD 镜像本身并不负责清除 RPMB。

## 为什么有些工程包会“不可降级”

以 `zeus` 的 `L2_KeepNV_zeus_factory_images_FACTORY-ZEUS-0212-CS2-SEC-MP_12.0_GL` 工程包为例，它并不是“没有清零回滚索引的代码”，也不是“必须等镜像校验通过才清零”。

它仍然包含 `WriteRollbackIndex(location, 0)` 和 `After Unlock user write, the stored_rollback_index is` 这两段逻辑，但清零分支多了一个条件：调试日志里打印的 `Unlock status` 为真且 `stored_rollback_index != 0` 时才写 0。设备锁定时，`GetUnlockStatus()` 返回 0，清零会被跳过。

跳过清零之后，代码才比较工程包内镜像的 `rollback_index` 与 RPMB 中的 `stored_rollback_index`。如果设备当前存储值比镜像高，就会在这一步失败，报出 `Image rollback index is less than the stored rollback index`。社区里“AVB 回滚索引太高”的说法，指的就是这个报错；它不是清零动作缺失，也不是“必须先通过镜像校验才允许清零”。镜像签名校验在这条路径上本来就是一项前置条件，真正把清零挡住的是解锁状态门。

### 两个样本的 ABL 差异

1. `L2_KeepNV_zeus_factory_images_FACTORY-ZEUS-0212-CS2-SEC-MP_12.0_GL`：清零前先调用解锁状态 getter，锁定时跳过清零，然后才检查 `stored_rollback_index`。
2. `Xiaomi12Pro_HyperOS_TO_MIUI14` 中的可降级镜像组：清零前仍会调用解锁状态 getter，但返回值只用于写调试日志，后面的分支只检查 `stored_rollback_index` 是否为 0。

这份不可降级包的 ABL 还带有 `GetUnlockStatus()` 的门；可降级包把这道门去掉了。这就是两者最直接的代码差异。

#### 关键指令对照

解包后的 `LinuxLoader` PE 中，`zeus` 不可降级包在清零前先判断解锁状态，结果是 0 时直接跳过：

```text
bl   GetUnlockStatus
and  w8, w0, #0xff
cbz  w8, skip_clear
ldr  x8, [stored_rollback_index]
cbz  x8, skip_clear
...  WriteRollbackIndex(location, 0)
```

标注为可降级的那组里，解锁状态仍然会被读取并写进日志，但不再参与分支；这里只判断 stored 是否为 0：

```text
bl   GetUnlockStatus
ldr  x8, [stored_rollback_index]
cbz  x8, skip_clear
...  WriteRollbackIndex(location, 0)
```

两组的 `GetUnlockStatus` 都读取 DeviceInfo 的 `+0xD` 字节，也就是设备的解锁状态，不是回滚索引本身。在解包后的 PE 里，两者都在这附近调用这个 getter；不可降级包的 `0xD738` 有一条 `cbz w8` 在锁定时跳过清零，可降级包没有这条分支。

### 关于“校验通过才清零”

清零块确实在镜像校验之后执行；如果镜像本身校验失败并且设备处于锁定状态，流程会在更早的地方退出，不会走到清零。

但本文对比的两组工程包使用同一公钥签名，并且都能进入 FastbootD，签名校验并不是这里卡住清零的原因。不可降级包里额外的那道 `GetUnlockStatus()` 判断才是。

### 对照样本的机型标记

这组标为 `Xiaomi12Pro_HyperOS_TO_MIUI14` 的镜像，其 vbmeta 指纹是 `xiaomi/cupid/cupid:12/SKQ1.211006.001/FACTORY-CUPID-0307-CS2-SEC-MP:userdebug/test-keys`，ABL 构建路径是 `/home/work/cupid-s-factory-build-normal/...`，也就是它实际来自 cupid（Xiaomi 12）的 factory 构建，而 `flash_all.bat` 中检查的产品名是 `zeus`。

如果这组镜像确实用于 Xiaomi 12 Pro，那么它本身就是跨机型或者组合出来的方案，不能简单视为同机型的官方工程包。使用前需要确认这一点。

### 包内 AVB 元数据没有支持“可降级包回滚索引更低”的说法

两组包的 `vbmeta_system.img` 回滚索引都是 `1633392000`，`recovery.img` 都是 `1`，`anti_version.txt` 都是 `1`，vbmeta 公钥 SHA1 也相同。

因此，从包内元数据看，它们的回滚索引并没有不同；差别确实在 ABL 的清零条件。

### 怎么理解这类失败

- 工程包能清索引的前提，是它的 ABL 真的执行到清零分支；这个分支是否带解锁状态判断，要按具体包看。
- 在锁定设备上出现“回滚索引太高”时，先确认工程包 ABL 的清零分支是否被 `GetUnlockStatus()` 门挡住，再考虑其他原因。
- 如果设备本身已经解锁，那么 L2 包里的解锁门就不再阻止清零。这个包不是绝对不支持清，而是锁定状态下不会清。

## 如何复核

1. 解压工程包，取出 `images/abl.elf` 和 `images/uefi.elf`。
2. 使用 [UEFIExtract](https://github.com/LongSoft/UEFITool/releases) 解包。`abl.elf` 里能拿到 `LinuxLoader` 的 PE32 镜像，`uefi.elf` 里能拿到 `VerifiedBootDxe`。
3. 在 IDA、Ghidra 或其他支持 AArch64 PE 的工具中打开 `LinuxLoader`。
4. 搜索 `After Unlock user write, the stored_rollback_index is`，然后回溯到 `ReadRollbackIndex`、`WriteRollbackIndex` 的调用点。
5. 用 `avbtool.py info_image --image vbmeta.img` 和 `--image recovery.img` 查看回滚索引，和上面的列表核对。

这条路径已经在真机上确认会触发。如果需要复核，可以观察启动日志中是否出现 `After Unlock user write, the stored_rollback_index is : 0` 和 `UpdateRollbackSyscall` 相关输出。

## 注意事项

清零 RPMB 回滚索引不等于解锁 Bootloader，也不等于清除了 Xiaomi ARB 计数。是否受 Xiaomi ARB 限制，需要另行确认。

> [!danger]
> 错误的工程包或者错误的操作顺序可能造成设备无法启动。需要恢复设备时，应该使用对应机型的官方刷机包，并按官方或者可靠社区教程处理。

最后再强调一次本文的结论边界：

- 现象成立的前提是设备当时运行着工程包里的这份 ABL。
- 清零发生在 ABL 校验启动镜像时，不是 `fastbootd` 用户态程序负责的。
- 本文的代码级地址只针对 `mondrian` 的 `FACTORY-MONDRIAN_23.1.6_13.0` 工程包；其他机型和其他版本的工程 ABL 入口可能不同，而且不同工程包不一定都在锁定状态下清零，具体要看该包 ABL 的清零分支是否带解锁状态门。

## 参考

- [AVB (Android Verified Boot) 入门](./avb_guide.md)
- [avbtool.py 使用说明](./avbtool_tutorial.md)
- [AOSP：Android Verified Boot 2.0](https://android.googlesource.com/platform/external/avb/+/main/README.md)
- [UEFI Tool releases](https://github.com/LongSoft/UEFITool/releases)
