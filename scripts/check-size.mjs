// Fails the build if the JavaScript the home page loads grows past the budget.
// Measures gzip size of every script out/index.html loads in a modern browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const BUDGET_KB = 130;
const outDir = new URL("../out/", import.meta.url).pathname;
const html = readFileSync(join(outDir, "index.html"), "utf8");
// Skip the legacy-browser polyfill (noModule): modern browsers never load it.
const scripts = [
  ...new Set(
    [...html.matchAll(/<script\b[^>]*>/g)]
      .map((match) => match[0])
      .filter((tag) => !/nomodule/i.test(tag))
      .map((tag) => tag.match(/src="([^"]+\.js)"/)?.[1])
      .filter(Boolean),
  ),
];

let totalBytes = 0;
for (const src of scripts) {
  const relative = src.replace(/^\/(tradeoff\/)?/, "");
  totalBytes += gzipSync(readFileSync(join(outDir, relative))).length;
}

const totalKb = totalBytes / 1024;
console.log(`Home page JS: ${totalKb.toFixed(1)} kB gzipped across ${scripts.length} files (budget ${BUDGET_KB} kB).`);

if (totalKb > BUDGET_KB) {
  console.error(`Over budget by ${(totalKb - BUDGET_KB).toFixed(1)} kB.`);
  process.exit(1);
}
