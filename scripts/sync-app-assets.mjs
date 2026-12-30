#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const syncSharedPath = path.join(__dirname, "sync-shared.mjs");
const res = spawnSync(process.execPath, [syncSharedPath, ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exit(res.status ?? 1);
