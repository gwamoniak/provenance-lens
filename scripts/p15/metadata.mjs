// In-memory, outcome-blind synthetic snapshots. Never resolve a URL or open an asset.
import { createHash } from "node:crypto";

export function requireValid(condition, code) {
  if (!condition) throw new Error(code);
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  }
  return value;
}

export const digest = value => createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
export const cutoff = "2018-12-31T23:59:59Z";
const token = v => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const positive = n => Number.isSafeInteger(n) && n > 0;
const sha = v => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
function fields(obj, allowed) {
  requireValid(obj && typeof obj === "object" && !Array.isArray(obj) &&
    Object.keys(obj).every(k => allowed.split(" ").includes(k)), "unexpected snapshot field");
}

// Require an explicit offset; Date.parse alone silently rolls some invalid days forward.
function instant(s) {
  if (typeof s !== "string" ||
      !/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-]\d\d:\d\d)$/.test(s)) return NaN;
  const day = s.slice(0, 10);
  if (!Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) return NaN;
  return Date.parse(s);
}

function normalize(r, catalog) {
  fields(r, "archive id revision body arm country captured category titleEvent archived hash original " +
    "mime width height bytes license attribution optics editing context source creators device session " +
    "family reviewedRights reviewedIndependence reviewedScene eclipseClue");
  requireValid([r.archive, r.id, r.revision].every(token) &&
    ["solar", "lunar"].includes(r.body) && ["eclipse", "control"].includes(r.arm), "bad record identity");
  for (const k of ["country", "category", "titleEvent", "source", "device", "session", "family",
    "license", "optics", "editing", "context"]) {
    requireValid(r[k] == null || token(r[k]), "invalid metadata token");
  }
  requireValid(Array.isArray(r.creators) && r.creators.every(token), "bad aliases");
  const key = [r.archive, r.id, r.revision].join(":");
  const time = instant(r.captured);
  const windows = catalog.filter(e => e.body === r.body && time >= instant(e.start) && time <= instant(e.end));
  const hints = [r.category, r.titleEvent].filter(Boolean);
  const event = r.arm === "eclipse" && windows.length === 1 ? windows[0].id : null;
  const conflict = r.arm === "eclipse" ? !event || hints.some(h => h !== event)
    : Boolean(windows.length || hints.length || r.eclipseClue !== false);
  const year = new Date(time).getUTCFullYear();
  const links = [...r.creators.map(c => "creator:" + c), "file:" + r.archive + ":" + r.id];
  for (const k of ["source", "device", "session", "family"]) if (r[k]) links.push(k + ":" + r[k]);
  if (sha(r.hash)) links.push("digest:" + r.hash);
  for (const id of new Set([...hints, ...windows.map(e => e.id)])) links.push("event:" + id);
  return { key, event, year, conflict, links, area: r.width * r.height, record: r };
}

function decide(x, exclusions) {
  const r = x.record;
  const reasons = [];
  if (x.conflict) reasons.push(r.arm === "control" ? "eclipse-control" : "event-conflict");
  if (x.links.some(k => exclusions.has(k))) reasons.push("prior-use");
  const archive = instant(r.archived);
  if (!(instant(r.captured) <= archive && archive <= instant(cutoff))) reasons.push("chronology");
  if (!sha(r.hash) || r.original !== r.hash) reasons.push("archive-identity");
  if (r.mime !== "image/jpeg" || !positive(r.bytes) || r.bytes > 25 * 1024 ** 2 ||
      !positive(r.width) || !positive(r.height) || x.area < 65536 || x.area > 40000000) reasons.push("limits");
  if (!["current", "historical"].includes(r.license)) reasons.push("license");
  if (r.attribution !== true) reasons.push("attribution");
  const lead = reasons.length === 0;
  if (r.license !== "historical" || r.reviewedRights !== true) reasons.push("rights-review");
  if (!r.creators.length || !r.device || !r.session || !r.source || !r.family ||
      r.reviewedIndependence !== true) reasons.push("independence-review");
  if (r.reviewedScene !== true || r.context !== (r.body === "solar" ? "day" : "night")) reasons.push("scene");
  if (!["camera", "telescope"].includes(r.optics)) reasons.push("optics");
  if (!["original", "processed"].includes(r.editing)) reasons.push("editing");
  return { ...x, lead, reasons };
}

