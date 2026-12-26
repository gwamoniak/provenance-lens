import { loadVerifier } from "../lib/engine.js";
import { credentialLines, findingLines, appendLines, canCompare } from "../lib/report_view.js";
import { inspectFile, compareObservations } from "./evidence.js";

const el = id => document.getElementById(id);
const files = el("files"), results = el("results"), status = el("status");
const label = document.querySelector("label[for=files]");
const localIntro = el("intro").textContent, localLabel = label.textContent;
const storage = (globalThis.browser ?? globalThis.chrome)?.storage;
let generation = 0, selection = location.hash.slice(1), online;
const element = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };

function resetResults() {
  results.replaceChildren();
  el("comparison").hidden = el("export").hidden = true;
  el("export").open = false;
  el("changes").replaceChildren();
  el("preview").textContent = "";
  el("save-comparison").onclick = null;
}
function clear(message) {
  generation++;
  selection = "";
  online = undefined;
  if (location.hash) history.replaceState(null, "", location.pathname);
  resetResults();
  files.value = "";
  files.disabled = false;
  files.multiple = true;
  label.textContent = localLabel;
  el("intro").textContent = localIntro;
  document.querySelector("h1").textContent = "Local evidence";
  status.textContent = message;
}
const expired = () => clear("Page result expired or replaced. Verify the image again or inspect one or two local files here.");
el("clear").addEventListener("click", () => clear("Files and results cleared. Choose one or two files."));

function download(json, name) {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url; link.download = name;
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function panel(title, observation) {
  const { report, asset, engine, trust_anchors } = observation;
  const card = element("article", "");
  const phrase = element("p", report.phrase);
  if (["verified", "indicated", "inconclusive", "tampered"].includes(report.verdict)) phrase.className = report.verdict;
  const findings = element("ul", "");
  appendLines(findings, findingLines(report));
  appendLines(findings, credentialLines(report));
  const info = element("details", "");
  info.append(element("summary", "Verification details"), element("code", JSON.stringify({
    engine, trust_anchors, enabled_checks: observation.enabled_checks,
  }, null, 2)));
  card.append(element("h2", title), element("p", observation.retrievedAt
    ? "Retrieved at " + observation.retrievedAt : "Examined at " + observation.examined_at),
    phrase, findings, element("p", `${asset.byte_length} bytes · SHA-256 ${asset.sha256}`),
    element("p", `Media hint: ${asset.mime_hint.value ?? "none"} (${asset.mime_hint.source})`), info);
  if (observation.scope === "selected-local-file") {
    const details = element("details", ""); details.open = true;
    const json = JSON.stringify(observation, null, 2);
    details.append(element("summary", "Preview the complete receipt before saving"), element("pre", json));
    const save = element("button", "Save unsigned JSON receipt"); save.type = "button";
    save.onclick = () => download(json, `provenance-lens-${asset.sha256.slice(0, 12)}.json`);
    card.append(element("p", observation.notice), details, save);
  }
  results.append(card);
}
function showOnline() {
  panel(online.evidenceScope === "page-local-blob" ? "A: Page-local preview" : "A: Fetched image file", online);
}
async function resolveSelection() {
  const current = generation;
  let entry;
  try { entry = (await storage.session.get("lastResult")).lastResult; } catch { /* expired or unavailable */ }
  if (current !== generation) return false;
  if (!canCompare(entry) || entry.observationId !== selection) { expired(); return false; }
  // Never pass the retry URL, page context or owner to the renderer or exporter.
  const { asset, engine, enabled_checks, trust_anchors, report, evidenceScope, retrievedAt } = entry;
  online = { asset, engine, enabled_checks, trust_anchors, report, evidenceScope, retrievedAt };
  return true;
}

async function examine(selected) {
  if (files.disabled) return;
  const current = ++generation;
  resetResults();
  if (online) showOnline();
  if (!selected.length || selected.length > (online ? 1 : 2)) {
    status.textContent = online ? "Choose one downloaded file for B." : "Choose exactly one or two files; nothing examined.";
    return;
  }
  status.textContent = "Examining selected files locally…";
  let verifier;
  try { verifier = await loadVerifier(); }
  catch (error) { if (current === generation) status.textContent = `Not examined: ${error.message}`; return; }
  if (current !== generation) return;
  const observations = online ? [online] : [];
  for (const file of selected) {
    const title = (observations.length ? "B: " : "A: ") + (online ? "Downloaded file · " : "") + file.name.split(/[\\/]/).pop();
    let receipt, error;
    try { receipt = await inspectFile(file, verifier); } catch (err) { error = err; }
    if (current !== generation) return;
    if (online && !await resolveSelection()) return;
    if (error) {
      const card = element("article", "");
      const note = element("p", `Not examined: ${error.message}`); note.className = "error";
      card.append(element("h2", title), note); results.append(card);
    } else panel(title, receipt);
    observations.push(receipt);
  }
  let summary = "Results describe only the selected bytes.";
  if (observations.length === 2) {
    const { lines, redacted } = compareObservations(...observations);
    for (const text of lines) el("changes").append(element("li", text));
    summary = lines[0];
    el("comparison").hidden = false;
    if (redacted && online) {
      const json = JSON.stringify(redacted, null, 2);
      el("preview").textContent = json;
      el("export").hidden = false;
      el("save-comparison").onclick = () => download(json, "provenance-lens-comparison.json");
    }
  }
  status.textContent = "Local examination finished. " + summary;
}

files.addEventListener("change", () => examine(Array.from(files.files)));
document.addEventListener("dragover", event => event.preventDefault());
document.addEventListener("drop", event => event.preventDefault());
el("drop-zone").addEventListener("drop", event => {
  event.preventDefault();
  files.value = "";
  examine(Array.from(event.dataTransfer.files));
});

async function start() {
  if (selection) {
    files.disabled = true;
    storage?.onChanged?.addListener((changes, area) => {
      if (!selection || area !== "session" || !changes.lastResult) return;
      const next = changes.lastResult.newValue;
      if (!canCompare(next) || next.observationId !== selection) expired();
    });
    window.addEventListener("hashchange", () => { if (selection) expired(); });
    window.addEventListener("pageshow", event => { if (selection && event.persisted) expired(); });
    if (!await resolveSelection()) return;
    files.multiple = false;
    document.querySelector("h1").textContent = "Compare with downloaded file";
    el("intro").textContent = "A is the file checked on the page, not the displayed pixels. Choose B from your device. No uploads or new image requests.";
    label.textContent = "B: Choose one downloaded file (25 MiB maximum), or drop it here";
    showOnline();
    files.disabled = false;
  }
  try {
    await loadVerifier();
    if (!generation) status.textContent = online ? "Ready. Choose B to compare with the page result." :
      "Ready. Files can be inspected with the network disconnected.";
  } catch (error) { if (!generation) status.textContent = `Not examined: ${error.message}`; }
}
start();
