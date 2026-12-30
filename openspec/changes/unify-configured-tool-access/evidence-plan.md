## Working binding

Native source: `openspec/changes/unify-configured-tool-access/specs/model-interface/spec.md`. Working scope: `unify-configured-tool-access`. Use the existing registry format, exact native markers, `.focused-spec/evidence.yaml`, and Node runner; no integration change. These exact selectors are enrolled in the working scope.

- `PH-05.native-default-tools` → `node-test::test/bash-settings.test.ts::PH-05 Pi profiles and CLI cannot add model tools`
- `PH-05.fixed-dispatch` → `node-test::test/bash-settings.test.ts::PH-05 replacement Bash is the only direct callable`
- `PH-05.fixed-dispatch` → `node-test::test/bash-settings.test.ts::PH-05 required Bash still honors native tool-call denial`
- `PH-05.restore-bash` → `node-test::test/bash-settings.test.ts::PH-05 restores Bash on reopen without rewriting saved history`
- `PH-46.prompt-catalog` → `node-test::test/configured-tools.test.ts::PH-46 the request meter explains configured tool discovery without listing tools`
- `PH-46.native-dispatch` → `node-test::test/configured-tools.test.ts::PH-46 Bash lists describes and calls configured tools using native Pi dispatch`
- `PH-46.native-denial` → `node-test::test/configured-tools.test.ts::PH-46 unavailable or denied configured tools never execute`
- `PH-46.cli-exclusion` → `node-test::test/configured-tools.test.ts::PH-46 explicit CLI exclusions remove configured tools from all routes`
- `PH-46.bash-excluded` → `node-test::test/configured-tools.test.ts::PH-46 Bash stays available without reopening excluded helper routes`
- `PH-46.live-session` → `node-test::test/configured-tools.test.ts::PH-46 configured tool access follows the live session`
- `PH-46.mcp-isolation` → `node-test::test/configured-tools.test.ts::PH-46 no-mcp preserves configured tools and disables MCP routes`
- `PH-46.diagnostics` → `node-test::test/configured-tools.test.ts::PH-46 configured tool calls emit correlated content-free diagnostics`

## Native observations and independent expected results

- **Selection:** use the built CLI and captured provider declarations. Assert Bash against a literal expectation for unset, omitted, `[]`, and `-bash` defaults in profile and trusted project; untrusted project settings have no effect. Assert a CLI allowlist omitting Bash, `--tools -bash`, and exact `--exclude-tools bash` retain only Bash with a startup notice. Verify the existing fixed-dispatch scenario as an independent control.
- **Restore and authorization:** reopen a session saved with no active tools, check the old assistant reply and byte-identical history prefix, and require a new Bash marker. Separately deny Bash with a Pi hook under `--no-tools`; require the denial and no marker.
- **Hint:** inspect the actual provider request. Assert the fixed guidance appears exactly once next to `[pilcrow meter]`, with no configured metadata in the hint or system prompt. Check the searchable catalog separately via `pc tool list`, the absence of the hint for undiscoverable or excluded tools, and that the hint does not enter session history.
- **Dispatch:** use the real CLI and built fixture provider to invoke all three shell subcommands in model Bash. Independently assert a literal schema and fixture response with text and nested JSON, including nonempty structured failure output. Assert the native tool execution event has the Bash parent and the fixture receipt records one execution per valid call. Assert Bash remains the only provider-declared execution tool throughout these requests.
- **Denial:** try malformed JSON/schema violations, unknown, inactive direct, excluded, model-only, hidden, untrusted, and fixture-hook-blocked cases; assert nonzero, no handler receipt, and out-of-session rejection.
- **CLI exclusion:** run a matched/unmatched matrix with the same configured fixture: without exclusion it can be described and called; with `--exclude-tools` by exact name and by Pi wildcard it is absent from the provider declarations, `pc tool list`, while `describe` and `call` by the exact canonical name fail with no handler receipt. Test direct and deferred targets and a tool registered after startup. An explicitly named, non-excluded deferred tool can still be described and called.
- **Bash exclusion:** run the eligible extension fixture with exact Bash exclusions, patterns, a mixed exclusion, and `*`. Assert Bash executes with a single notice on stderr; other matching tools cannot execute, and nonmatching tools stay available.
- **Lifetime:** through live session reload/replacement, replace one configured fixture with another. Assert the old name is absent from the next list, new name runs, and the old lease no longer works. Independently assert extension-local state survives separate Bash invocations but is fresh after reload.
- **MCP isolation:** run with native fixture MCP configured and independent extension fixture under `--no-mcp`; assert no server start receipt or MCP helper visibility, and one independent extension execution. Preserve existing native MCP selectors as regression controls.
- **Diagnostics:** for known success and denial correlate span, count, latency and log via run/operation IDs; assert no fixture name, arg/result sentinel, path or credential and no such lines when diagnostics are off.

Pi 1.10 auto-discovers `.js` and `.ts` extension entry files; use a native discoverable file for profile and project fixtures rather than supplying a temporary `-e` extension. Pi may auto-activate direct registrations, so a native session hook makes the inactive-direct fixture inactive; a separate case keeps a model-only declaration active. Supply exclusions in one comma-separated flag (the pinned parser replaces earlier occurrences). Use invalid arguments that Pi cannot coerce to the schema, not a number in a string field.

## Verification and sensitivity

After approval run `openspec validate unify-configured-tool-access --strict`, project `npm run spec:validate`, `npm run spec:verify`, and `npm test` against an explicitly identified working snapshot; run each named scenario in this working scope. In a disposable build, independently remove Bash from configured defaults, leave the helper hint visible after Bash exclusion, put the hint in the system prompt, expose a normally excluded tool through the new helper, and bypass native nested dispatch in controlled fixture-only regressions; require each relevant exact test to fail for its stated observation. Restore exact source hashes and verify again. If another working change blocks repository-wide validation, report that separately; do not edit unrelated scopes or count a planned/filtered result as runtime evidence.
