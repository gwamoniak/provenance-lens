import assert from "node:assert/strict";
import {join} from "node:path";
import {pairEvidence} from "./candidate_evidence.mjs";
import {inventory,reviewedAnchors,sha256} from "./package_checks.mjs";

const source="a".repeat(40), lock="b".repeat(64), anchor="c".repeat(64), engineHash="d".repeat(64);
const artifacts={};
const file=Buffer.from("synthetic archive bytes");
for(const kind of ["extension","npm"]) {
  const name=kind==="extension"?"test.zip":"test.tgz";
  const contents=Object.fromEntries(inventory(kind).map(key=>[key,engineHash]));
  if(kind==="extension") contents["trust/anchors.pem"]=anchor;
  artifacts[join(kind,name)]=file;
  artifacts[join(kind,"artifact-evidence.json")]={kind,version:"0.3.0",source_commit:source,
    source_dirty:false,development:false,lock_sha256:lock,wasm:{raw:100,gzip:100,sha256:engineHash},
    anchors:kind==="extension"?{reviewed_content:true,certificate_content_sha256:reviewedAnchors,sha256:anchor}:null,
    contents,artifact:{file:name,bytes:file.length,sha256:sha256(file)}};
  for(const browser of ["chromium","firefox"]) artifacts[join(kind,browser+"-results.json")]={
    browser,browser_version:"test",package_kind:kind,source_commit:source,wasm_sha256:engineHash,
    archive_sha256:sha256(file),anchors_sha256:anchor,rows:Array.from({length:24},(_,i)=>({
      file:"case-"+i,trust:"production",ok:true,expected:"inconclusive",actual:"inconclusive"
    }))
  };
}
const pair=(changes={})=>pairEvidence("extension","npm",source,lock,p=>{
  const v=Object.hasOwn(changes,p)?changes[p]:artifacts[p];
  return Buffer.isBuffer(v)?v:JSON.stringify(v);
});
assert.equal(pair().packages.length,2);
const meta=join("npm","artifact-evidence.json"), report=join("extension","firefox-results.json");
for(const [field,value,reason] of [
  ["source_commit","other",/revision/],["development",true,/development/],["source_dirty",true,/clean source/],
  ["lock_sha256","other",/snapshot/],["wasm",{raw:7_000_001,gzip:100,sha256:engineHash},/budget/]
]) assert.throws(()=>pair({[meta]:{...artifacts[meta],[field]:value}}),reason);
assert.throws(()=>pair({[report]:{...artifacts[report],archive_sha256:"other"}}),/different archive/);
assert.throws(()=>pair({[join("npm","test.tgz")]:Buffer.alloc(file.length)}),/archive digest/);
console.log("Candidate evidence rejects mixed revisions, dirty/dev builds, oversized WASM and mismatched archive or browser evidence.");
