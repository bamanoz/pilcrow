# Bash-only 0.9.0 verification

Worktree: CC/.pilcrow-0.9.0, branch and package 0.9.0, base c85d44b with the Bash-only working changes. This is source verification, not publication or installed-artifact qualification.

- `npm run spec:validate`: 12 native items, 84 enrolled scenarios, 91 concrete targets.
- `npm run spec:verify`: 80 PASS, including both working scopes.
- `npm test`: 111 PASS, 3 skipped (Docker candidate, standalone archive, real Windows ConPTY), 0 failed.
- Each changed reference was observed in the real CLI. Eleven disposable emitted-build probes produced PASS → assertion FAIL → byte-exact restore → PASS. The unchanged replacement/direct-policy selector passed as a regression control.

| Reference | Controlled regression |
| --- | --- |
| PH-05.native-default-tools | Remove forced Bash in resolved defaults |
| PH-45.presets | Always render Unicode; Nerd Font case detects the wrong glyph |
| PH-45.unicode-default | Fall back to ASCII |
| PH-46.bash-excluded | Advertise the route when Bash is excluded |
| PH-46.cli-exclusion | Drop matching configured-tool exclusions before Pi session construction |
| PH-46.diagnostics | Suppress configured dispatch diagnostics |
| PH-46.live-session | Reuse the pre-reload catalog |
| PH-46.mcp-isolation | Ignore native MCP opt-out |
| PH-46.native-denial | Report successful execution for a fixture-denied call |
| PH-46.native-dispatch | Return fixture success without entering Pi; nested execution event disappears |
| PH-46.prompt-catalog | Remove the configured catalog |

The Pi prompt's selected tools also affect live activation. Preserve the provider declaration and top-level dispatch projection separately so direct extension tools remain eligible for nested dispatch without being directly model-callable.

Release, deployment, spec archival and artifact qualification were not performed.

## Follow-up: request hint instead of system catalog

The operator asked for the same discovery pattern as MCP. The fixed command hint now shares the request-local meter message, with no tool metadata in that hint or the system prompt. The CLI and live dispatch remain unchanged. The prior section records the pre-amendment snapshot.

Build, strict OpenSpec and strict scoped Focused Spec validation passed. The working scope returned 10 PASS with no skips/errors; the configured-tool and MCP native suites returned 15 PASS. Four isolated emitted-build probes verified the changed assertions: move the hint back to the system prompt, drop the matching CLI exclusions, show the hint without Bash, and cache the old configured list across reload. Each changed the baseline pass to the expected assertion failure and passed after byte-exact restoration. No release, installed launcher change, or owner-wide qualification rerun for this bounded follow-up.
