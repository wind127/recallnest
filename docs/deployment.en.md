# Run RecallNest locally

**English** · [简体中文](deployment.md)

## Start without a model

Use Git, Python 3.10+, uv, Node.js 22.12+ and npm. For an existing checkout, start in its root and skip the first two commands.

```sh
git clone https://github.com/wind127/recallnest.git
cd recallnest
npm --prefix web ci
npm --prefix web run build
uv run --locked recallnest serve --no-ai
```

Open [the local workspace](http://127.0.0.1:8787) and select **EN**. Choose **Import**, select an export or Markdown file you intend to archive and give the source a consistent label. Check the counts and warnings in **Preview file** before choosing **Confirm import**. Search for a distinctive phrase and select **View original message**. Check the wording, source and version. When an older version is quoted, use the version selector to compare it with the latest text.

Stop with `Ctrl+C`. The last command starts the same archive again. The web server disables its own model calls in this mode. [Codex integration](../README.md#optional-codex-integration) uses your existing Codex allowance separately.

## Optional model setup

Model use may send private conversation text to your provider and incur charges. Enable it only for approved material. Stop the server, then run the following from the project root.

```sh
uv run --locked recallnest serve
```

1. Open **Model settings**. Enter the provider's full **Base URL**, usually ending in `/v1`, and its exact **Chat model** name. The service appends `/chat/completions`. The provider must support structured JSON responses for organization tasks.
2. Enter the API key locally only if required. A blank field keeps the existing key. **Clear saved key** removes it. The local `provider-settings.json` file stores the key without encryption.
3. Choose **Save settings**, then **Test saved connection**. Testing sends a short model request. **Connection verified** confirms that request succeeded. After a change or restart, test again.
4. For semantic search, optionally set an embedding model and choose **Rebuild index** after changing the model or sources. Text search remains available if indexing fails.

## Docker Compose

For a separate standalone service, run `docker compose up --build -d` from the checkout and open the same local address. The port is bound to loopback. The container uses the `recallnest-data` volume and does not share the host Codex integration automatically. To reach a model on the host, use a reachable host address such as `http://host.docker.internal:11434/v1` when supported. Inside the container, `127.0.0.1` points to the container itself.

Set only the variables you intend to manage in the local `.env` file. Explicit values override saved settings on startup, including empty strings. After editing the file, run `docker compose up -d --force-recreate`. For routine stops and restarts, use `docker compose stop` and `docker compose start`.

## Keep a private backup

Stop the service before backing up the entire data directory (`RECALLNEST_DATA_DIR` or `~/.recallnest`) or Docker volume. Include the SQLite side files and keep connection settings private. JSON and Markdown exports are useful for reading and archiving, but restoring a running workspace requires a full backup. Keep this single-user service local.
