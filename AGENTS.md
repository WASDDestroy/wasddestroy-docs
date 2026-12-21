# AGENTS.md — wasddestroy-docs 文档编辑约定

本文件用于指导在本仓库中新增、修改和审阅中文 Markdown 文档，减少编辑时的格式决策成本。

## 仓库与目录

- 仓库是 VitePress 站点，正文为中文 Markdown，顶层分区如下：
  - `generic_knowledge/`：通识教程与刷机风险说明
  - `lenovo/`：联想设备通用文档与高通/MTK 研究
  - `misc/`：杂项与机制说明
  - `tb710fu-doc/`、`tb522fu-doc/`：设备文档子站
  - `data-structure/`：数据结构课程笔记
- `tb710fu-doc/`、`tb522fu-doc/`、`data-structure/` 是 git 子模块。修改子模块内的 Markdown 时，需要在对应子模块仓库提交，再更新父仓库的子模块引用。
- 页面之间有大量跨分区链接：同子模块内优先用相对路径，跨父仓库分区用站点绝对路径。

## 文档结构

- 每页有且仅有一个 `# H1`；正文用 `##` 分章节，必要时用 `###`、`####` 细分；不要使用 H5 及以下层级。
- 开头直接写 `# H1`；需要前言、免责声明或前置条件时，用提示块承接，不要额外造一个没有正文的章节。
- 教程按步骤组织，推荐使用 `## Step 0`、`## Step 1` 等二级标题；每组操作内部用有序列表，并列信息用无序列表。
- FAQ 用 `## 问：……`，答案以 `答：` 开头；需要稳定锚点时用 `<a id="..."></a>`，参考 `tb710fu-doc/generic/faq.md`。
- 术语表用 `## 术语名`；一词多义时用 `- 义项 1:`、`- 义项 2:`，参考 `generic_knowledge/glossary.md`。
- 设备规格页用 `**字段**：值` 或字段列表，参考 `tb710fu-doc/generic/specs.md`。
- 版本页按 Android 版本分 H3，更新日志按版本或增量区间分 H3/H4，参考 `tb710fu-doc/generic/versions.md`。
- 长文可用 `---` 分隔较大的章节；不要用 HTML 布局标签（`<div>`、`<center>`、`<details>` 等）搭页面结构。

## Markdown 写法

### 提示块

优先使用 VitePress 提示块表达风险、前置条件、强调和技巧，而不是靠粗体或普通引用块。

```markdown
> [!warning]
> 操作前必须备份数据。

> [!tip] 进阶玩法
> 还可以通过……
>
> 多段内容用空 `>` 行分隔。
```

可用类型：`note`、`warning`、`tip`、`important`、`danger`。不要新增 `[!warn]`，历史遗留写法可保留但不要扩散。

- 提示块用于真正的提示、警告、补充说明或问答；不要用普通引用块写大段正文。
- 不要在标题下只放一个引用块作为整节的全部内容。遇到这种情况，改成普通正文；需要拆分时用 `###`/`####`。
- 一个标题下不要连续堆叠多个提示块；用 H3/H4 分组，或把非提示内容改成正文。
- 提示块需要主题时加短标题（如 `> [!important] 版本限制`）；贴近步骤的补充说明可以不加标题，但不要让读者猜不到它属于哪一步。

### 列表、表格与代码

- 操作步骤用有序列表；并列项、参数说明、注意事项用无序列表。列表项内的代码块和图片保持嵌套缩进。
- 对比、规格、字段差异、版本对照优先用表格，参考 `data-structure/linear_list/compare_seq_list_and_linked_list.md`。
- 行内命令、路径、镜像名、参数名、寄存器名用反引号，如 `` `dd` ``、`` `fastboot getvar current-slot` ``。
- 命令和代码使用带语言标识的 fenced code block：`cpp`、`c`、`text`、`bash`、`shell`、`batch`、`Powershell`、`javascript`。命令输出示例用 `text`。
- 代码块前后留空行；块内不要用中文全角标点替代命令字符。
- 仅任务清单使用任务列表 `- [ ]` / `- [x]`，参考 `tb710fu-doc/README.md`。

### 图片与链接

- 图片使用相对路径，写说明性 alt；不带 title：

```markdown
![进入 9008 模式的方法图示](../media/without_unlock/without_unlock_lkm/press_vol_up.webp)
```

