# P2 maintenance implementation — 2026-12-20

## 2026-12-26 validation update

Push only `codex/p2-validation` to exercise normal CI, the scheduled audit and parser commands, and a read-only upstream preview. The preview fetches the official list into its disposable checkout and runs the same SDK version/compatibility check used by the draft workflow. It cannot push branches or open drafts. The simulated handoff tests cover draft recovery and denial; live PR creation and default-branch scheduling remain outside this rehearsal. Inspect each audit result separately, even on a green run. Fuzz logs and lock hashes are retained under per-target run directories.

The reviews below describe the initial trials. The separate local trust worktree now holds sequence 9 (38 certificates; 12 additions and two removals vs the reviewed 28). The SDK worktree resolved the original size failure by using opt-level=z only during WASM packaging. Both packaged 0.92.10 engines measured 6,262,061 raw and 2,400,243 gzip and passed the offline lab in Chromium and Firefox. Neither change is present on the validation branch. Genuine issuer samples, historical timestamp policy, human sign-off and a combined retest remain required before release.

## Original trial

The [P0/P1 push run](https://github.com/gwamoniak/provenance-lens/actions/runs/50651722953) succeeded on `54245dd`, including the installed-worker step. GitHub skipped the optional model and scheduled jobs on that event. All three P2 changes start from that commit and are independent.

| Branch | Scope |
|---|---|
| `codex/p2-maintenance` | Repair audit/fuzz reporting, recover review handoffs, validate candidate PEM without altering trust, and apply compatible dependency patches. |
| `codex/p2-trust-review` (`ec9eff2`) | Official sequence 8 certificate data and standalone review packet. Unapproved by the normal packaging gate. Unchanged SDK and lock. |
| `codex/p2-sdk-review` (`d1571fb`) | Exact SDK 0.92.8 API/lock/receipt trial. Unchanged shipped trust. Native and WASM fixture tests passed, package size gate failed. |

## Maintenance evidence

- The root lock now selects serde_json 1.0.157, url 2.5.9 and rustix 1.1.6. SHA-256 `fa168ffad51f0d8d46baafd4e94f7e5155d7c2622163811c0466f45302d041d92`. Against the same RustSec database, 16 advisory matches fell to 12 and six warnings to five. Audit remains advisory. The independently resolved fuzz lock had 15 matches and four warnings. No audit ignores were added.
- The [investigation](P2_INVESTIGATION.md) records the disposition and owners of the remaining dependency families. The optional tract family remains unchanged pending its own coordinated upgrade and approved ONNX fixture. Crypto dependencies and ZIP constraints need separate review. The SDK trial is not a blanket resolution, particularly for dependencies still used independently by the log tool.
- The standalone SDK trial had seven advisory matches and six warnings against the same database. It removes the eight old ZIP matches and the old crypto-bigint match. It retains curve25519-dalek 4.x via independent dependencies, RSA, and the JSON/URL/tract versions from its own baseline. These figures do not represent a combined candidate.
- Actionlint 1.7.12 passed. Local simulations covered unchanged, malformed and unreadable upstream PEM; atomic replacement; package digest and duplicate handling; a new review branch, existing branch, existing review, denied draft and remote lookup failure. The simulations never contacted GitHub.
- The installed package with the maintenance lock passed all 12 WASM fixtures and input-limit/recovery tests (6,970,352 raw and 2,321,748 gzip bytes). The installed Brave and Chromium tests passed against its extracted archive. Production certificate content is unchanged.
- Fedora WSL with Rust 1.97.1 passed strict Clippy, the locked workspace suite (69 tests passed; the optional model test was ignored) and the reduced-feature suite (43 passed). The registry fuzz target ran 4,581,944 inputs in 61 seconds and its final reporting script exited 0.
- Nightly 1.103.0 and cargo-fuzz 0.13.2: libFuzzer completed 54,602 manifest inputs in 310 seconds without a reported finding. Editing the wrapper during the run invalidated the parent shell's reporting command after libFuzzer finished. A separate isolated run through the final wrapper used the same binary and completed 1,854 inputs in four seconds, with a correct summary and exit 0. The complete log is under `fuzz/artifacts/manifest_parsing/run.log`. Both targets used the separate fuzz lock, SHA-256 `c453a3b483cb12ae68214dcf68ddb6fe8a667241c14e6e55135e6a750965f98c`.

## Remaining review and rollout

Run the P2 workflows on a maintainer-authorized ref before relying on scheduling. The workflows can create draft reviews when dispatched; review, permission changes and merge are not implied. For the trust candidate, obtain genuine signed samples and review historical Verimago timestamps before approving the new digest. For the SDK candidate, review the validation and dependency changes, and address the package size failure without weakening the gate. The Binaryen build fits the raw limit but exceeds the gzip budget by 79,916 bytes. The earlier approval record remains scoped to the prior baseline.
