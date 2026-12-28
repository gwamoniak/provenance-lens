# P12 — Installed acceptance on the post-P11 review build

**Private reviewer handoff ready; hands-on acceptance open.** This record
does not clear a release channel. The P11 verifier scope is unchanged.
The SDK and trust-list reviews are not part of this candidate.

## Candidate and evidence

- Source: `808588d4cdad27f300a85f3f0a7b68e5656965a7` on `main`.
- [Main push CI #87](https://github.com/gwamoniak/provenance-lens/actions/runs/52128052764)
  passed. The [manual review run #89](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531)
  produced the [tested review bundle, attempt 1](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531/artifacts/17986058257)
  without a tag or model inputs. The package `test` job passed.
  Download while signed in. Artifact expiry: 2027-03-27 16:08 UTC.
- Treat the P7 bundle as a rehearsal only. On 2026-12-27 the retained
  run #78 copy matched its known outer hash, both inner hashes and every
  extracted file. The four saved offline reports matched the expected
  fixture identities in the exact source export. The Windows installed
  Brave worker test passed on that older ZIP. These observations do not
  count as P12 acceptance.

| Exact P12 item | SHA-256 |
|---|---|
| Outer review download | `4172baa6806b106f7a8a084a23bcacd7ec811c33a5ff6da42da09faa3da39ace` |
| Inner extension ZIP | `650eeffab118efa9a058598bb9dd3bedda42cae799c9e34e62f1dc289f355053` |
| Inner npm TGZ | `270564c84c1a5341fe8a56122ccd61274b52e22a52bd493f3afe379986d3ceb5` |
| Shared WASM | `0fd6f3ff68681971659d1f25dd8821308dd01f99300e4137c7b64d84a04d975c` |
| Product lock | `f3e9323e036657a506215dc56fd1f7531af80e6c61e9515a98ed516b2e71b463` |
| Production anchors (28) | `bd884642cf69151739833b0e4489332f7b30d49a0545abaafa982927dc7f739d` |

Rust 1.97.1, wasm-pack 0.15.0, Node 24.18.0, C2PA 0.90.13.
Both packages report 6,969,162 raw / 2,342,130 gzip WASM bytes: 30,838
raw / 157,870 gzip headroom. The ZIP has no install-time hosts; access
remains optional. Its archive bytes differ from P7 despite the matching
WASM digest, so P7 device evidence does not transfer.

## What passed on the exact P12 pair

- Download matched GitHub's outer digest; both inner hashes and all
  extracted product files matched their evidence. Replayed the four
  hosted Chromium/Firefox reports against the exact source: 24/24 each,
  including the synthetic signer only under the test trust configuration.
- On Windows build 26300, Chromium 151.0.7922.34 and Firefox 153.0 each
  replayed 24/24 on the bundled extension lab, including fixture downloads
  and loopback preview. The replay used a copy, not the hosted reports.
  The maintainer source export used
  `git -c core.autocrlf=false -c core.eol=lf archive` to match Linux CI
  bytes; a default Windows export can differ in the fixture catalogue.
  No archive, fixture or trust bytes were rewritten.
- Disposable Brave 159.0.8154.113 passed the installed worker test on the
  extracted ZIP, including exact HTTP/blob/local JPEG parity without
  refetch, revocation fallback, input bounds, document binding, scan
  consent guard, observation expiry and recovery after forced worker
  restart. It seeds a selection and does not exercise the native context
  menu or grant dialogs.
- The exact TGZ passed an offline JavaScript and TypeScript consumer
  installation with package scripts disabled.
- A headless workload attempt on the older rehearsal bundle did not
  complete its synthetic loopback permission prompt. This is a harness
  limitation, not an installed workload result or a product failure.

The verified outer download and evidence are retained locally under
`target/p12-review-17986058257.zip` and `target/p12-review-52135194531/`;
retain a copy outside ignored build caches for ongoing review.

## Hands-on matrix

Use the exact inner extension ZIP, not the outer bundle or a local rebuild.
Before reporting a result, record the inner ZIP digest, full source
revision, OS and browser versions, and whether this was a temporary install.
Use a disposable profile and public fixtures only.

| Target | Native menu and badge | Compare, stale/revoked preview and redaction | Deny, grant, stop and revoke | Full restart / rollback | Keyboard at 200% / screen reader | Installed workload |
|---|---|---|---|---|---|---|
| Windows 11 Brave | Not tried | Not tried manually | Not tried manually | Not tried | Not tried | Not tried |
| macOS Brave | Not tried | Not tried | Not tried | Not tried | Not tried | Not tried |
| macOS Chrome | Not tried | Not tried | Not tried | Not tried | Not tried | Not tried |
| Firefox temporary install | Not tried | Not tried | Not tried | Not tried; temporary add-on needs reload | Not tried | Not tried |

Use the [installed test card](../P4_TESTING.md) and [P9 procedure](P9_INSTALLED_ACCEPTANCE.md#manual-acceptance-matrix)
for the expected results, but use the P12 digest above. A seeded
selection, a headless browser, and a forced worker stop are not a native
menu, permission dialog, or full browser restart. For load checks, record
all three repetitions with 60 images visible, then two 24 MiB blobs,
including elapsed time, memory scope/baseline/peak, examined/overflow and
small-image recovery. A screen-reader result must say what was announced.

For Mac, verify the ZIP with `shasum -a 256 provenance-lens-0.3.0.zip`.
On Windows use `Get-FileHash .\provenance-lens-0.3.0.zip`. Unpack to a new
folder and load the folder with `manifest.json`. Serve the public fixtures
with `node serve_testpage.mjs` from the outer bundle's `extension/offline-lab`,
then open `http://localhost:8917/`. Do not import a test certificate,
change production trust, or test in a daily-use browser profile.

Report pass, fail, blocked, or not tried for each cell. On a failure, include
the public fixture, expected and actual behavior, a short reproduction,
and whether rollback recovered. Do not send images, private URLs or receipts.

## Decision

Run #89 completed green, including the manifest and registry parser smoke
checks (245,881 and 3,346,114 inputs). The
[advisory scans](https://github.com/gwamoniak/provenance-lens/actions/runs/52135194531/job/161211023663)
were non-blocking and both exited 1: the product lock had 12 advisory
matches and five warnings; the separately resolved fuzz lock had 11
matches and two warnings. Record dispositions in P13, not as passing
security checks here.

The private reviewer handoff is not installed-platform or advisory
clearance. The applicable [P8 decisions](P8_DEPENDENCIES.md) and
[P10 release hold](P10_RELEASE_READINESS.md) still apply. No trust/SDK
integration, tag, release, upload to a store, or npm publication.
