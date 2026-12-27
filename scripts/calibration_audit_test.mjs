import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { audit,upper95 } from "./calibration_audit.mjs";
assert.ok(upper95(0,2861)>0.001); assert.ok(upper95(0,2800)>0.001); assert.ok(upper95(0,3000)<0.001);
assert.ok(Math.abs(upper95(1,10)-0.3941633024)<1e-9); assert.equal(upper95(10,10),1);
assert.throws(()=>upper95(0,0));
const sample={path:"a",sha256:createHash("sha256").update("a").digest("hex"),source_id:"one",split:"holdout",source:"recorded origin",license:"permission record",clean_basis:"camera original"};
const run=samples=>audit({samples},".",()=>Buffer.from("a"));
assert.equal(run([sample]).holdout_source_groups,1);
assert.throws(()=>run([sample,{...sample,path:"b",split:"calibration"}]));
assert.throws(()=>run([sample,{...sample,path:"b",source_id:"two"}]));
assert.throws(()=>run([{...sample,sha256:"0".repeat(64)}]));
assert.equal(run([sample,{...sample,path:"b"}]).holdout_source_groups,1);
const detector="stable-diffusion-invisible-watermark", bzh="imatag-stable-signature-bzh";
const hash = text => createHash("sha256").update(text).digest("hex");
const model="4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57";
const plan={samples:[{...sample,primary:true},{...sample,path:"b",sha256:hash("b")}],
  run:{id:"run-1",revision:"1".repeat(40),detectors:{[detector]:null,[bzh]:model}}};
const row={detector,source_id:"one",sha256:sample.sha256,observed_sha256:sample.sha256,
  run_id:plan.run.id,revision:plan.run.revision,source_dirty:false,model_sha256:null,observed_model_sha256:null,outcome:"negative",reason:null};
const check = (results, samples=plan.samples, read = file=>Buffer.from(file.slice(-1))) =>
  audit({...plan,samples,results},".",read);
const report=check([row]);
assert.equal(report.detectors[0].completed,1);
assert.equal(report.detectors[0].negatives,1);
assert.equal(report.detectors[0].total,1);
assert.equal(report.detectors[0].coverage,1);
assert.equal(report.detectors[1].missing,1);
assert.equal(report.detectors[1].coverage,0);
assert.equal(report.detectors[1].upper_one_sided_95,null);
assert.throws(()=>check([row,row]),/one prespecified/);
assert.throws(()=>check([{...row,sha256:hash("b"),observed_sha256:hash("b")}]),/prespecified digest/);
assert.throws(()=>check([{...row,observed_sha256:hash("b")}]),/observed digest/);
assert.throws(()=>check([{...row,run_id:"different"}]),/run ID/);
assert.throws(()=>check([{...row,detector:bzh,model_sha256:null}]),/model digest/);
assert.throws(()=>check([row],plan.samples.map(s=>({...s,primary:true}))),/one primary/);
assert.throws(()=>check([], [sample]),/missing primary/);
const missing={...row,observed_sha256:null,outcome:"unavailable",reason:"read_failed"};
const absent=check([missing],plan.samples,file=>{if(file.endsWith("a")) throw Error("missing");return Buffer.from("b");});
assert.equal(absent.detectors[0].unavailable,1);
assert.equal(absent.detectors[0].total,1);
assert.equal(absent.detectors[0].numerical_target_met,false);
assert.throws(()=>check([row],plan.samples,()=>{throw Error("missing");}),/could not verify/);
assert.throws(()=>audit({samples:[sample],results:[row]},".",()=>Buffer.from("a")),/run required/);

// Synthetic complete and incomplete 3,000-source ledgers: no corpus claim.
const ids = Array.from({length:3000}, (_,i)=>String(i));
const many={run:{...plan.run,purpose:"clean-fpr",detectors:{[detector]:null}},samples:ids.map(id=>({
  ...sample,path:id,source_id:id,sha256:hash(id),primary:true
}))};
const rows=many.samples.map(({source_id,sha256})=>({...row,source_id,sha256,observed_sha256:sha256}));
const readId=file=>Buffer.from(file.split(/[\\/]/).at(-1));
const frozen = hash(JSON.stringify(many));
const bound = rows.map(r=>({...r,plan_sha256:frozen}));
const gate=results=>audit({...many,results},".",readId,frozen).detectors[0];
const legacy={...many,run:{...many.run,purpose:undefined},results:rows};
assert.equal(audit(legacy,".",readId).detectors[0].numerical_target_met,false);
assert.throws(()=>audit({...many,results:rows},".",readId),/plan digest/);
assert.throws(()=>audit({...plan,run:{...plan.run,purpose:"unknown"}},"."),/invalid run purpose/);
assert.throws(()=>gate(rows),/plan digest/);
assert.throws(()=>gate([{...bound[0],plan_sha256:hash("other")},...bound.slice(1)]),/plan digest/);
assert.equal(gate(bound).numerical_target_met,true);
assert.equal(gate(bound.slice(1)).numerical_target_met,false);
assert.equal(gate([{...bound[0],source_dirty:true},...bound.slice(1)]).numerical_target_met,false);
assert.equal(gate([{...bound[0],outcome:"hit"},...bound.slice(1)]).numerical_target_met,false);
const rehearsal={...many,run:{...many.run,purpose:"rehearsal"}};
const rehearsalHash=hash(JSON.stringify(rehearsal));
const rehearsed=audit({...rehearsal,results:rows.map(r=>({...r,plan_sha256:rehearsalHash}))},".",readId,rehearsalHash);
assert.equal(rehearsed.detectors[0].numerical_target_met,false);
assert.equal(rehearsed.detectors[0].upper_one_sided_95,null);
console.log("Calibration audit: grouping, split leakage, digests, missing/unavailable and exact confidence bounds pass.");
