import assert from "node:assert/strict";
import { createHash, X509Certificate } from "node:crypto";
import { gzipSync } from "node:zlib";
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
// Certificate content, not a forgeable comment or a line-ending-dependent PEM hash.
export const reviewedAnchors = "af8e560cae9bd92cf123672c10b45c2946144b482d1b4c9ff921a26c727cd1e2";
export function checkAnchors(pem, development=false) {
  const certs=new Set();
  let block=null;
  for (const raw of pem.split(/\r?\n/)) {
    const line=raw.trim();
    if (line==="-----BEGIN CERTIFICATE-----") {
      assert.equal(block,null,"nested certificate start");
      block=[];
    } else if (line==="-----END CERTIFICATE-----") {
      assert.ok(block?.length,"unmatched or empty certificate block");
      const body=block.join("");
      const der=Buffer.from(body,"base64");
      assert.equal(der.toString("base64"),body,"invalid certificate base64");
      const cert=new X509Certificate(der);
      assert.deepEqual(cert.raw,der,"extra data in certificate block");
      const hex=der.toString("hex");
      assert.ok(!certs.has(hex),"duplicate certificate");
      certs.add(hex);
      block=null;
    } else if (block) {
      assert.match(line,/^[A-Za-z0-9+/]+={0,2}$/,"invalid certificate line");
      block.push(line);
    } else {
      assert.ok(!line || line.startsWith("#") || /^Subject\t\S/.test(line),"unexpected text outside certificate");
    }
  }
  assert.equal(block,null,"unterminated certificate block");
  assert.ok(certs.size,"anchor bundle has no certificates");
  const content=sha256([...certs].sort().join("\n"));
  assert.ok(development || content===reviewedAnchors,"unknown/test anchors require a separate --development package; trust changes need review");
  return {sha256:sha256(pem),certificate_content_sha256:content,certificates:certs.size,reviewed_content:content===reviewedAnchors};
}
export function checkSize(bytes) {
  const sizes={raw:bytes.length,gzip:gzipSync(bytes).length,sha256:sha256(bytes)};
  assert.ok(sizes.raw<=7_000_000 && sizes.gzip<=2_500_000,"WASM exceeds 7000000 raw / 2500000 gzip byte budget");
  return sizes;
}