- 图片统一使用 WebP，放在对应 `media/` 目录下；pre-commit hook 会转换暂存的 PNG/JPEG。不要手工保留 PNG/JPG 截图，除非是封面引用、gif 或 svg。
- 同模块内文档用相对链接（`./xxx.md`、`../xxx.md`）；跨父仓库分区用站点绝对路径（`/lenovo/qualcomm/flash_unlocked_device`）。
- 外链用完整 URL；跨页锚点必须与目标页标题或 `<a id>` 对应。
- 不要引入死链。`ignoreDeadLinks: false`，构建会因死链失败。

### 行内强调与中文标点

- 粗体只用于关键值、危险动作或很短的强调片段；并列、规则、步骤优先用列表和提示块，不用粗体整句、整段。
- 行内代码用反引号，不要用粗体模拟代码。
- 中文正文使用全角标点；命令、路径、参数保持英文半角。中英文/数字之间不强制统一空格。

## 各分区风格

- `generic_knowledge/`：先给风险/前置说明，再给步骤或条目；风险告知书多用多级列表和提示块。
- `lenovo/`：教程按设备流程组织；研究型文档按“背景 → 分析 → 结论 → 证据”，允许表格、代码块、H3/H4 和少量引用块。
- `misc/`：机制说明类文章标题偏“机制名 + 教学/分析”，常用说明性提示块和 `Q:` / `A:` 问答，长文可用 `---` 分隔章节。
- `tb710fu-doc/`、`tb522fu-doc/`：教程按 Step 组织；每个关键操作后紧跟截图和对应提示。高版本限制、前置阅读条件用 `[!important]` / `[!warning]` 放在步骤前。
- `data-structure/`：按“定义 → 特点 → 实现 → 算法 → 应用”组织；代码块多，对比内容用表格，算法步骤用有序列表。

## 逆向与分析类文档

- 不要直接使用 IDA、Ghidra、radare2 等工具自动生成的混淆名称，例如 `sub_5BE70`、`loc_2DBB8`、`unk_A3B41`、`dword_354C`、`FUN_...`、`LABEL_...` 等。给函数、数据或分支起一个表达用途的名字（如 `UnlockVerify`、`通知认证失败`），并在必要时附一段伪代码说明其行为。
- 避免堆叠十六进制地址、偏移和工具内部标识符。优先用伪代码、流程图或表格描述控制流与数据结构。
- 强制保留的十六进制只限于：协议字段值、魔数、校验结果码、哈希或标识符。确需引用原始地址时，放到脚注或附注中说明用途，而不是作为正文的主要表达方式。
- 函数名应使用语义名；如果某个名字来自符号表或公开资料，应说明来源。不要用混淆名充当函数名。
- 引用与结论要区分“已确认”和“推测”，不要用“已完全封堵”等绝对措辞替代证据。

## 已弃用内容

- `tb710fu-doc/without_unlock/` 下的免解锁教程已通过公告标记为弃用；不要把这些历史教程恢复成当前首推流程。保留相关“已弃用/仅历史参考”的说明；修改相关内容时同步检查 `.vitepress/announcements.ts` 的公告适配范围。

## 构建与校验

- 新增或移动文档后运行 `pnpm gen:sidebar`。侧栏顺序、中文名和短标题改 `.vitepress/sidebar.map.mjs`，不要手改 `.vitepress/sidebar.generated.mjs`。
- `.vitepress/sidebar.map.mjs` 中：
  - `sections` 管顶层分区、顺序、排除项和 `tree` 分组；
  - `dirs` 管子目录中文名及 `order` / `collapsed`；
  - `titles` 是稀疏短标题映射，键为相对仓库根、去掉 `.md` 的路径。
- 提交前运行：
  - `pnpm lint:md`
  - `pnpm gen:sidebar:check`
  - `pnpm docs:build`
- `lint:md` 使用 `.markdownlint-cli2.jsonc`：MD013 已关闭，允许 `<a>`、`<span>`。同一页避免重复标题（如不同章节都叫 `判空和判满` 会触发 MD024）。
- 图片懒加载由 `.vitepress/config.mts` 开启；发布由 GitHub Actions `publish.yml` 手动触发，包含图片转换、构建、打包并产出 `dist.zip` Artifact 供手动上传。提交到仓库不等于网站已更新。
- 文章默认不写 frontmatter；只有需要导出 Word 时保留 `output: word_document`。首页才使用 VitePress `layout: home`、`hero`、`features`。

## 提交约定

- 文档改动和侧栏改动可放在一个提交；涉及子模块内容时，先提交子模块，再在父仓库提交同步引用。
- 提交前确认暂存区里的图片已被 WebP hook 处理，避免同时提交原图和 `.webp`。
