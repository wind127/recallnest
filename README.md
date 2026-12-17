# RecallNest

**Which chat explained how a transaction rolls back?**

[简体中文](README.zh-CN.md) · [One-click setup](#one-click-setup-prompt) · [Run locally](#run-locally) · [Optional Codex integration](#optional-codex-integration) · [Import formats](docs/imports.md)

If you study in ChatGPT, practice in Codex and take notes in Markdown, import all three into RecallNest to search them in one local archive. Open a note, check it against the exact message and turn it into a review card.

[![Searching for 事务 finds a note about atomicity and its original message, with a versioned source quote beside each result](docs/search-trace.png)](docs/images/knowledge.png)

**One query, two results.** The note appears above the original message. Screenshots use synthetic conversations and fixed test responses. [Open the note](docs/images/knowledge.png) · [See the review schedule](docs/images/review.png)

## One-click setup prompt

Paste into an assistant with local terminal access. Import, search and review work without a model key.

```text
Follow “Run locally” in https://github.com/wind127/recallnest README.md. Ask only for missing inputs and verify search on selected files.
```

## Run locally

Use Git, Python 3.10+, [uv](https://docs.astral.sh/uv/), Node.js 22.12+ and npm. Reuse the existing installation and private data folder (`RECALLNEST_DATA_DIR`, otherwise `~/.recallnest`). For a fresh installation, run these commands in a stable location.

```sh
git clone https://github.com/wind127/recallnest.git
cd recallnest
npm --prefix web ci
npm --prefix web run build
uv run --locked recallnest serve --no-ai
```

1. Open <http://127.0.0.1:8787>. Search an existing archive or choose **导入对话** to preview and confirm a [selected file](docs/imports.md). If no source was specified, ask for one. Skip history scans.
2. Search for a phrase in the approved material. Choose **查看原始消息** to check the source. Verify the record remains searchable after restart. Report the URL, storage path and restart command. Stop with `Ctrl+C` and rerun the last line in the same folder.
3. The `--no-ai` flag disables model calls by the web service. For AI organization, use either [Codex](#optional-codex-integration) or a [separate provider](#models-and-storage) with explicit approval. Ask only for missing endpoints, models or required keys. Enter secrets locally, outside chat. Obtain permission before connecting an assistant, sending material or incurring charges.

<details>
<summary>Optional demo in a separate empty folder</summary>

Stop the personal service and run `uv run --locked recallnest serve --no-ai --data-dir ../recallnest-demo`. Pick a different name if that folder exists. At the same URL, select **载入明确标记的合成示例**. The [built-in demo](src/recallnest/demo.py) differs slightly from the screenshot.

- Search for `事务` (transaction). Choose **查看原始消息 → 查看完整对话** to see the SQLite exercise and the reply about rollback.
- Open **复习** for a study question or **我的记忆** to check the source of a suggested preference before confirming it.

</details>

## Optional Codex integration

To have Codex organize material using your existing account and allowance, review the [setup guide](docs/codex.md), then open a second terminal at the repository root.

```sh
uv run --locked python scripts/install_codex.py
```

Setup requires the Codex CLI. It installs the user-level `$recallnest` skill and registers a local-only MCP server. Restart Codex, then ask it to organize the authorized backlog with `$recallnest`. Capture archives text; consolidation runs in Codex, not automatically after Codex closes.

For frontend development, run `npm run dev` inside `web/` alongside the API service. Vite proxies `/api` to the local backend.

## What it does

- Imports ChatGPT JSON/ZIP exports, Codex JSONL, normalized JSON, and Markdown. Preserves branches, raw records, and message versions with stable-ID replay handling.
- Archives in-app chat, captures an explicitly configured Codex directory, and accepts submissions through REST/MCP.
- Provides knowledge search, source citations, project grouping, favorites, and scheduled review cards.
- Builds memory candidates for preferences, background, goals, state, and constraints. You confirm, edit, reject, expire, or supersede them before active confirmed memories inform future answers.

## Models and storage

Codex mode needs no provider configuration: `--no-ai` disables direct model calls and the provider worker. The optional standalone provider mode below uses `recallnest serve` without that flag. Do not run provider and Codex consolidation concurrently. Codex retains its existing account limits and billing; API-key-authenticated Codex retains its API billing.

Configure a compatible base URL, chat model, and optional API key in the settings view. An optional embedding model enables semantic retrieval. `.env.example` lists supported environment variables; copying it does not load those values automatically.

A base URL normally ends in `/v1`, for example an adapted local provider at `http://127.0.0.1:11434/v1`. Consolidation requires the model to return the requested JSON structure. A remote provider receives processed conversation text and selected context.

Persistent data defaults to `~/.recallnest`, configurable with `RECALLNEST_DATA_DIR`. Provider keys remain server-side and are excluded from API responses and archive exports. Secrets you put in source conversation text remain part of that source archive.

## Continuous capture and integrations

Preview an explicit Codex log directory before starting the background watcher. Replace these example paths with your log and private data directories:

```sh
uv run --locked recallnest capture preview --root "/path/to/codex-logs" --data-dir "/path/to/private-data"
uv run --locked recallnest capture start --root "/path/to/codex-logs" --data-dir "/path/to/private-data"
uv run --locked recallnest capture status --data-dir "/path/to/private-data"
uv run --locked recallnest capture stop --data-dir "/path/to/private-data"
```

Capture preserves raw records and versions, deduplicates replayed messages, and retries temporarily unreadable or changing files. Codex organizes the backlog through the skill. Only standalone provider consolidation requires `recallnest serve` with a configured provider. MCP, capture and the UI must share one data directory.

The stdio MCP server exposes seven tools: `search`, `fetch`, `context`, `submit`, `remember`, `prepare_consolidation`, and `complete_consolidation`. The last two accept host-generated knowledge, review cards and memory candidates with version-checked evidence. Context includes only active confirmed memories. See the [integration guide](docs/integrations.md).

Offline import and export are also available:

```sh
uv run --locked recallnest import examples/conversations.json
uv run --locked recallnest export --output recallnest-export.json
uv run --locked recallnest export --format markdown --output recallnest-export.md
```

## Scope

ChatGPT is supported through exports and explicit submissions; automatic web capture and browser extensions are future work. Memory retrieval supplies context rather than training model weights. Questions and assistant guesses do not establish user facts. Referenced media is archived as raw metadata without fetching or interpreting its pixels/audio.

Full JSON export preserves source versions, citations, and entity history; Markdown export is a readable text view. This release has no full archive restore endpoint, so back up the data directory for migration. The service binds loopback by default and has no public multi-user authentication.

## Development

[![CI](https://github.com/wind127/recallnest/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/recallnest/actions/workflows/ci.yml)

[Models](docs/models.md) · [CLI / MCP](docs/integrations.md) · [Deployment](docs/deployment.md) · [API contract](docs/api-contract.md)

```sh
uv run pytest -q
cd web
npm test -- --run
npm run build
```

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Verification](docs/verification.md) · [MIT license](LICENSE)

Product ideas were informed by Mem0, Khoj, Basic Memory, and Open WebUI. RecallNest is an independent implementation; see [design references](docs/design-references.md).
