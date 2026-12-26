// Build and verify a candidate in an isolated ignored directory; never publishes.
import assert from "node:assert/strict";
import { readFileSync,writeFileSync,mkdirSync,mkdtempSync,cpSync,copyFileSync,readdirSync,existsSync } from "node:fs";
import { resolve,join,dirname,relative,sep } from "node:path";
import { execFileSync,spawnSync } from "node:child_process";
import { checkAnchors,checkSize,sha256,inventory,checkInventory,engineVersions } from "./package_checks.mjs";
const [kind,...flags]=process.argv.slice(2), development=flags.includes("--development");
assert.ok(["extension","npm"].includes(kind) && flags.every(f=>["--development","--offline-lab"].includes(f)),"usage: node scripts/package.mjs extension|npm [--development] [--offline-lab]");
const offlineLab=!development || flags.includes("--offline-lab");
const root=resolve("."), win=process.platform==="win32";
const run=(cmd,args=[],cwd=root)=>execFileSync(cmd,args,{cwd,encoding:"utf8",stdio:["ignore","pipe","inherit"]}).trim();
const node=(script,...args)=>console.log(run(process.execPath,[script,...args]));
const version=JSON.parse(readFileSync("extension/manifest.json","utf8")).version;
const engine=engineVersions(readFileSync("Cargo.lock","utf8"));
assert.equal(engine.wrapper,version);
assert.equal(readFileSync("extension/lib/engine.js","utf8").match(/c2pa_version: "([^"]+)"/)?.[1],engine.c2pa,"receipt SDK differs from locked SDK");
assert.equal(readFileSync("Cargo.toml","utf8").match(/^version = "([^"]+)"/m)?.[1],version,"Cargo/extension version mismatch");
const commit=run("git",["rev-parse","HEAD"]), dirty=!!run("git",["status","--porcelain"]);
assert.ok(development || !dirty,"non-development candidate requires a committed clean checkout");
const anchors=checkAnchors(readFileSync("extension/trust/anchors.pem","utf8"),development);
mkdirSync("target",{recursive:true}); mkdirSync("dist",{recursive:true});
const stage=mkdtempSync(join(root,"target","package-")), pkg=join(stage,"wasm"), bundle=kind==="extension"?join(stage,"extension"):pkg;
console.log(run("wasm-pack",["build","crates/provenance-wasm","--target","web","--out-dir",pkg,"--locked"]));
let optimization="wasm-pack release profile; no separate wasm-opt";
const opt=spawnSync("wasm-opt",["--version"],{encoding:"utf8"});
if(!opt.error && opt.status===0) {
  const help=run("wasm-opt",["--help"]), output=join(pkg,"optimized.wasm");
  run("wasm-opt",[join(pkg,"provenance_wasm_bg.wasm"),"-Os","--enable-bulk-memory",...(help.includes("bulk-memory-opt")?["--enable-bulk-memory-opt"]:[]),"--enable-sign-ext","--enable-mutable-globals","--enable-nontrapping-float-to-int","--enable-reference-types","-o",output]);
  assert.ok(existsSync(output) && readFileSync(output).length,"wasm-opt produced no output");
  copyFileSync(output,join(pkg,"provenance_wasm_bg.wasm")); optimization=opt.stdout.trim();
}
const wasm=checkSize(readFileSync(join(pkg,"provenance_wasm_bg.wasm")));
const p=JSON.parse(readFileSync(join(pkg,"package.json"),"utf8")); assert.equal(p.version,version,"npm version mismatch");
if(kind==="extension") {
  for(const name of inventory(kind)) {
    if (name.startsWith("LICENSE-") || name==="build-evidence.json") continue;
    const source=name.startsWith("pkg/")?join(pkg,name.slice(4)):join("extension",name);
    mkdirSync(dirname(join(bundle,name)),{recursive:true});
    copyFileSync(source,join(bundle,name));
  }
} else {
  p.name="@provenance-lens/verify-wasm";
  p.description="Honest C2PA provenance verdicts in WebAssembly. No provenance data does NOT mean authentic.";
  p.keywords=["c2pa","content-credentials","provenance","wasm","verification"];
  p.files=[...new Set([...p.files,"provenance_wasm_bg.wasm.d.ts","LICENSE-MIT","LICENSE-APACHE","build-evidence.json"])];
  writeFileSync(join(pkg,"package.json"),JSON.stringify(p,null,2)+"\n");
}
for(const license of ["LICENSE-MIT","LICENSE-APACHE"]) copyFileSync(license,join(bundle,license));
const evidence={format_version:1,kind,version,development,source_commit:commit,source_dirty:dirty,lock_sha256:sha256(readFileSync("Cargo.lock")),
  toolchain:run("rustc",["--version"]),wasm_pack:run("wasm-pack",["--version"]),node:process.version,optimization,
  engine,wasm,anchors:kind==="extension"?anchors:null,model:null,features:"standalone-wasm; no pixel detector; no registry client",approval:"candidate only; merge, trust freshness and release approval are separate"};
