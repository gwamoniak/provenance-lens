// Install only the local tarball. Never run package hooks or contact a registry.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { resolve, join, dirname } from "node:path";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(resolve("target/consumer-"));
writeFileSync(join(dir, "package.json"), '{"private":true,"type":"module"}');
const opts = { cwd: dir, stdio: "inherit" };
const args = ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", "--no-save", resolve(process.argv[2])];
if (process.platform === "win32") {
  execFileSync(process.execPath, [join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), ...args], opts);
} else execFileSync("npm", args, opts);
const pkg = join(dir, "node_modules/@provenance-lens/verify-wasm");
const meta = JSON.parse(readFileSync(join(pkg, "package.json")));
assert.equal(meta.types, "provenance_wasm.d.ts");
const file = join(dir, "consumer.mjs");
writeFileSync(file, `import init, { verify_bytes } from "@provenance-lens/verify-wasm";
/** @param {Uint8Array} wasm @param {Uint8Array} image @returns {Promise<string>} */
export async function inspect(wasm, image) {
  await init({module_or_path: wasm});
  return verify_bytes(image, "image/jpeg", null);
}`);
const { inspect } = await import(pathToFileURL(file));
const report = await inspect(readFileSync(join(pkg, "provenance_wasm_bg.wasm")),
  readFileSync("crates/provenance-core/tests/vectors/plain.jpg"));
assert.equal(JSON.parse(report).verdict, "inconclusive");
const tsc = resolve("target/p4-tools/node_modules/typescript/bin/tsc");
if (existsSync(tsc) || process.argv.includes("--require-types")) {
  assert.ok(existsSync(tsc), "Install TypeScript as described in docs/P4_TESTING.md");
  execFileSync(process.execPath, [tsc, "--allowJs", "--checkJs", "--strict", "--noEmit", "--module", "nodenext", "consumer.mjs"], opts);
  console.log("Fresh npm consumer: JS and TypeScript declarations passed");
} else console.log("Development JS consumer passed. TypeScript NOT RUN (required on candidates).");
