# Evidence plan

Planning only. Keep the selected OpenSpec Markdown parser, registry adapter and Node runner (Focused Spec 0.11.0). Use the inline ID marker already in the delta, with a scope-local row in `.focused-spec/evidence.yaml`. Do not edit the registry in planning. Append exactly the following scope during apply once the new top-level test exists. The 12 unchanged rows are copied from the working baseline, including each AND member in order; no pre-existing scope or selector changes.

```yaml
  transcript-orphan-tool-result-diagnostic:
    PH-25.bash-rewrite:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 adopts a complete Bash transcript rewrite and stock Pi resumes it"
    PH-25.codemode-parity:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 gives both Codemode languages the same writable transcript and stock handoff"
        - "node-test::test/context-transcript.test.ts::PH-25 shares the cell path with nested Bash and removes it before the next request"
    PH-25.replay-compaction:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 replays transcript revisions into native overflow compaction"
        - "node-test::test/context-transcript.test.ts::PH-25 feeds the edited branch to native threshold compaction"
    PH-25.stock-resume:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 adopts a complete Bash transcript rewrite and stock Pi resumes it"
    PH-25.denial:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 RPC abort removes an abandoned edit and replacement sessions remain editable"
        - "node-test::test/context-transcript.test.ts::PH-25 does not adopt a rewrite from a nonzero Bash invocation or a failed Eval cell"
        - "node-test::test/context-transcript.test.ts::PH-25 rejects two independently edited files from a parallel native tool batch"
        - "node-test::test/context.test.ts::PH-08 rejects invalid edits and rolls back a failed parent without touching sibling history"
    PH-25.rollback:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 restores the last accepted transcript after provider rejection"
        - "node-test::test/context-transcript.test.ts::PH-25 does not classify an unrelated HTTP 400 as rejected history"
        - "node-test::test/context-transcript.test.ts::PH-25 keeps the working revision across native transient retry"
    PH-25.edit-feedback:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 rejects two independently edited files from a parallel native tool batch"
        - "node-test::test/context-transcript.test.ts::PH-25 restores the last accepted transcript after provider rejection"
        - "node-test::test/context-transcript.test.ts::PH-25 does not classify an unrelated HTTP 400 as rejected history"
        - "node-test::test/context-transcript.test.ts::PH-25 keeps the working revision across native transient retry"
    PH-25.terminal-notice:
      evidence:
        - "node-test::test/resume.test.ts::PH-25 shows a terminal notice only for an accepted rewrite"
    PH-25.crash-cleanup:
      evidence:
        - "node-test::test/transcript-cleanup.test.ts::PH-25 reaps a killed edit without touching a live session or native history"
        - "node-test::test/transcript-cleanup.test.ts::PH-25 reaps only verified publication staging files"
    PH-25.diagnostics:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 reports correlated content-free transcript outcomes"
    PH-25.context-env-compat:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 scopes the canonical Bash context path to eligible invocations"
        - "node-test::test/context-transcript.test.ts::PH-25 shares the cell path with nested Bash and removes it before the next request"
    PH-25.missing-tool-result:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 reports missing transcript tool results without committing the edit"
    PH-25.orphan-tool-result:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 reports orphan transcript tool results without committing the edit"
```

## CLI regression contract

Add one top-level `node:test` declaration with the exact title shown above. Use the existing scripted HTTP loopback fixture and a real rebuilt `pc --mode json`; no live session, remote service or mock classifier. Execute the following two runs inside that test, with isolated sessions:

| Run | Editing invocation | Diagnostics | Scripted edits (in order, each followed by one completion) |
| --- | --- | --- | --- |
| A | JavaScript Codemode via `context_path()` | On | Orphan cut, result-only removal (inverse), malformed JSON (generic), then whole-batch removal (success) |
| B | Direct Bash via `PILCROW_CONTEXT_FILE` | Off | Orphan cut |

1. In each run use a completed historical Codemode call with a unique ID and result sentinel, followed by a plain assistant completion. Start each edit on a new prompt; check the seed call ID and its matching result before writing the draft. Orphan cut deletes only the assistant call message and replaces the first user message with a draft-only sentinel; inverse removes just the result; repair deletes the complete call/result batch and sets the replacement prefix. The malformed edit writes non-JSON.
2. For the orphan cutoff assert the exact literal notice in the delta is the last line of both the editor event and outgoing tool result, and `isError` is true. Compare provider-facing messages before and after denial, excluding the generated meter and the current edit call/result, to prove the original prefix and complete historical batch remained intact. Assert the expected request count and no accepted revision from the denied edit; no replay or automatic retry. Do not count editor input arguments as part of the diagnostic.
3. For control outcomes assert the existing exact `missing_tool_result` and generic strings, unchanged history after denial, then successful repair uses the new prefix without the original prefix or the historical call/result. On stderr match the ordered `context.edit` span outcomes (orphan denial, inverse denial, generic denial, success), and match the log and both metrics by run and operation IDs; assert exact metric names and a nonnegative duration. Diagnostic stderr and the fixed notice must omit the seed content, draft text, call IDs, and private path; assert no `context.edit` records for run B while its notice is identical.
4. At the lower layer extend `test/context-primitives.test.ts`: assert orphan-only (one or several) including an orphan next to an unrelated complete batch; generic for a known ID outside the active batch, reordered results, wrong tool name, duplicate results or calls, and mixed omissions; unchanged `missing_tool_result` for the existing inverse cases; preserve whole-batch retention/removal. Keep these as native controls, not another scenario binding.

## Verification and lifecycle

With `PILCROW_BIN` unset, build and run the new exact Node title before the runtime change: it must fail on the old generic notice. After implementation run `npm test`, `npm run spec:validate`, `npm run spec:verify`, targeted strict validation (`focused-spec validate --root . --scope transcript-orphan-tool-result-diagnostic --strict`), and exact Focused Spec execution (`focused-spec run --root . --scope transcript-orphan-tool-result-diagnostic --scenario PH-25.orphan-tool-result`); run the complete new scope after building. Use the installed project CLIs and request Focused Spec verify guidance before execution. If full gates remain blocked by unrelated standalone-delivery bindings, report the blocker and scoped results separately; do not modify other changes.

For sensitivity, temporarily map only `orphan_tool_result` back to the generic notice at the edit-result boundary in `src/transcript/coordinator.ts`. After the exact rebuilt case fails on the notice, restore and verify the precise pre-mutation file bytes, rebuild and rerun the exact case and the affected scope. Keep the sensitivity mutation off the deployed CLI.

No archive during this apply. Before a later archive, reconcile both PH-25 deltas in dependency order via OpenSpec, explicitly move the surviving new binding into `current`, preserve the inherited selectors and execute the current scope per the native workflow.
