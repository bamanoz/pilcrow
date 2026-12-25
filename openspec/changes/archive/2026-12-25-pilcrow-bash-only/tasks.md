## 1. Tool surface and removal

- [x] Verify the pinned Pi SDK's extension and tool-registration paths through native pc startup and session replacement. Add the provider allowlist and preserve native Bash replacement; cover Pi settings, trusted project settings, CLI selection, reload and Bash replacement.
- [x] Remove Codemode runtime, references in live help and prompts, dispatch, bridge, UI, diagnostics and obsolete tests. Preserve ordinary extension lifecycle and the Bash MCP helper and authorization path.

## 2. Transcript and compatibility

- [x] Accept complete valid edits at ordinary Bash completion, including nonzero exit; keep the real tool result, cancellation/timeout boundaries and already required rollback behavior.
- [x] Preserve the released Bash input schema and retained shell guarantees. Bump package metadata to 0.9.0 and verify the frozen dependency lock (Bun does not store the root version). Update active docs; preserve historical records.

## 3. Evidence and release boundary

- [x] Apply the exact changed-boundary checks in acceptance.md and reconcile existing evidence with the Bash-only requirement/scenario deltas. Remove obsolete links without dropping unaffected coverage.
- [x] Run OpenSpec strict validation, the working Focused Spec scope, the full owner test suite, and an isolated local package smoke on Bun. Confirm actual wire declarations and native MCP opt-out, not merely successful CLI exit.
- [x] Archive only after the working scope passes, then reconcile bindings and verify the surviving current scope. Leave the local branch and report the evidence; do not publish or launch a paid benchmark.
