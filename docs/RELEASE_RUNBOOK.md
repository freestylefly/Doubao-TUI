# Doubao TUI Release Runbook

This runbook is the source of truth for shipping Rust crates, GitHub release assets,
and the `doubao-tui` npm wrapper.

Current packaging note:
- `doubao-tui` is the live runtime and TUI package shipped to users today.
- `doubao-tui-core` is a supporting workspace crate for the extraction/parity effort, not a replacement for the shipping runtime.

## Canonical Publish Targets

- End-user crates:
  - `doubao-tui`
  - `doubao-tui-cli`
- Supporting crates published from this workspace:
  - `doubao-secrets`
  - `doubao-config`
  - `doubao-protocol`
  - `doubao-state`
  - `doubao-agent`
  - `doubao-execpolicy`
  - `doubao-hooks`
  - `doubao-mcp`
  - `doubao-tools`
  - `doubao-core`
  - `doubao-app-server`
  - `doubao-tui-core`
- `doubao-cli` on crates.io is an unrelated crate and is not part of this release flow.

## Version Coordination

- Rust crates inherit the shared workspace version from [Cargo.toml](../Cargo.toml).
- Internal path dependency versions should match the shared workspace version; stale older pins are release blockers once the workspace version moves.
- The npm wrapper version lives in [npm/doubao-tui/package.json](../npm/doubao-tui/package.json).
- `doubaoBinaryVersion` controls which GitHub release binaries the npm wrapper downloads.
- Packaging-only npm releases are allowed:
  - bump the npm package version
  - leave `doubaoBinaryVersion` pinned to the previously released Rust binaries
  - rerun `npm pack` smoke checks before `npm publish`

## Preflight

Run these from the repository root before cutting a tag:

```bash
./scripts/release/check-versions.sh   # version drift between workspace, npm, lockfile
cargo fmt --all -- --check
cargo check --workspace --all-targets --locked
cargo clippy --workspace --all-targets --all-features --locked -- -D warnings
cargo test --workspace --all-features --locked
cargo publish --dry-run --locked --allow-dirty -p doubao-tui
./scripts/release/publish-crates.sh dry-run
```

`check-versions.sh` also runs in CI on every push/PR (the `versions` job in
`.github/workflows/ci.yml`), so drift between `Cargo.toml`, the per-crate
manifests, `npm/doubao-tui/package.json`, and `Cargo.lock` is caught before
release time rather than at it.

`publish-crates.sh dry-run` performs a full `cargo publish --dry-run` for crates
without unpublished workspace dependencies and a packaging preflight for dependent
workspace crates. That avoids false negatives from crates.io not yet containing the
new workspace version while still validating package contents before publish.

For npm wrapper verification, build the two shipped binaries and run the
cross-platform smoke harness. This packs the npm wrapper, installs it into a
clean temporary project, serves local release assets over HTTP, and checks both
the dispatcher-to-TUI path (`doubao doctor --help`) and the direct TUI
entrypoint (`doubao-tui --help`).

```bash
cargo build --release --locked -p doubao-tui-cli -p doubao-tui
node scripts/release/npm-wrapper-smoke.js
```

Set `DOUBAO_TUI_KEEP_SMOKE_DIR=1` to keep the temporary pack/install
directory for inspection.

To exercise `npm run release:check` locally as well, regenerate the local asset
directory with a full asset matrix fixture before starting the server:

```bash
DOUBAO_TUI_PREPARE_ALL_ASSETS=1 node scripts/release/prepare-local-release-assets.js
cd npm/doubao-tui
DOUBAO_TUI_VERSION=X.Y.Z DOUBAO_TUI_RELEASE_BASE_URL=http://127.0.0.1:8123/ npm run release:check
```

Set `DOUBAO_TUI_VERSION` to the npm package version you are verifying for that local run.

The CI workflow runs the same tarball install + delegated-entrypoint smoke test
on Linux, macOS, and Windows.

After publishing, prove the release is visible in both registries:

```bash
./scripts/release/check-published.sh X.Y.Z
```

Do not mark a Rust release complete until that command sees `doubao-tui@X.Y.Z`
on npm and every `doubao-*` crate at `X.Y.Z` on crates.io. For a rare
npm packaging-only release, run with `--allow-npm-binary-mismatch` and keep the
release notes explicit that no new Rust binary version shipped.

## Rust Crates Release

