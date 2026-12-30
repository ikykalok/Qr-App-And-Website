#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function readVersionProps() {
  const propsPath = path.join(ROOT, "qr-app", "version.properties");
  const raw = fs.readFileSync(propsPath, "utf8");
  const nameMatch = raw.match(/^VERSION_NAME=(.+)$/m);
  const codeMatch = raw.match(/^VERSION_CODE=(.+)$/m);
  if (!nameMatch || !codeMatch) {
    throw new Error("Missing VERSION_NAME or VERSION_CODE in qr-app/version.properties");
  }
  return {
    versionName: nameMatch[1].trim(),
    versionCode: codeMatch[1].trim(),
  };
}

function extractSection(markdown, versionName) {
  const escaped = versionName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headingRegex = new RegExp(`^##\\s+v?${escaped}\\b.*$`, "m");
  const match = headingRegex.exec(markdown);
  if (!match) return null;

  const start = match.index + match[0].length;
  const rest = markdown.slice(start);
  const nextHeading = /^##\s+v?\d+/m.exec(rest);
  const body = (nextHeading ? rest.slice(0, nextHeading.index) : rest).trim();
  return body || null;
}

function fallbackGitSummary(versionName) {
  try {
    const log = execSync("git log -n 12 --pretty=format:\"- %s (%h)\"", {
      cwd: ROOT,
      encoding: "utf8",
    }).trim();
    return [
      "### What's New & Highlights",
      `- Automated signed release build for **Qr v${versionName}**.`,
      "",
      "### Recent Changes",
      log || "- Maintenance & build updates.",
    ].join("\n");
  } catch {
    return `### What's New & Highlights\n- Automated signed release build for **Qr v${versionName}**.`;
  }
}

function main() {
  const { versionName, versionCode } = readVersionProps();
  const notesPath = path.join(ROOT, "RELEASE_NOTES.md");
  const markdown = fs.existsSync(notesPath) ? fs.readFileSync(notesPath, "utf8") : "";
  const section = extractSection(markdown, versionName) ?? fallbackGitSummary(versionName);

  const outArgIdx = process.argv.indexOf("--out");
  const outPath = outArgIdx !== -1 ? process.argv[outArgIdx + 1] : null;

  const header = `## Qr v${versionName} (Build ${versionCode})\n\n`;
  const finalBody = `${header}${section}\n`;

  if (outPath) {
    fs.writeFileSync(path.resolve(process.cwd(), outPath), finalBody, "utf8");
  } else {
    process.stdout.write(finalBody);
  }
}

main();
