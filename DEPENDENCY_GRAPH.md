# Dependency Graph

## Crate Dependencies (from Cargo.toml)

```
doubao-tui (binary: `doubao-tui`)
  (no workspace deps — monolith source under crates/tui/src/)

doubao-tui-cli (binary: `doubao`)
  <- doubao-agent
  <- doubao-app-server
  <- doubao-config
  <- doubao-execpolicy
  <- doubao-mcp
  <- doubao-state

doubao-app-server
  <- doubao-agent
  <- doubao-config
  <- doubao-core
  <- doubao-execpolicy
  <- doubao-hooks
  <- doubao-mcp
  <- doubao-protocol
  <- doubao-state
  <- doubao-tools

doubao-core (agent loop)
  <- doubao-agent
  <- doubao-config
  <- doubao-execpolicy
  <- doubao-hooks
  <- doubao-mcp
  <- doubao-protocol
  <- doubao-state
  <- doubao-tools

doubao-tools      <- doubao-protocol
doubao-mcp        <- doubao-protocol
doubao-hooks      <- doubao-protocol
doubao-execpolicy <- doubao-protocol
doubao-agent      <- doubao-config

doubao-config     (leaf — no internal deps)
doubao-protocol   (leaf — no internal deps)
doubao-state      (leaf — no internal deps)
doubao-tui-core   (leaf — no internal deps)
```

Note: `doubao-tui` has zero workspace deps because it still compiles the
monolith source tree (`crates/tui/src/main.rs`). The crate split is
structural — source migration into individual workspace crates is
incremental.

## Build Order (bottom-up)

```
Layer 0 (leaves):  doubao-protocol, doubao-config, doubao-state, doubao-tui-core
Layer 1:           doubao-tools, doubao-mcp, doubao-hooks, doubao-execpolicy
Layer 2:           doubao-agent
Layer 3:           doubao-core
Layer 4:           doubao-app-server, doubao-tui
Layer 5:           doubao-tui-cli
```