writeFileSync(join(bundle,"build-evidence.json"),JSON.stringify(evidence,null,2)+"\n");
// A failed candidate (including a failed browser run) stays under target, never dist.
const out=join(stage,"output");
mkdirSync(out);
let archive, extracted=join(stage,"extracted"); mkdirSync(extracted);
if(kind==="extension") {
  archive=join(out,`provenance-lens-${version}.zip`);
  if(win) { const tar=join(process.env.SystemRoot,"System32","tar.exe"); run(tar,["-a","-cf",archive,"."],bundle); run(tar,["-xf",archive,"-C",extracted]); }
  else { run("zip",["-qr",archive,"."],bundle); run("unzip",["-q",archive,"-d",extracted]); }
} else {
  const args=["pack","--ignore-scripts","--json","--pack-destination",out];
  const packed=win?run(process.execPath,[join(dirname(process.execPath),"node_modules/npm/bin/npm-cli.js"),...args],pkg):run("npm",args,pkg);
  archive=join(out,JSON.parse(packed)[0].filename);
  run(win?join(process.env.SystemRoot,"System32","tar.exe"):"tar",["-xf",archive,"-C",extracted]); extracted=join(extracted,"package");
}
const hashes=dir=>Object.fromEntries(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>!e.isDirectory()).map(e=>{
  assert.ok(e.isFile(),"unexpected non-regular file: "+e.name);
  const path=join(e.parentPath,e.name);return [relative(dir,path).split(sep).join("/"),sha256(readFileSync(path))];
}).sort(([a],[b])=>a.localeCompare(b)));
const contents=hashes(extracted);
checkInventory(kind,Object.keys(contents));
for(const file of inventory(kind)) assert.equal(contents[file],sha256(readFileSync(join(bundle,file))),`archive changed or omitted ${file}`);
if(kind==="extension") {
  assert.equal(contents["trust/anchors.pem"],anchors.sha256);
  assert.equal(contents["pkg/provenance_wasm_bg.wasm"],wasm.sha256);
} else {
  assert.equal(contents["provenance_wasm_bg.wasm"],wasm.sha256);
  node("scripts/npm_consumer_test.mjs",archive,...(offlineLab?["--require-types"]:[]));
}
node("scripts/wasm_smoke.mjs",kind==="extension"?join(extracted,"pkg"):extracted);
writeFileSync(join(out,"artifact-evidence.json"),JSON.stringify({...evidence,artifact:{file:relative(out,archive),bytes:readFileSync(archive).length,sha256:sha256(readFileSync(archive))},contents},null,2)+"\n");
if(offlineLab) {
  if(kind==="extension") {
    for (const test of ["scan_browser","inspect_browser","extension_worker"])
      node("scripts/"+test+"_test.mjs",join(extracted,"pkg"),extracted);
    node("scripts/fixture_browser_test.mjs",extracted);
  }
  node("scripts/offline-lab/build.mjs",extracted,out);
  node("scripts/offline-lab/test.mjs",out);
}
const destination=mkdtempSync(join(root,"dist",`${development?"development-":"candidate-"}${kind}-${version}-${commit.slice(0,8)}-`));
cpSync(out,destination,{recursive:true});
assert.deepEqual(hashes(destination),hashes(out),"output differs from tested package");
console.log(`Prepared ${join(destination,relative(out,archive))}\nSHA-256: ${sha256(readFileSync(archive))}\nExtracted smoke directory (disposable): ${extracted}\nNo publication performed.`);
if(kind==="extension") console.log("Extract the ZIP to a stable versioned folder outside target and build caches before loading unpacked. Keep the previous folder for rollback.");
if(offlineLab) console.log("Offline lab:",join(destination,"offline-lab","START.html"));