function readSource(source, config, records) {
  fields(source, "id pages");
  requireValid(token(source.id) && Array.isArray(source.pages), "invalid source");
  const pages = new Map();
  for (const page of source.pages) {
    fields(page, "cursor next status type items");
    requireValid(token(page.cursor) && !pages.has(page.cursor), "invalid cursor");
    pages.set(page.cursor, page);
  }
  const visited = new Set();
  let cursor = "start", count = 0;
  const finish = status => ({ source: source.id, status, pages: visited.size, records: count });
  while (true) {
    if (visited.has(cursor)) return finish("loop");
    if (visited.size >= config.maxPages) return finish("capped");
    const page = pages.get(cursor);
    if (!page) return finish(visited.size ? "truncated" : "unqueried");
    visited.add(cursor);
    if (page.status === 429) return finish("rate-limited");
    if (page.status >= 500) return finish("failed");
    requireValid(page.status === 200 && page.type === "application/json" &&
      Array.isArray(page.items) && (page.next === null || token(page.next)), "invalid response");
    for (const r of page.items) {
      if (count === config.maxRecords) return finish("capped");
      count++;
      const key = JSON.stringify([r.archive, r.id, r.revision]);
      requireValid(!records.has(key) || digest(records.get(key)) === digest(r), "conflicting revision");
      records.set(key, r);
    }
    if (page.next === null) return finish("exhausted");
    cursor = page.next;
  }
}

// Union the whole ledger before choosing candidates. An unused record may
// bridge two aliases. Never connect records just because they could match.
function components(items, exclusions) {
  const parent = new Map();
  function root(k) {
    while (parent.has(k)) {
      const next = parent.get(k);
      if (parent.has(next)) parent.set(k, parent.get(next));
      k = next;
    }
    return k;
  }
  for (const { links } of items) {
    const first = root(links[0]);
    for (const link of links) {
      const other = root(link);
      if (other !== first) parent.set(other, first);
    }
  }
  const blocked = new Set(exclusions.map(root));
  for (const x of items) {
    x.group = root(x.links[0]);
    if (blocked.has(x.group) && !x.reasons.includes("prior-use")) {
      x.reasons.push("prior-group");
      x.lead = false;
    }
  }
}

// Internal normalized records are kept separate from the redacted report.
export function prepare(input) {
  fields(input, "version catalog exclusions sources config");
  const { catalog, config, exclusions, sources } = input;
  fields(config, "maxPages maxRecords seed");
  requireValid(input.version === "p15-synthetic-v1" && positive(config.maxPages) &&
    positive(config.maxRecords) && token(config.seed) &&
    [catalog, exclusions, sources].every(Array.isArray), "invalid snapshot");
  const events = new Set();
  for (const e of catalog) {
    fields(e, "id body start end");
    requireValid(token(e.id) && !events.has(e.id) && ["solar", "lunar"].includes(e.body) &&
      instant(e.start) >= Date.parse("1990-01-01") && instant(e.start) <= instant(e.end) &&
      instant(e.end) <= instant(cutoff), "invalid catalog");
    events.add(e.id);
  }
  requireValid(exclusions.every(x => typeof x === "string" &&
    /^(event|creator|device|source|session|family|digest):[a-zA-Z0-9_-]{1,64}$/.test(x)), "bad exclusion");
  const records = new Map();
  const coverage = sources.map(s => readSource(s, config, records));
  requireValid(new Set(coverage.map(c => c.source)).size === sources.length, "duplicate source");
  const blocked = new Set(exclusions);
  const items = [...records.values()].map(r => decide(normalize(r, catalog), blocked));
  components(items, exclusions);
  return { items, coverage };
}

export function screen(input) {
  const { items, coverage } = prepare(input);
  const decisions = items.map(x => ({
    id: digest(x.key), event: x.event, body: x.record.body, arm: x.record.arm,
    lead: x.lead, reasons: x.reasons, eligible: !x.reasons.length,
  }));
  const counts = {};
  for (const body of ["solar", "lunar"]) {
    const rows = decisions.filter(d => d.body === body);
    counts[body] = {
      files: rows.length, events: new Set(rows.map(d => d.event).filter(Boolean)).size,
      leads: rows.filter(d => d.lead).length, eligible: rows.filter(d => d.eligible).length,
      controls: rows.filter(d => d.arm === "control").length,
      reasons: Object.fromEntries(Object.entries(Object.groupBy(rows.flatMap(d => d.reasons), r => r))
        .map(([reason, group]) => [reason, group.length])),
    };
  }
  return { version: input.version, cutoff, config: input.config, inputHash: digest(input),
    configHash: digest(input.config), coverage, decisions, counts, intakeAuthorized: false };
}
