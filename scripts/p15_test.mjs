import assert from "node:assert/strict";
import { after, test } from "node:test";
import { registerHooks } from "node:module";

// Constrain the entire import graph, including lazy imports. No fs, network,
// subprocesses, native modules or detector adapters are needed by this suite.
const allowed = new Set(["node:crypto", ...["metadata", "match", "validate", "analysis"]
  .map(name => new URL("./p15/" + name + ".mjs", import.meta.url).href)]);
const unexpectedImports = [];
registerHooks({
  resolve(specifier, context, next) {
    const result = next(specifier, context);
    if (!allowed.has(result.url)) {
      unexpectedImports.push("blocked");
      throw new Error("unexpected dependency in synthetic suite");
    }
    return result;
  },
});
const { digest, screen } = await import("./p15/metadata.mjs");
const { match } = await import("./p15/match.mjs");
const { validate } = await import("./p15/validate.mjs");
const { simulation, audit, power, zeroHitUpper } = await import("./p15/analysis.mjs");
after(() => assert.equal(unexpectedImports.length, 0, "A5: unexpected import"));

// All inputs, identities and outcomes are invented in memory.
function file(id, event = null, overrides = {}) {
  const hash = digest(["synthetic", id]);
  return {
    id, revision: "v1", archive: "mock", arm: event ? "eclipse" : "control",
    body: "solar", category: event, captured: event ? "2010-03-01T12:00:00Z" : "2010-07-01T12:00:00Z",
    archived: "2018-12-31T23:59:59Z", hash, original: hash, mime: "image/jpeg",
    width: 800, height: 800, bytes: 42000, license: "historical", attribution: true,
    optics: "camera", editing: "original", context: "day", source: id, creators: [id],
    device: id, session: id, family: id, reviewedRights: true, reviewedIndependence: true,
    reviewedScene: true, eclipseClue: false, ...overrides,
  };
}

const page = (items, cursor = "start", next = null) =>
  ({ cursor, next, items, type: "application/json", status: 200 });
const event = (id, day = "2010-03-01", body = "solar") =>
  ({ id, body, start: day + "T11:00:00Z", end: day + "T13:00:00Z" });
function snapshot(items, catalog = [event("E")]) {
  return { version: "p15-synthetic-v1", catalog, exclusions: [],
    sources: [{ id: "mock", pages: [page(items)] }],
    config: { seed: "repeatable", maxPages: 8, maxRecords: 500 } };
}
const key = id => "mock:" + id + ":v1";
const pair = (eclipse, control, event = "E") => ({ event, eclipse: key(eclipse), control: key(control) });

test("A1: resolve UTC events, including title-only exclusions and conflicting hints", () => {
  const views = [
    file("east", "E", { country: "AA", captured: "2010-03-02T01:00:00+13:00" }),
    file("west", "E", { country: "BB", captured: "2010-03-01T02:00:00-10:00" }),
    file("old", null, { arm: "eclipse", titleEvent: "SE09535", captured: "2012-05-20T12:00:00Z" }),
    file("another", "SE09535", { captured: "2012-05-20T12:30:00Z" }),
    file("conflict", "wrong"),
  ];
  const input = snapshot(views, [event("E"), event("SE09535", "2012-05-20")]);
  input.exclusions = ["event:SE09535"];
  const { decisions, counts } = screen(input);
  assert.equal(counts.solar.events, 2);
  assert.deepEqual(decisions.map(x => x.reasons), [[], [], ["prior-use"], ["prior-use"], ["event-conflict"]]);
  assert.equal(decisions[0].event, decisions[1].event);
});

test("A2: exact archive cutoff, missing archive and changed revision", () => {
  const cases = [{}, { archived: "2019-01-01T00:00:00Z" }, { archived: null },
    { original: digest("different") }, { archived: "2018-02-30T12:00:00Z" }];
  const result = screen(snapshot(cases.map((v, i) => file("f" + i, "E", v))));
  assert.deepEqual(result.decisions.map(d => d.reasons),
    [[], ["chronology"], ["chronology"], ["archive-identity"], ["chronology"]]);
});

