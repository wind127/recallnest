# RecallNest · 知巢

**English** · [简体中文](README.zh-CN.md) · [Quick start](#one-click-setup-prompt) · [Supported files](docs/imports.md) · [Connect Codex](#optional-codex-integration)

**You remember the explanation of a database rollback. Was it in ChatGPT, Codex or your notes?**

If you study across several apps, search imported chats and Markdown notes together on your computer. RecallNest links each saved quote to its source, so you can check the wording before making a review card.

[![Searching for 事务 finds a note about atomicity and its original message, with a versioned source quote beside each result](docs/search-trace.png)](docs/images/knowledge.png)

**One query, two results.** The structured note appears above the original message. Screenshots use synthetic conversations and fixed test responses. [Open the note](docs/images/knowledge.png) · [See the review schedule](docs/images/review.png)

<a id="one-click-setup-prompt"></a>

## Quick start

Paste into an assistant with local terminal access. Import, search and review work without an API key.

```text
Follow the Quick start at https://github.com/wind127/recallnest with --no-ai in a separate empty data folder, load only the built-in synthetic samples, search for 事务 and return the local URL and the matching SQLite message.
```

### Run locally

Requires Git, Python 3.10+, [uv](https://docs.astral.sh/uv/), Node.js 22.12+ and npm. Run these installation commands once in a new directory. If you already have a build, skip to the demo and keep your personal data folder intact.

```sh
git clone https://github.com/wind127/recallnest.git
cd recallnest
npm --prefix web ci
npm --prefix web run build
```

### Try the synthetic samples

Stop any running RecallNest service with `Ctrl+C`. From the repository root, start a separate demo beside the repository. If `../recallnest-demo` already exists, choose a new folder name.

```sh
uv run --locked recallnest serve --no-ai --data-dir ../recallnest-demo
```

Open [RecallNest](http://127.0.0.1:8787), choose **EN** and click **Load synthetic samples**. Search for `事务` (transaction). Open the SQLite practice result and check for **SQLite 事务可以保证一组操作一起完成。** The [built-in samples](src/recallnest/demo.py) differ from the screenshot. This search works without a model.

### Use your own files later

Stop the demo with `Ctrl+C`. To return to your private data folder (`RECALLNEST_DATA_DIR`, otherwise `~/.recallnest`), run the following command without the demo path.

```sh
uv run --locked recallnest serve --no-ai
```

At the same address choose **Import** → **Preview file** → **Confirm import** for a file you selected. Search for a phrase from that file and choose **View original message** to check the quote. To stop, press `Ctrl+C`. Restart with the last command.

The language switch covers the main navigation, import, search, source viewer and model settings. Some other pages and server messages remain in Chinese. It never translates your conversations or quotes. See [Deployment and optional model setup](docs/deployment.en.md).

<details>
<summary>For assistants handling private archives</summary>

1. Open <http://127.0.0.1:8787>. Search an existing archive or choose **导入对话** to preview and confirm a [selected file](docs/imports.md). Skip history scans; ask if no source file was provided.
2. Search for a phrase in the approved material, choose **查看原始消息** to inspect the source, and verify it persists after restart. Stop with `Ctrl+C` and rerun the last line.
3. `--no-ai` disables model calls from the web server. For AI organization, enable either [Codex](#optional-codex-integration) or a [standalone provider](#models-and-storage) only with explicit approval; enter secrets locally outside chat.

</details>

<details>
<summary>Explore more of the synthetic demo</summary>

In the demo, open the full SQLite conversation to find `失败时应回滚` (roll back on failure). Open **复习** for the daily study time card or check **我的记忆** to verify citations before confirming a preference.

</details>

## Optional Codex integration

To have Codex organize material using your existing account and allowance, read the [setup guide](docs/codex.md), then run in a second terminal at the repository root:

```sh
uv run --locked python scripts/install_codex.py
```

Installs the user-level `$recallnest` skill and registers a local-only MCP server. Restart Codex and ask it to organize your authorized backlog with `$recallnest`.

## What it does

- **Archive history** — imports ChatGPT JSON/ZIP exports, Codex JSONL, normalized JSON and Markdown while preserving branches, raw records and message versions with stable-ID deduplication.
- **Inspect search provenance** — expands match reasons (lexical score, optional semantic score and citation freshness; stale-only hits receive a `0.65×` rank weight while remaining inspectable) and links back to up to 500 characters around the matched source text.
- **Review and confirm** — builds scheduled review cards and memory candidates (preferences, background, goals, state and constraints) that stay unconfirmed until you approve, edit, reject or expire them.
- **Continuous capture and MCP** — archives an explicitly configured Codex log folder and exposes seven stdio MCP tools (`search`, `fetch`, `context`, `submit`, `remember`, `prepare_consolidation`, `complete_consolidation`).

## Models and storage

Codex mode needs no provider setup (`--no-ai` disables direct model calls). Standalone provider mode runs `recallnest serve` without `--no-ai` and uses any OpenAI-compatible `/v1` endpoint (e.g., `http://127.0.0.1:11434/v1`) plus an optional embedding model. Do not run both consolidation workers simultaneously.

Persistent data defaults to `~/.recallnest` (`RECALLNEST_DATA_DIR`). Provider keys stay server-side and are excluded from API responses and archive exports.

<a id="continuous-capture-and-integrations"></a>

## Continuous capture and offline CLI

Preview an explicit Codex log directory before starting the background watcher:

```sh
uv run --locked recallnest capture preview --root "/path/to/codex-logs" --data-dir "/path/to/private-data"
uv run --locked recallnest capture start --root "/path/to/codex-logs" --data-dir "/path/to/private-data"
uv run --locked recallnest capture status --data-dir "/path/to/private-data"
uv run --locked recallnest capture stop --data-dir "/path/to/private-data"
```

Offline import/export:

```sh
uv run --locked recallnest import examples/conversations.json
uv run --locked recallnest export --output recallnest-export.json
uv run --locked recallnest export --format markdown --output recallnest-export.md
```

## Handpick messages for SelfDiff

Export 1–50 timestamped, current-version user messages (`internal_id@version`) as a `recallnest.selection.v1` file without surrounding messages, assistant replies or model config—optionally guarded by `--expect-sha256` from the preview output:

```powershell
$archive = Read-Host 'Path to your private RecallNest data folder outside the repository'
python -m recallnest export-selfdiff --data-dir $archive --message "<id>@1" --message "<id>@2"
python -m recallnest export-selfdiff --data-dir $archive --message "<id>@1" --message "<id>@2" --output (Join-Path $archive 'selection.json')
```

## Scope

ChatGPT is supported via exports and explicit submissions (no browser extension or automatic web scraping). Memory retrieval supplies context rather than training weights. Questions and assistant guesses never establish user facts. Media references store raw metadata only. Full JSON export preserves provenance and versions; back up the data directory for migration. The server binds loopback by default with no multi-user public auth.

## Development

[Models](docs/deployment.en.md#optional-model-setup) · [CLI / MCP](docs/integrations.md) · [Deployment](docs/deployment.en.md) · [API contract](docs/api-contract.md) · [Offline eval](evals/QUALITY.md)

```sh
uv run pytest -q
cd web && npm test -- --run && npm run build
```

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Verification](docs/verification.md) · [Design references](docs/design-references.md) · [MIT license](LICENSE)

[![Local-first](https://img.shields.io/badge/privacy-local--first-007f72?style=flat-square)](#scope) [![Python + MCP](https://img.shields.io/badge/stack-Python%203.10%2B%20%7C%20MCP-3265bc?style=flat-square)](#run-locally) [![MIT](https://img.shields.io/badge/license-MIT-536579?style=flat-square)](LICENSE) [![CI](https://github.com/wind127/recallnest/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/recallnest/actions/workflows/ci.yml)
