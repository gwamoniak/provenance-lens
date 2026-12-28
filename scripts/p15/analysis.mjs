// Synthetic paired-outcome analysis. No detector, asset reader or execution path.
import { digest, prepare, requireValid } from "./metadata.mjs";
import { validate } from "./validate.mjs";

function mass(n, k, p) {
  let coefficient = 1;
  for (let i = 1; i <= k; i++) coefficient *= (n - i + 1) / i;
  return coefficient * p ** k * (1 - p) ** (n - k);
}

function tail(n, k, p) {
  let result = 0;
  for (let j = k; j <= n; j++) result += mass(n, j, p);
  return Math.min(1, result);
}

// Lower endpoint of a two-sided 97.5% Clopper-Pearson interval.
// The corresponding upper endpoint is 1 - lower(n-k,n).
function lower(k, n) {
  if (!k) return 0;
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (tail(n, k, mid) < 0.0125) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function power(eclipseOnly, controlOnly) {
  const discordance = eclipseOnly + controlOnly;
  requireValid(eclipseOnly >= 0 && controlOnly >= 0 && discordance <= 1, "invalid probabilities");
  if (discordance === 0) return 0;
  let result = 0;
  for (let d = 1; d <= 100; d++) {
    let threshold = d + 1;
    while (threshold && tail(d, threshold - 1, 0.5) <= 0.05) threshold--;
    result += mass(100, d, discordance) * tail(d, threshold, eclipseOnly / discordance);
  }
  return result;
}

export function zeroHitUpper(n) {
  requireValid(Number.isSafeInteger(n) && n > 0, "invalid denominator");
  return -Math.expm1(Math.log(0.05) / n);
}

function summarize(outcomes) {
  const cells = { both: 0, eclipseOnly: 0, controlOnly: 0, neither: 0 };
  const coverage = { completed: 0, unavailable: 0, missing: 0 };
  let min = 0, max = 0;
  for (const pair of outcomes) {
    for (const arm of ["eclipse", "control"]) {
      const value = pair[arm];
      const sign = arm === "eclipse" ? 1 : -1;
      if (value === "hit" || value === "negative") {
        coverage.completed++;
        if (value === "hit") { min += sign; max += sign; }
      } else {
        coverage[value]++;
        min += Math.min(sign, 0);
        max += Math.max(sign, 0);
      }
    }
    const known = x => x === "hit" || x === "negative";
    if (!known(pair.eclipse) || !known(pair.control)) continue;
    const c = pair.control === "hit";
    if (pair.eclipse === "hit") cells[c ? "both" : "eclipseOnly"]++;
    else cells[c ? "controlOnly" : "neither"]++;
  }
  const completePairs = Object.values(cells).reduce((a, b) => a + b, 0);
  return { cells, coverage, completePairs, rangePP: [min, max].map(x => 100 * x / outcomes.length) };
}

function primary({ eclipseOnly: b, controlOnly: c }) {
  const p = tail(b + c, b, 0.5);
  const low = (hits, other) => 100 * (lower(hits, 100) - (1 - lower(100 - other, 100)));
  return { p, reject: p <= 0.05, differencePP: b - c, intervalPP: [low(b, c), -low(c, b)] };
}

const purpose = "p15-simulation-v1";
const model = "4f7d80027d5d7ecf5c176fabc3d86c8ccd791cc5c830d23a96114425cd1f3e57";
const arms = ["eclipse", "control"];

export function simulation(input, selection, { run, revision, includeDwt = false }) {
  const check = validate(input, selection.pairs);
  requireValid(selection.status === "full" && check.quotaMet && selection.pairHash === check.pairHash &&
    selection.inputHash === digest(input) && selection.configHash === digest(input.config), "unverified selection");
  requireValid(typeof run === "string" && /^[\w-]+$/.test(run) &&
    typeof revision === "string" && /^[a-f0-9]{40}$/.test(revision) &&
    typeof includeDwt === "boolean", "invalid run identity");
  const { items, coverage } = prepare(input);
  requireValid(coverage.every(c => c.status === "exhausted"), "incomplete frame");
  const files = new Map(items.map(x => [x.key, x.record]));
  const pairs = selection.pairs.map(({ event, eclipse, control }) => ({
    event, body: files.get(eclipse).body,
    eclipse: files.get(eclipse).hash, control: files.get(control).hash,
  }));
  const detectors = includeDwt ? { bzh: model, dwt: null } : { bzh: model };
  return { purpose, run, revision, inputHash: selection.inputHash, pairHash: check.pairHash, pairs, detectors };
}

export function audit(input, selection, plan, frozenHash, rows) {
  const expected = simulation(input, selection, {
    run: plan.run, revision: plan.revision, includeDwt: Object.hasOwn(plan.detectors, "dwt"),
  });
  requireValid(digest(plan) === frozenHash && digest(expected) === frozenHash, "plan mismatch");
  const pairs = new Map(plan.pairs.map(p => [p.event, p]));
  const key = (detector, event, arm) => JSON.stringify([detector, event, arm]);
  const seen = new Map();
  for (const row of rows) {
    requireValid(Object.keys(row).every(k => [
      "planHash", "run", "revision", "dirty", "event", "arm", "hash", "observedHash",
      "detector", "model", "observedModel", "outcome", "reason",
    ].includes(k)), "unexpected result field");
    requireValid(row.planHash === frozenHash && row.run === plan.run &&
      row.revision === plan.revision && row.dirty === false, "run mismatch");
    const pair = pairs.get(row.event);
    requireValid(pair && arms.includes(row.arm) && pair[row.arm] === row.hash &&
      row.observedHash === row.hash, "arm mismatch");
    requireValid(typeof row.detector === "string" && Object.hasOwn(plan.detectors, row.detector) &&
      row.model === plan.detectors[row.detector] && row.observedModel === row.model, "detector mismatch");
    const id = key(row.detector, row.event, row.arm);
    requireValid(!seen.has(id), "duplicate row");
    requireValid(row.outcome === "unavailable" ? ["decode_failed", "probe_unavailable"].includes(row.reason)
      : ["hit", "negative"].includes(row.outcome) && row.reason === null, "invalid outcome");
    seen.set(id, row);
  }

  const reports = {};
  const unresolved = [];
  for (const detector of Object.keys(plan.detectors)) {
    const outcomes = plan.pairs.map(({ event, body }) => {
      const pair = { body };
      for (const arm of arms) {
        const row = seen.get(key(detector, event, arm));
        pair[arm] = row?.outcome ?? "missing";
        if (!row || row.outcome === "unavailable")
          unresolved.push({ detector, event, arm, reason: row?.reason ?? "missing" });
      }
      return pair;
    });
    reports[detector] = {
      ...summarize(outcomes),
      solar: summarize(outcomes.filter(p => p.body === "solar")),
      lunar: summarize(outcomes.filter(p => p.body === "lunar")),
    };
  }
  return { purpose, reports, unresolved,
    primary: unresolved.length ? null : primary(reports.bzh.cells), scoringAuthorized: false };
}