test("A3: a lead is not rights, equipment or scene clearance", () => {
  const cases = [{ license: "current" }, { license: "disputed" }, { attribution: false },
    { optics: "unknown" }, { editing: null }, { eclipseClue: true }, { reviewedIndependence: false }];
  const result = screen(snapshot(cases.map((v, i) => file("f" + i, null, v))));
  assert.deepEqual(result.decisions.map(d => d.lead), [true, false, false, true, true, false, true]);
  assert.deepEqual(result.decisions.map(d => d.reasons[0]),
    ["rights-review", "license", "attribution", "optics", "editing", "eclipse-control", "independence-review"]);
  assert.equal(result.counts.solar.eligible, 0);
  assert.equal(result.intakeAuthorized, false);
});

test("A4: overlapping pages, loops, caps, errors and empty sources remain distinct", () => {
  const x = file("x"), y = file("y"), z = file("z");
  const input = snapshot([]);
  input.config.maxPages = 2;
  input.sources = [
    { id: "overlap", pages: [page([x], "start", "p"), page([x, y], "p")] },
    { id: "loop", pages: [page([x], "start", "start")] },
    { id: "child", pages: [page([], "start", "p"), page([], "p", "q"), page([z], "q")] },
    { id: "busy", pages: [{ ...page([]), status: 429 }] },
    { id: "empty", pages: [page([])] },
    { id: "absent", pages: [] },
    { id: "partial", pages: [page([], "start", "missing")] },
    { id: "failed", pages: [{ ...page([]), status: 503 }] },
  ];
  const result = screen(input);
  assert.equal(result.counts.solar.files, 2);
  assert.equal(match(input).status, "unresolved");
  assert.deepEqual(result.coverage.map(c => c.status),
    ["exhausted", "loop", "capped", "rate-limited", "exhausted", "unqueried", "truncated", "failed"]);
  input.config.maxRecords = 1;
  assert.equal(screen(input).coverage[0].status, "capped");
  input.sources = [{ id: "bad", pages: [page([x, { ...x, bytes: 1 }])] }];
  input.config.maxRecords = 5;
  assert.throws(() => screen(input), /conflicting revision/);
});

test("A5: reject media, redirects, outcomes and private metadata without I/O", t => {
  const net = t.mock.method(globalThis, "fetch", () => assert.fail("unexpected fetch"));
  const log = t.mock.method(console, "log", () => assert.fail("unexpected logging"));
  const err = t.mock.method(console, "error", () => assert.fail("unexpected logging"));
  const secret = "PRIVATE_canary";
  const record = file("x", "E", { device: secret, creators: [secret] });
  assert.ok(!JSON.stringify(screen(snapshot([record]))).includes(secret));
  for (const bad of [{ url: "https://example.invalid/" + secret }, { outcome: "negative" },
    { gps: secret }, { serial: secret }, { owner: secret }, { path: secret }]) {
    assert.throws(() => screen(snapshot([{ ...record, ...bad }])), e =>
      e.message === "unexpected snapshot field" && !e.message.includes(secret));
  }
  for (const response of [{ status: 302 }, { type: "image/jpeg" }, { type: "text/html" }]) {
    const input = snapshot([]);
    Object.assign(input.sources[0].pages[0], response);
    assert.throws(() => screen(input), /invalid response/);
  }
  for (const spy of [net, log, err]) assert.equal(spy.mock.callCount(), 0);
  assert.equal(unexpectedImports.length, 0);
});

function trap() {
  return snapshot([file("A", "A"), file("B", "B", { captured: "2005-03-01T12:00:00Z" }),
    file("X"), file("Y", null, { captured: "2011-07-01T12:00:00Z" })],
  [event("A"), event("B", "2005-03-01")]);
}

test("B1: recover both matches when first-fit would strand B", () => {
  const input = trap();
  const result = match(input);
  assert.deepEqual(result.pairs, [pair("A", "Y", "A"), pair("B", "X", "B")]);
  assert.equal(validate(input, result.pairs).totals.solar, 2);
  assert.throws(() => validate(input, [pair("B", "Y", "B")]), /invalid match/);
});