Crate publishing to crates.io is **manual** — there is no automated
`crates-publish` GitHub workflow. Operators run the helpers in
`scripts/release/` from a developer workstation that has `cargo login`
configured.

1. Update the workspace version in [Cargo.toml](../Cargo.toml).
2. Run `./scripts/release/check-versions.sh` and
   `./scripts/release/publish-crates.sh dry-run` locally; both must be clean.
3. Tag the release as `vX.Y.Z` (typically by pushing the version bump to
   `main` and letting `auto-tag.yml` create the tag — see the npm wrapper
   release section below for the `RELEASE_TAG_PAT` requirement).
4. Publish crates in this order with `./scripts/release/publish-crates.sh publish`:
   - `doubao-secrets`
   - `doubao-config`
   - `doubao-protocol`
   - `doubao-state`
   - `doubao-agent`
   - `doubao-execpolicy`
   - `doubao-hooks`
   - `doubao-mcp`
   - `doubao-tools`
   - `doubao-core`
   - `doubao-app-server`
   - `doubao-tui-core`
   - `doubao-tui-cli`
   - `doubao-tui`
5. Wait for each published crate version to appear on crates.io before publishing dependents.

The publish helper is idempotent for reruns: already-published crate versions are skipped.

## GitHub Release Assets

`.github/workflows/publish.yml` builds these binaries:

- `doubao-linux-x64`
- `doubao-linux-arm64`
- `doubao-macos-x64`
- `doubao-macos-arm64`
- `doubao-windows-x64.exe`
- `doubao-tui-linux-x64`
- `doubao-tui-linux-arm64`
- `doubao-tui-macos-x64`
- `doubao-tui-macos-arm64`
- `doubao-tui-windows-x64.exe`

The release job also uploads `doubao-artifacts-sha256.txt`. The npm installer and
release verification script both depend on that checksum manifest.

## npm Wrapper Release

`publish.yml` contains the npm Trusted Publishing job, but it is gated behind
the repository variable `NPM_TRUSTED_PUBLISHING_ENABLED=true`. Keep that
variable unset for the first release, publish the package once from a logged-in
developer machine to claim the package name, then add the Trusted Publisher in
npm and enable the repository variable for later tags.

### Steps

1. Set the npm package version in [npm/doubao-tui/package.json](../npm/doubao-tui/package.json) to match the workspace `Cargo.toml`. CI's version-drift guard will catch mismatches before tag.
2. Set `doubaoBinaryVersion` to the GitHub release tag that should supply binaries.
3. Push the version bump to `main`. `auto-tag.yml` creates the matching `vX.Y.Z` tag, and `publish.yml` builds the binary matrix and publishes the GitHub Release.
4. **Wait for the GitHub Release to finalize** with all ten binaries plus `doubao-artifacts-sha256.txt`. The npm `prepublishOnly` hook (`scripts/verify-release-assets.js`) requires every asset to be present.
5. For the first release only, publish the npm wrapper manually:

```bash
cd npm/doubao-tui
npm publish --access public
```

6. In npm, configure Trusted Publishing for package `doubao-tui`:
   - GitHub user/org: `freestylefly`
   - Repository: `Doubao-TUI`
   - Workflow filename: `publish.yml`
7. Set the GitHub repository variable `NPM_TRUSTED_PUBLISHING_ENABLED=true`.
   Future `v*` tags will publish npm automatically after the GitHub Release
   assets pass verification.

### Trusted Publishing requirements

- The workflow uses `id-token: write`, Node 24, and `npm@latest`.
- `npm/doubao-tui/package.json` must keep its repository URL on
  `https://github.com/freestylefly/Doubao-TUI.git`; npm matches this metadata
  to the trusted GitHub workflow.
- The npm job checks whether `doubao-tui@X.Y.Z` already exists and skips
  publishing on reruns.

## Recovery and Rollback

- Crates publish partially:
  - rerun `./scripts/release/publish-crates.sh publish`
  - already-published crate versions will be skipped
- GitHub assets missing or checksum manifest incomplete:
  - fix `.github/workflows/publish.yml`
  - retag or upload corrected assets before `npm publish`
- npm packaging-only problem:
  - bump only the npm package version
  - keep `doubaoBinaryVersion` on the last known-good Rust release
  - repack and republish the wrapper
- A bad npm publish cannot be overwritten:
  - publish a new npm version with corrected metadata or install logic
