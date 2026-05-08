#!/usr/bin/env node

const { runDoubao } = require("../scripts/run");

runDoubao().catch((error) => {
  console.error("Failed to start doubao:", error.message);
  process.exit(1);
});