test("B2: reject direct and transitive cross-arm, cross-event and prior-use conflicts", () => {
  const input = trap();
  const pairs = match(input).pairs;
  const items = input.sources[0].pages[0].items;
  items.push(file("bridge", null, { creators: ["alias", "A"], session: "B" }));
  assert.equal(match(input).pairs.length, 1);
  assert.throws(() => validate(input, pairs), /group conflict/);
  input.exclusions.push("creator:alias");
  assert.equal(match(input).pairs.length, 0);
  assert.equal(screen(input).counts.solar.reasons["prior-group"], 2);
  const a = file("A", "E");
  const x = file("X", null, { hash: a.hash, original: a.hash });
  assert.equal(match(snapshot([a, x])).pairs.length, 0);
  assert.throws(() => validate(snapshot([a, x]), [pair("A", "X")]), /group conflict/);
  const valid = snapshot([a, file("X")]);
  assert.throws(() => validate(valid, [pair("A", "X"), pair("A", "X")]), /group conflict/);
  const altered = structuredClone(valid);
  altered.sources[0].pages[0].items[1].reviewedRights = false;
  assert.throws(() => validate(altered, [pair("A", "X")]), /ineligible arm/);
});

test("B3: inclusive eligibility and exact match boundaries", () => {
  for (const [changes, ok] of [
    [{ captured: "2005-07-01T12:00:00Z" }, true], [{ captured: "2004-07-01T12:00:00Z" }, false],
    [{ width: 900, height: 1000 }, true], [{ width: 1100, height: 1000 }, true],
    [{ width: 899, height: 1000 }, false], [{ width: 1101, height: 1000 }, false],
    [{ editing: "processed" }, false], [{ editing: null }, false],
    [{ optics: "telescope" }, false], [{ optics: null }, false],
    [{ bytes: 25 * 1024 ** 2 }, true], [{ bytes: 25 * 1024 ** 2 + 1 }, false], [{ bytes: 0 }, false],
  ]) {
    const input = snapshot([file("A", "E"), file("X", null, changes)]);
    assert.equal(match(input).pairs.length, Number(ok), JSON.stringify(changes));
    if (!ok) assert.throws(() => validate(input, [pair("A", "X")]));
  }
  for (const width of [1600, 1601]) {
    const input = snapshot([file("A", "E", { height: 400 }), file("X", null, { width, height: 400 })]);
    assert.equal(match(input).pairs.length, Number(width === 1600));
  }
  for (const width of [65535, 65536, 40000000, 40000001]) {
    const input = snapshot([file("A", "E", { width, height: 1 }), file("X", null, { width, height: 1 })]);
    assert.equal(match(input).pairs.length, Number([65536, 40000000].includes(width)));
  }
  const closer = snapshot([file("A", "E"), file("X", null, { width: 801 }), file("Y")]);
  assert.deepEqual(match(closer, { rank: () => "tie" }).pairs, [pair("A", "Y")]);
});

// Independent oracle: enumerate all subsets of a small, known graph with
// identical year/area gaps. Order by seeded hash and IDs, not solver output.
function oracle(input, edges, rank) {
  const score = p => [rank([input.config.seed, p.event, p.eclipse, p.control]), p.event, p.eclipse, p.control];
  const order = set => JSON.stringify(set.map(score));
  const sorted = edges.slice().sort((a, b) => order([a]) < order([b]) ? -1 : 1);
  let best = [];
  for (let mask = 1; mask < 2 ** edges.length; mask++) {
    const subset = sorted.filter((_, i) => mask & (1 << i));
    if (["event", "eclipse", "control"].some(k => new Set(subset.map(p => p[k])).size < subset.length)) continue;
    if (subset.length > best.length || (subset.length === best.length && order(subset) < order(best))) best = subset;
  }
  return best;
}

