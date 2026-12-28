import { digest, prepare, requireValid } from "./metadata.mjs";

function band({ width, height }) {
  return 10 * width < 9 * height ? -1 : 10 * width > 11 * height ? 1 : 0;
}

const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function compare(a, b) {
  return a.gap - b.gap || cmp(a.hi * b.lo, b.hi * a.lo) ||
    cmp(a.rank, b.rank) || cmp(a.pair.event, b.pair.event) ||
    cmp(a.pair.eclipse, b.pair.eclipse) || cmp(a.pair.control, b.pair.control);
}

function edgesFor(candidates, seed, rank) {
  const edges = [];
  const controls = candidates.filter(x => x.record.arm === "control");
  for (const x of candidates) {
    if (x.record.arm !== "eclipse") continue;
    for (const y of controls) {
      if (x.group === y.group || band(x.record) !== band(y.record)) continue;
      if (["body", "archive", "context", "optics", "editing"].some(k => x.record[k] !== y.record[k])) continue;
      const gap = Math.abs(x.year - y.year);
      const hi = Math.max(x.area, y.area), lo = Math.min(x.area, y.area);
      if (gap > 5 || hi > 2 * lo) continue;
      const pair = { event: x.event, eclipse: x.key, control: y.key };
      edges.push({ pair, gap, hi, lo, rank: rank([seed, x.event, x.key, y.key]),
        body: x.record.body, left: x.group, right: y.group });
    }
  }
  // Pixel products are at most 40,000,000 squared, below MAX_SAFE_INTEGER.
  return edges.sort(compare);
}

// Include earlier edges first. Once an equal-size solution is found later
// it cannot improve the tie-break. Bound recursion by chosen pairs, not edges.
export function match(input, { maxNodes = 100000, rank = digest } = {}) {
  requireValid(Number.isSafeInteger(maxNodes) && maxNodes >= 0, "bad search budget");
  const { items, coverage } = prepare(input);
  const candidates = items.filter(x => !x.reasons.length);
  const edges = edgesFor(candidates, input.config.seed, rank);
  const used = new Set(), chosen = [], counts = { solar: 0, lunar: 0 };
  let best = [], visited = 0, exhausted = false;
  const available = e => counts[e.body] < 50 && !used.has(e.left) && !used.has(e.right);
  function visit(start) {
    if (++visited > maxNodes) { exhausted = true; return; }
    if (chosen.length > best.length) best = chosen.slice();
    const left = { solar: new Set(), lunar: new Set() };
    const right = { solar: new Set(), lunar: new Set() };
    for (let i = start; i < edges.length; i++) {
      const e = edges[i];
      if (!available(e)) continue;
      left[e.body].add(e.left);
      right[e.body].add(e.right);
    }
    const room = b => Math.min(50 - counts[b], left[b].size, right[b].size);
    const bound = chosen.length + room("solar") + room("lunar");
    for (let i = start; i < edges.length && !exhausted && bound > best.length; i++) {
      const e = edges[i];
      if (!available(e)) continue;
      used.add(e.left);
      used.add(e.right);
      counts[e.body]++;
      chosen.push(e);
      visit(i + 1);
      chosen.pop();
      counts[e.body]--;
      used.delete(e.left);
      used.delete(e.right);
    }
  }
  visit(0);

  const pairs = best.map(e => e.pair);
  const selected = new Set(best);
  const incomplete = coverage.some(c => c.status !== "exhausted");
  const status = exhausted || incomplete ? "unresolved" : pairs.length === 100 ? "full" : "shortfall";
  return {
    status, pairs, pairHash: digest(pairs), inputHash: digest(input), configHash: digest(input.config),
    alternatives: edges.filter(e => !selected.has(e)).map(e => ({
      ...e.pair, reason: exhausted ? "unresolved" : best.some(b =>
        [b.left, b.right].some(k => k === e.left || k === e.right)) ? "group-used" : "quota",
    })),
    scoringAuthorized: false,
  };
}
