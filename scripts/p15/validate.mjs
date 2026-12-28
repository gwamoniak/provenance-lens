import { digest, prepare, requireValid } from "./metadata.mjs";

// Re-screen the frozen snapshot, not solver flags. Traverse the linkage
// graph directly rather than relying on the solver's union-find labels.
export function validate(input, pairs) {
  const { items } = prepare(input);
  const byKey = new Map(items.map(x => [x.key, x]));
  const neighbors = new Map();
  for (const item of items) {
    for (const link of item.links) {
      if (!neighbors.has(link)) neighbors.set(link, []);
      neighbors.get(link).push(item);
    }
  }
  const occupied = new Set(input.exclusions);
  const totals = { solar: 0, lunar: 0 };
  function claim(key, arm) {
    const x = byKey.get(key);
    requireValid(x && x.record.arm === arm && !x.reasons.length, "ineligible arm");
    const component = new Set([x]);
    const links = new Set();
    for (const item of component) {
      for (const link of item.links) {
        if (links.has(link)) continue;
        requireValid(!occupied.has(link), "group conflict");
        links.add(link);
        for (const next of neighbors.get(link)) component.add(next);
      }
    }
    for (const link of links) occupied.add(link);
    return x;
  }
  function aspect(r) {
    const ratio = r.width / r.height;
    return ratio < 0.9 ? "portrait" : ratio > 1.1 ? "wide" : "square";
  }
  for (const pair of pairs) {
    const x = claim(pair.eclipse, "eclipse"), y = claim(pair.control, "control");
    const a = x.record, b = y.record;
    requireValid(x.event === pair.event && a.body === b.body && a.archive === b.archive &&
      a.context === b.context && a.optics === b.optics && a.editing === b.editing &&
      Math.abs(x.year - y.year) <= 5 && x.area / y.area >= 0.5 && x.area / y.area <= 2 &&
      aspect(a) === aspect(b), "invalid match");
    requireValid(++totals[a.body] <= 50, "quota exceeded");
  }
  return { totals, quotaMet: totals.solar === 50 && totals.lunar === 50, pairHash: digest(pairs) };
}