test("B4: exhaustive tie-break, forced collisions, shuffled pages and files", () => {
  const input = snapshot([], [event("E"), event("F", "2010-03-02")]);
  const originals = [file("A", "E"), file("B", "F", { captured: "2010-03-02T12:00:00Z" })];
  const controls = [file("X"), file("Y"), file("Z")];
  const edges = originals.flatMap(a => controls.map(b => pair(a.id, b.id, a.category)));
  input.sources[0].pages = [page(originals, "start", "p"), page(controls, "p")];
  for (const rank of [digest, () => "tie"]) {
    const expected = oracle(input, edges, rank);
    const result = match(input, { rank });
    assert.deepEqual(result.pairs, expected);
    assert.equal(result.pairHash, digest(expected));
    const shuffled = structuredClone(input);
    for (const p of shuffled.sources[0].pages.reverse()) p.items.reverse();
    assert.deepEqual(match(shuffled, { rank }).pairs, expected);
    assert.equal(match(shuffled, { rank }).pairHash, result.pairHash);
    assert.equal(validate(input, expected).totals.solar, 2);
  }
  // With the first event restricted to Z, sorting by control would put F first.
  originals[0].optics = controls[2].optics = "telescope";
  assert.deepEqual(match(input, { rank: () => "tie" }).pairs,
    [pair("A", "Z", "E"), pair("B", "X", "F")]);
});

function cohort(solar = 50) {
  const catalog = [], records = [];
  for (let i = 0; i < 100; i++) {
    const day = new Date(Date.UTC(2010, 0, i + 1)).toISOString().slice(0, 10);
    const body = i < solar ? "solar" : "lunar";
    catalog.push(event("E" + i, day, body));
    const group = { body, context: body === "solar" ? "day" : "night", archive: "mock" + i };
    records.push(file("a" + i, "E" + i, { ...group, captured: day + "T12:00:00Z" }),
      file("b" + i, null, group));
  }
  return snapshot(records, catalog);
}

test("B5: joint quotas, shared device between bodies, and unresolved search", () => {
  const input = cohort();
  const result = match(input);
  assert.equal(result.status, "full");
  assert.equal(result.scoringAuthorized, false);
  assert.deepEqual(validate(input, result.pairs).totals, { solar: 50, lunar: 50 });
  const unbalanced = cohort(51);
  const partial = match(unbalanced);
  assert.equal(partial.status, "shortfall");
  assert.deepEqual(validate(unbalanced, partial.pairs).totals, { solar: 50, lunar: 49 });
  const limited = match(input, { maxNodes: 1 });
  assert.equal(limited.status, "unresolved");
  assert.equal(limited.scoringAuthorized, false);
  assert.throws(() => simulation(input, limited, {}), /unverified selection/);
  input.sources[0].pages[0].items[101].device = "a0";
  assert.equal(match(input).pairs.length, 99);
  assert.throws(() => validate(input, result.pairs), /group conflict/);
});

function experiment(includeDwt = false) {
  const input = cohort(), selection = match(input);
  const plan = simulation(input, selection, { run: "mock", revision: "a".repeat(40), includeDwt });
  const planHash = digest(plan);
  const rows = [];
  for (const [detector, model] of Object.entries(plan.detectors)) {
    for (const p of plan.pairs) {
      for (const arm of ["eclipse", "control"]) {
        rows.push({ planHash, run: plan.run, revision: plan.revision, dirty: false,
          event: p.event, arm, hash: p[arm], observedHash: p[arm], detector, model,
          observedModel: model, outcome: "negative", reason: null });
      }
    }
  }
  return { rows, plan, check: (data = rows) => audit(input, selection, plan, planHash, data) };
}

test("C1: bind every simulated row and reject identity or purpose drift", () => {
  const { rows, plan, check } = experiment();
  assert.equal(rows.length, 200);
  assert.equal(check([...rows].reverse()).scoringAuthorized, false);
  for (const field of ["planHash", "run", "revision", "event", "hash", "observedHash", "model",
    "observedModel", "detector", "outcome", "reason"]) {
    assert.throws(() => check([{ ...rows[0], [field]: "changed" }, ...rows.slice(1)]),
      /mismatch|invalid outcome/, field);
  }
  assert.throws(() => check([{ ...rows[0], dirty: true }]), /run mismatch/);
  assert.throws(() => check([{ ...rows[0], purpose: "clean-fpr" }]), /unexpected result field/);
  assert.throws(() => check([{ ...rows[0], arm: "control" }, { ...rows[1], arm: "eclipse" },
    ...rows.slice(2)]), /arm mismatch/);
  assert.throws(() => check([rows[1], ...rows.slice(1)]), /duplicate/);
  const both = experiment(true);
  assert.equal(both.rows.length, 400);
  assert.equal(both.check().reports.dwt.completePairs, 100);
  assert.equal(both.check(both.rows.slice(1)).primary, null);
  assert.throws(() => check([...rows, { ...rows[0], detector: "dwt", model: null, observedModel: null }]),
    /detector mismatch/);
  plan.purpose = "clean-fpr";
  assert.throws(() => check(), /plan mismatch/);
});

