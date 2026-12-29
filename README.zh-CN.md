# RecallNest · 知巢

[English](README.md) · **简体中文** · [一键部署](#一键部署-prompt) · [导入格式](docs/imports.md) · [可选接入 Codex](#可选接入-codex)

**还记得那段「事务回滚」的解释，却想不起是在 ChatGPT、Codex 还是笔记里？**

学习资料散在几个应用里时，把选定的 AI 对话和 Markdown 笔记导入知巢，在本机一起搜。点开引文就能核对原话，再把要记的内容做成复习卡。

[![在知巢搜「事务」，同时找到「事务与原子性」笔记和原始消息，右侧可核对引文版本](docs/search-trace.png)](docs/images/knowledge.png)

**一个词，两条结果。** 上面是整理后的知识，下面是原始消息。截图使用合成测试资料和固定模型响应。[打开笔记](docs/images/knowledge.png) · [看复习卡](docs/images/review.png)

点击顶部「EN」可切换主要导航、导入、搜索、原始消息查看和模型设置的界面语言，点击「中文」切回。原始对话与引文保持原样，其他页面和服务提示仍可能为中文。另见[英文部署与模型设置](docs/deployment.en.md)。

<a id="一键部署-prompt"></a>

## 快速开始

发给能在本机运行命令的助手。导入、检索和复习无需模型密钥。

```text
请按 https://github.com/wind127/recallnest 的快速开始，在独立空目录中用 --no-ai 启动本机服务，只载入内置合成示例，搜索「事务」并返回访问地址和命中的 SQLite 原话。
```

### 本地启动

需要 Git、Python 3.10+、[uv](https://docs.astral.sh/uv/)、Node.js 22.12+ 和 npm。首次安装在新目录运行以下命令。已有构建时直接试跑示例，保留个人数据目录。

```sh
git clone https://github.com/wind127/recallnest.git
cd recallnest
npm --prefix web ci
npm --prefix web run build
```

### 用合成示例试跑

先按 `Ctrl+C` 停止正在运行的知巢服务。在仓库根目录运行下方命令，使用仓库旁的独立演示目录。如果 `../recallnest-demo` 已存在，请换一个新目录名。

```sh
uv run --locked recallnest serve --no-ai --data-dir ../recallnest-demo
```

打开[知巢](http://127.0.0.1:8787)，点「载入明确标记的合成示例」，搜索「事务」。打开 SQLite 练习的命中结果，应能看到 **SQLite 事务可以保证一组操作一起完成。** [内置示例](src/recallnest/demo.py)与首图使用的资料不同，这次检索无需模型。

### 需要时再使用个人文件

按 `Ctrl+C` 停止演示。去掉演示目录参数，恢复使用原来的个人目录（`RECALLNEST_DATA_DIR`，默认 `~/.recallnest`）。

```sh
uv run --locked recallnest serve --no-ai
```

在同一地址选「导入对话」，预览并确认要导入的文件。搜一段文件中的原话，点「查看原始消息」核对出处。按 `Ctrl+C` 停止，重启时重跑最后一条命令。

<details>
<summary>处理个人资料时的核对步骤</summary>

1. 打开 <http://127.0.0.1:8787>。已有资料可直接检索。首次使用只导入本人选定的[文件](docs/imports.md)，在「导入对话」预览并确认数量。未指定时提示选择文件，不扫描聊天目录。
2. 搜索已获准资料里的一个短语，点「查看原始消息」核对来源。重启后应能查到同一条记录。交付网址、资料目录和重启命令。按 `Ctrl+C` 停止，下次在安装目录重跑最后一行。
3. `--no-ai` 禁用网页模型调用。如需 AI 整理，只启用获准的 [Codex](#可选接入-codex) 或[独立模型](#模型与数据)之一。沿用设置，缺少模型地址、名称或必需的密钥时才提示在本机补齐。连接助手、发送所选内容或产生费用前须明确授权，密钥不要发到对话中。

</details>

<details>
<summary>继续探索合成示例</summary>

- 在演示工作区搜「事务」，点「查看原始消息」→「查看完整对话」，查看 SQLite 练习里的「失败时应回滚」。
- 打开「复习」，试答「每天计划复习多久？」，到「我的记忆」核对引用，再决定是否确认这条学习偏好。

</details>

## 可选接入 Codex

要让 Codex 生成知识、复习卡和记忆候选，在仓库根目录另开终端。先查阅[接入说明](docs/codex.md)，再运行安装命令。

```sh
uv run --locked python scripts/install_codex.py
```

接入需要 Codex CLI。脚本会安装用户级 `$recallnest` 技能并注册仅本地读写的 MCP。重启 Codex 后输入「用 $recallnest 整理待处理会话」。整理使用现有的 Codex 账号和额度，无需额外 API Key，安装脚本不会复制登录令牌。关闭 Codex 后，持续采集只负责归档。

开发界面使用 `web/` 下的 `npm run dev`，API 使用上述启动命令。Vite 将 `/api` 转发到本地服务。

## 核对搜索命中和记忆来源

在全局搜索中输入短语，展开结果下方的命中原因，查看文字分、可选的语义分及引用状态。全角字符和连续空白会归一化，摘录保留原文。长消息的证据卡也会围绕命中位置截取原文，最多显示 500 个字符。可点「查看原始消息」阅读上下文。全部证据过期时排序分乘以 0.65，仍可打开查看。文字检索无需模型，语义分只在已有相应配置和可用向量时参与。分数不能证明内容属实。

在「我的记忆」勾选「只看待确认、引用过期或已到期的记忆」，对照同项目、同类别、同名主题的生效记忆，再选择确认、拒绝或使其过期。系统不会根据同名主题自动合并记忆。

[查看搜索结果如何解释命中原因](docs/search-trace.png)

## 四个使用场景

- **整理历史**：导入 ChatGPT 导出 JSON/ZIP、Codex JSONL、统一 JSON 或 Markdown。保留原文、会话分支和消息版本，重复导入按稳定 ID 去重。
- **持续积累**：应用内对话自动归档并排队整理；显式配置的 Codex 目录支持持续采集；其他工具可以通过 REST/MCP 提交资料。
- **查阅与复习**：按来源、项目、标签、类型和日期查找，收藏知识，跳回原文证据，使用到期复习卡片。
- **逐步了解你**：把偏好、背景、目标、状态与约束整理为记忆候选。你确认、纠正或替代后，AI 在后续回答中使用相关有效记忆，并展示上下文来源。

[查看复习完成与调度界面](docs/images/review.png) · [导入说明](docs/imports.md) · [记忆与复习](docs/memory-and-review.md) · [模型设置](docs/models.md)

## 模型与数据

上述 Codex 模式不需要配置模型；`--no-ai` 禁用网页服务的模型调用和后台模型整理。可选的独立模型方式使用不带 `--no-ai` 的 `recallnest serve`，单独配置下述接口，不与 Codex 整理同时运行。Codex 额度仍受当前账号限制；若 Codex 本身使用 API Key，则沿用其原有计费方式。

在界面的模型设置中填写兼容接口的 base URL、聊天模型和可选密钥。嵌入模型可选，用于增加语义检索。也可以使用 `.env.example` 中列出的环境变量；复制文件本身不会自动加载它，需要由运行环境传入。

base URL 通常以 `/v1` 结尾，例如适配的本地服务 `http://127.0.0.1:11434/v1`。接口需要支持聊天补全；模型整理需要返回指定的 JSON 结构。远程模型会收到所处理的会话文本与选中的上下文，使用哪家供应商由你配置。

默认数据目录为 `~/.recallnest`，可用 `RECALLNEST_DATA_DIR` 指定。密钥属于服务端连接配置，不出现在公开 API 响应或归档导出中。你写在会话原文中的敏感内容仍属于归档内容，分享导出前应自行核对。

## 先试一次完整流程

导入文件并确认预览，进入会话核对原文。在 Codex 中输入「用 $recallnest 整理待处理会话」，查看生成的知识、卡片和记忆候选；打开引用确认来源，确认一条准确的记忆，再在 Codex 中继续对话。进入网页复习，揭示答案并反馈掌握程度。

任务失败保留原文。Codex 整理分批校验并持久化进度，重复提交不重复写入，后续继续处理新增或被编辑的消息版本。

## 持续采集与工具接入

在 Windows 上，可以先预览自己明确指定的 Codex 日志目录，再启动持续采集。以下路径为示意，请换成你的日志目录与私有数据目录：

```powershell
$logFolder = Read-Host '已授权采集的日志目录'
$archive = Read-Host '仓库外的私有数据目录'
uv run --locked recallnest capture preview --root $logFolder --data-dir $archive
uv run --locked recallnest capture start --root $logFolder --data-dir $archive
uv run --locked recallnest capture status --data-dir $archive
uv run --locked recallnest capture stop --data-dir $archive
```

采集器在后台运行，保留原始记录和版本；重复扫描不重复创建消息。临时不可读或正在改写的日志会报告错误，并在后续扫描中重试。Codex 模式由技能整理待处理资料；独立模型的自动整理才需要同时运行配置模型的 `recallnest serve`。采集、MCP 和网页应使用同一个数据目录。

MCP 提供七个 stdio 工具：`search`、`fetch`、`context`、`submit`、`remember`，以及供 Codex 整理回写的 `prepare_consolidation`、`complete_consolidation`。读取个人上下文只返回有效的已确认记忆，个人记忆先成为候选。[接入文档](docs/integrations.md) 包含工具契约和通用配置。

也可以离线导入和导出：

```sh
uv run --locked recallnest import examples/conversations.json
uv run --locked recallnest export --output recallnest-export.json
uv run --locked recallnest export --format markdown --output recallnest-export.md
```

## 只把选中的发言交给 SelfDiff

想确保导出和预览完全一致，可在预览后复制 `selection_sha256`，在导出命令末尾加 `--expect-sha256 <复制的64位值>`。顺序或内容改变时会在创建文件前停止。SelfDiff 的 CLI 导入也能核对这个值。改文件名不影响它，重新排版 JSON 会改变它。

需要跨工具核对时，将预览命令的输出用 `| Out-File -Encoding utf8 -NoClobber (Join-Path $archive 'selection-index.json')` 保存到新文件。索引仅含会话和消息编号、UTC 时间、版本、条数、写入标记和文件指纹，仍应保存在私有目录。它可交给 codex-memory-kit 的 `preview-selfdiff --index` 核查来源。

使用本地新版源码。在会话原文中，展开每条本人发言的“消息标识与原始记录”，复制“SelfDiff 选取参数”。只在有时间的当前版本上显示。请使用自己的消息编号替换下方示例，并选择仓库外的私有目录。

```powershell
$archive = Read-Host '仓库外的私有数据目录'
$first = 'd246344b-b6e8-411c-8001-5d4de9c4042d@1'
$second = '322b4535-95fd-4a9a-ab7d-60e1910b713a@2'
python -m recallnest export-selfdiff --data-dir $archive --message $first --message $second
python -m recallnest export-selfdiff --data-dir $archive --message $first --message $second --output (Join-Path $archive 'selection.json')
```

第一步只在终端显示编号、版本、时间和去重数量。第二步新建明文文件，已有同名文件会被拒绝。每次可给 1–50 个 `--message 内部消息ID@版本` 参数。每条最多 20,000 字符，时间沿用档案记录的 UTC 时间。旧版本、缺失编号、助手消息、无日期或空白消息会令整批失败。

文件格式为 `recallnest.selection.v1`，只含选中的完整用户发言、角色、时间、版本及内部会话和消息编号。不会附带邻近消息、标题、历史版本、原始记录和模型配置。发言本身可能含有粘贴的隐私信息，导出前请核对。进入 SelfDiff 的“会话资料”，选择“RecallNest 手选摘录 JSON”，预览后再确认。

## 边界

- ChatGPT 首版使用导出文件和主动提交接口。没有实现网页外的自动监听或浏览器扩展。
- “越来越了解”通过记忆检索与上下文实现，不涉及模型权重训练。
- 个人记忆候选不自动成为事实，用户提问和助手推断不应当形成已确认的个人背景。
- 图片、音频和工具记录保存在原始来源元数据中；不下载或识别被引用的媒体文件。
- 完整 JSON 导出包含原文、版本、证据和历史；Markdown 适合阅读。首版没有完整归档恢复接口，需要迁移时备份数据目录。
- 默认监听回环地址，面向本地单用户。没有面向公网的账户与认证系统。

## 开发与参考

[部署](docs/deployment.md) · [CLI / MCP](docs/integrations.md) · [API](docs/api-contract.md) · [离线评测与复跑方法](evals/QUALITY.md)

```sh
uv run pytest -q
cd web
npm test -- --run
npm run build
```

[贡献指南](CONTRIBUTING.md) · [安全说明](SECURITY.md) · [验证记录](docs/verification.md) · [设计参考](docs/design-references.md) · [已批准设计](docs/superpowers/specs/2026-10-14-recallnest-design.md)

本项目参考 Mem0、Khoj、Basic Memory 和 Open WebUI 的产品思路，独立实现。采用 [MIT License](LICENSE)。

[![本地优先](https://img.shields.io/badge/privacy-local--first-007f72?style=flat-square)](#边界) [![Python + MCP](https://img.shields.io/badge/stack-Python%203.10%2B%20%7C%20MCP-3265bc?style=flat-square)](#本地启动) [![MIT](https://img.shields.io/badge/license-MIT-536579?style=flat-square)](LICENSE) [![CI](https://github.com/wind127/recallnest/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/recallnest/actions/workflows/ci.yml)
