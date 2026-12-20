# Tasks

## 1. Establish executable evidence

- [x] 1.1 After approval, add the exact top-level regression in `test/context-transcript.test.ts`, following `evidence-plan.md`. Append the proposed scope to `.focused-spec/evidence.yaml` with the now-resolving selector; leave existing scopes unchanged. Demonstrate red on the generic notice on the existing working tree.
- [x] 1.2 Extend `test/context-primitives.test.ts` with the defined classification and unchanged acceptance controls. Preserve pre-existing tests and fixtures.

## 2. Apply the diagnostic

- [x] 2.1 In `src/transcript/snapshot.ts`, distinguish otherwise valid orphan-only cuts from ordered result omissions and generic failures. Keep validation at draft and trial boundaries and do not change which candidates are accepted.
- [x] 2.2 In `src/transcript/coordinator.ts`, route the fixed notice through the existing editing-invocation error result. In `src/diagnostics.ts`, add the closed reason to the existing reason type and allowlist. Do not alter unrelated notices, telemetry or session paths.
- [x] 2.3 Update `docs/usage.md` with the orphan code, safe repair and unchanged-context behavior; update `docs/incidents/transcript-compaction-orphan-result.md` additively with the applied scope and verified results, retaining 0.7.0 history.

## 3. Verify and hand off

- [x] 3.1 Follow the CLI, telemetry, regression-sensitivity and exact restoration checks in `evidence-plan.md`. Run the affected scope and project-wide gates, reporting any unrelated gate failure without changing the blocking scope.
- [x] 3.2 Record the verification and working-tree limits in this task list and the CC handoff. Do not archive either OpenSpec change, release, or deploy during this apply.

## Verification on the source working tree

- Baseline: Pilcrow 0.7.0 source checkout based on `5958bfa` with the uncommitted predecessor change. No installed binary override and no live provider or real session.
- The new exact Node selector failed before the runtime change on the generic notice in both editors. After the fix, the exact Focused Spec case passed. In a disposable copy, mapping only the orphan notice back to generic failed that same assertion in both editors; the real source file and generated coordinator were byte-identical across that probe. The rebuilt original passed the exact case again.
- Selected strict validation: 13 items / 19 unique targets; selected full execution: 13 PASS, no failures, skips or errors. The lower-level transcript primitive suite had 4 PASS.
- `npm run spec:validate` and `npm run spec:verify` passed. The default parallel `npm test` reported 110 PASS, 7 failures in terminal/interactive checks, and 4 skips; those same seven tests passed with `--test-concurrency=1`. On the same rebuilt CLI, the complete `node --test --test-concurrency=1 dist/test/*.test.js` run passed 117 tests, with zero failures and four skips (exact Docker/standalone artifacts not selected and Windows ConPTY unavailable). The parallel failure is not reproduced in the serial run; no root cause is claimed.

Handoff: CC `records/657ca5d6e2aeca15d4477033297fc489.json`. The checks cover the source working tree; no installation, deployment, release, or archive was performed.

## Apply file boundary

Runtime: `src/transcript/snapshot.ts`, `src/transcript/coordinator.ts`, `src/diagnostics.ts`. Tests: `test/context-transcript.test.ts`, `test/context-primitives.test.ts`. Evidence: `.focused-spec/evidence.yaml`. Documentation: `docs/usage.md`, `docs/incidents/transcript-compaction-orphan-result.md`, and `openspec/changes/transcript-orphan-tool-result-diagnostic/tasks.md` (completion). The build writes the untracked `dist/` output. CC handoff uses `./ops/cc record` in the CC checkout. No test runner/configuration changes, no canonical spec edits, no edits to the predecessor change, and no deployment in apply.