test("C2: missing versus unavailable arms bound the difference, never impute a negative", () => {
  const { rows, check } = experiment();
  rows[0].outcome = "hit";
  Object.assign(rows[1], { outcome: "unavailable", reason: "probe_unavailable" });
  for (const missing of [false, true]) {
    if (missing) rows.splice(1, 1);
    const result = check();
    const report = result.reports.bzh;
    assert.equal(result.primary, null);
    assert.equal(report.completePairs, 99);
    assert.equal(report.cells.neither, 99);
    assert.deepEqual(report.coverage, { completed: 199, missing: Number(missing), unavailable: Number(!missing) });
    assert.deepEqual(report.rangePP, [0, 1]);
    assert.deepEqual(result.unresolved, [{ event: rows[0].event, arm: "control", detector: "bzh",
      reason: missing ? "missing" : "probe_unavailable" }]);
  }
  assert.deepEqual(check(rows.slice(1)).reports.bzh.rangePP, [-1, 1]);
});

test("C3: one-sided paired exact test, including direction and rejection boundary", () => {
  const { rows, check } = experiment();
  for (const [b, c, p] of [[0, 0, 1], [4, 0, 0.0625], [5, 0, 0.03125], [0, 5, 1], [6, 1, 0.0625]]) {
    const data = structuredClone(rows);
    for (let i = 0; i < b + c; i++) data[2 * i + Number(i >= b)].outcome = "hit";
    const { primary, reports } = check(data);
    assert.equal(primary.p, p);
    assert.equal(primary.reject, p <= 0.05);
    assert.equal(primary.differencePP, b - c);
    assert.deepEqual(reports.bzh.cells, { both: 0, eclipseOnly: b, controlOnly: c, neither: 100 - b - c });
  }
});

const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, x + " differs from " + y);
test("C4: concordant hits change the table but not the conservative interval", () => {
  const { rows, check } = experiment();
  for (const n of [0, 23, 100]) {
    for (const row of rows.slice(0, 2 * n)) row.outcome = "hit";
    const { primary, reports } = check();
    assert.deepEqual(reports.bzh.cells, { both: n, neither: 100 - n, eclipseOnly: 0, controlOnly: 0 });
    assert.equal(primary.differencePP, 0);
    near(primary.intervalPP[0], -4.287403);
    near(primary.intervalPP[1], 4.287403);
  }
});

// Independent oracle: propagate the full discordance table one pair at
// a time; use exact integer Pascal sums for the null rejection boundary.
function enumerate(b, c) {
  let grid = [[1]], coeff = [1n];
  for (let n = 1; n <= 100; n++) {
    const next = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n - i; j++) {
        next[i][j] += grid[i][j] * (1 - b - c);
        next[i + 1][j] += grid[i][j] * b;
        next[i][j + 1] += grid[i][j] * c;
      }
    }
    grid = next;
  }
  let sum = 0;
  for (let d = 0; d <= 100; d++) {
    let tail = 0n;
    for (let i = d; i >= 0; i--) {
      tail += coeff[i];
      if (20n * tail <= 2n ** BigInt(d)) sum += grid[i][d - i];
    }
    coeff = Array.from({ length: d + 2 }, (_, k) => (coeff[k] ?? 0n) + (coeff[k - 1] ?? 0n));
  }
  return sum;
}

test("C5: planning power and zero-hit bounds are not a calibration pass", () => {
  for (const [b, expected] of [[0.10, 0.844037], [0.05, 0.308892]]) {
    near(power(b, 0.01), expected);
    near(power(b, 0.01), enumerate(b, 0.01));
  }
  near(100 * zeroHitUpper(100), 2.951305);
  assert.ok(zeroHitUpper(2994) > 0.001 && zeroHitUpper(2995) < 0.001);
  assert.throws(() => zeroHitUpper(0), /invalid denominator/);
  assert.ok(!("numerical_target_met" in experiment().check()));
});
