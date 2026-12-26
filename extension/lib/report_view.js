// Shared presentation. All callers render values as text.
export function findingLines(report) {
  return report.findings.map(f => {
    const unavailable = f.layer === "c2pa" && f.status === "not_evaluated";
    const status = unavailable ? "check unavailable (not evaluated)" : f.status.replaceAll("_", " ");
    return [f.layer, status + (f.detail ? " — " + f.detail : "")];
  });
}

export function canCompare(entry) {
  return Array.isArray(entry?.report?.findings) && typeof entry.observationId === "string"
    && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(entry.observationId)
    && ["page-local-blob", "fetched-file"].includes(entry.evidenceScope) && !!entry.retrievedAt
    && !!entry.asset?.mime_hint && Number.isSafeInteger(entry.asset.byte_length) && entry.asset.byte_length >= 0
    && [entry.asset.sha256, entry.engine?.wasm_sha256, entry.trust_anchors?.sha256]
      .every(hash => /^[0-9a-f]{64}$/.test(hash));
}

export function credentialLines(report) {
  const c = report.verdict === "verified" ? report.credentials : null;
  if (!c) return [];
  const lines = [
    ["credential claims", ""], ["issuer", c.issuer],
    ["claim generator", c.claim_generator], ["signed at", c.signing_time],
    ["declared source type", c.digital_source_type], ["note", c.source_type_note],
  ];
  if (c.declared_watermark) {
    const w = c.declared_watermark;
    lines.push(["note", w.note]);
    for (const action of w.action_labels) lines.push(["watermark action", action]);
    for (const algorithm of w.algorithms)
      lines.push(["signed soft-binding algorithm (not necessarily the watermark)", algorithm]);
    if (!w.algorithms.length) lines.push(["watermark scheme", "not established by the available signed context"]);
  }
  return lines.filter(([, value]) => value !== undefined && value !== null);
}

export function appendLines(list, lines) {
  for (const [label, value] of lines) {
    const item = document.createElement("li");
    item.textContent = `${label}: ${value}`;
    list.appendChild(item);
  }
}
