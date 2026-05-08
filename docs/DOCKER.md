# Docker

Docker support is currently a local-build/devcontainer path, not a supported
release channel. The release workflow may try an experimental GHCR publish, but
no public `ghcr.io/hmbown/doubao-tui` image should be treated as available
until this page says so.

## Local quick start

Build the image locally from a checkout:

```bash
docker build -t doubao-tui .
```

Then run it with your existing config directory mounted:

```bash
docker run --rm -it \
  -e DOUBAO_API_KEY="$DOUBAO_API_KEY" \
  -v ~/.doubao:/home/doubao/.doubao \
  doubao-tui
```

Docker Hub publishing is not configured.

## Environment variables

| Variable              | Required | Description                                      |
|-----------------------|----------|--------------------------------------------------|
| `DOUBAO_API_KEY`    | yes      | Doubao API key                                 |
| `DOUBAO_BASE_URL`   | no       | Custom API base URL (e.g. `https://ark.cn-beijing.volces.com/api/v3`) |
| `DOUBAO_NO_COLOR`   | no       | Set to `1` to disable terminal colour output     |

## Volumes

Mount `~/.doubao` to persist sessions, config, skills, memory, and the offline queue
across container restarts:

```bash
-v ~/.doubao:/home/doubao/.doubao
```

Without this mount the container starts fresh each time.

## Non-interactive / pipeline usage

When stdin is not a TTY, `doubao` drops to the dispatcher's one-shot mode
(`doubao -c "…"`). Pipe a prompt on stdin:

```bash
echo "Explain the Cargo.toml in structured English." | \
  docker run --rm -i -e DOUBAO_API_KEY doubao-tui
```

## Building locally

```bash
# Single platform (your host architecture)
docker build -t doubao-tui .

# Multi-platform (requires a builder with emulation)
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 -t doubao-tui .
```

## Devcontainer

The repository includes a [`.devcontainer/devcontainer.json`](../.devcontainer/devcontainer.json)
configuration for VS Code / GitHub Codespaces. It pre-installs the Rust toolchain,
rust-analyzer, and the `doubao` binary. Open the repo in a devcontainer to get a
ready-to-use development environment.

## Release status

Docker image publishing is experimental and non-blocking for releases. The
supported distribution channels are npm, Cargo, Homebrew, GitHub Release
assets, and Scoop's independently maintained main-bucket manifest.
