#!/usr/bin/env node

const { runDoubaoTui } = require("../scripts/run");

runDoubaoTui().catch((error) => {
  console.error("Failed to start doubao-tui:", error.message);
  process.exit(1);
});
