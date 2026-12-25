# Verification

Source: CC `.pilcrow-0.9.0`, branch/package `0.9.0`, base `c85d44b` with existing working changes, Pi `1.10.0`, Bun `1.4.4`, macOS. Verified the emitted source launcher (`PILCROW_BIN` unset), not the active standalone preview.

- `npm run spec:validate`: 13 native items passed; 87 Focused Spec items and 95 exact targets resolved.
- `focused-spec run --root . --scope pilcrow-tool-exclusions` after build: three scenarios, four exact test targets passed. Includes configured-tool reload and Bash helper list/schema/call, selective and full MCP tool exclusion with the connection intact, malformed arguments before inference, and a real PTY quit and reopen.
- `npm run spec:verify`: passed; an initial tool call with a 180-second ceiling timed out, and the same check completed using a longer ceiling.
- `npm test -- --test-concurrency=2`: 115 passed, zero failed, three skipped (no standalone archive or Docker candidate selected; Windows ConPTY unavailable). The subsequent explicit no-trust fixture flags and help assertion were exercised in the final exact evidence run.
- Isolated emitted-build sensitivity: retaining only the last exclusion exposed `fx_exact` and MCP `echo` in the two selected catalogs; ignoring malformed values changed the expected exit status; omitting the quit suffix made the PTY hint assertion fail; removing repetition wording made the help assertion fail. Exact byte restoration passed the same tests and matched the original hashes. The first isolated PTY attempt hit a trust prompt from the relocated fixture; a fixture-only `--no-approve` made the test independent of that setup. Disposable probe directories were removed.

No release, installed launcher change, archive, or real Windows runtime qualification. A later release or local rollout must select and verify its own artifact.
