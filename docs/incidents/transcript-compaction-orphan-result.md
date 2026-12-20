# Manual compaction retained a tool result without its call

## Incident — 2026-12-19

A Codemode edit replaced the prefix with a summary and kept the last five of 169 snapshot messages. The retained suffix began at zero-based index 164, a tool result whose matching call was in the excluded assistant message at index 163. Pilcrow rejected the edit with `Invalid, stale, or oversized transcript edit. The previous context is unchanged.` The snapshot was about 1.1 MB, below the 64 MiB cap; the confirmed pairing violation is sufficient to explain the rejection.

The corrected edit kept a text summary and selected messages without retaining partial tool batches. The next Codemode invocation saw nine messages (seven retained plus the preceding edit invocation and its result), confirming adoption. This was a manual transcript edit, not Pi’s automatic compaction. See [safe suffix selection](../usage.md#context-and-diagnostics).

## Diagnosis and verification

[`validateToolBatches`](../../src/transcript/snapshot.ts) rejects a result with no matching call in its batch as `invalid_manifest`. The [edit coordinator](../../src/transcript/coordinator.ts) maps that reason to the generic rejection. This is the inverse of the [existing missing-result change](../../openspec/changes/archive/2026-12-20-transcript-missing-tool-result-diagnostic/proposal.md), which covers a retained call whose result is absent.

A synthetic Bun probe against the Pilcrow working tree based on `5958bfa` confirmed, in three runs, that a result without its call yields `invalid_manifest`, a call without its result yields `missing_tool_result`, and retaining or removing the entire batch passes pairing validation. That probe checked the validator only; it did not run CLI acceptance or verify a fix.

### CLI reproduction

A temporary Node test used the scripted loopback provider with the installed standalone Pilcrow 0.7.0 and with the source CLI (Bun 1.4.4, working tree based on `5958bfa` with uncommitted changes). Both runs passed. The probe seeded a historical Codemode call and result, then submitted three snapshot rewrites:

| Edit | Installed 0.7.0 | Source working tree |
| --- | --- | --- |
| Remove the call, leave its result | Generic notice; `denied / invalid_manifest` | Same |
| Remove the result, leave its call | Generic notice; `denied / invalid_manifest` | Actionable `missing_tool_result` notice; `denied / missing_tool_result` |
| Remove the whole call/result batch | Accepted | Accepted |

For the orphan-result cut, the JSON tool event marked the edit as an error and the next provider request retained the original history (excluding the generated meter and the current edit call/result from the comparison). For the full-batch cut, the next request contained the replacement prefix and neither the historical call nor its result. Diagnostic stderr contained no test transcript text or checked call IDs. This used synthetic history and no external provider or live session. It confirms the current behavior, not a fix.

## Recommended follow-up (not implemented)

Plan a distinct, actionable diagnostic for a result whose call is absent (working name: `orphan_tool_result`). Tell the editor to restore the complete batch or remove the result together with the rest of that batch. Keep the rejection and the previous context unchanged; do not repair the draft or retry automatically. Keep transcript contents and tool call IDs out of diagnostic output. Confirm how duplicates, wrong names, and out-of-order results are classified rather than treating all pairing violations as this case.

After planning approval, start with a CLI regression for the orphan-result cut that checks the notice and unchanged context, then check that a corrected cut is accepted and that the missing-result diagnostic stays distinct. No runtime code, deployment, or release was changed for this incident.

## Applied follow-up — 2026-12-20

The approved [OpenSpec change](../../openspec/changes/archive/2026-12-20-transcript-orphan-tool-result-diagnostic/proposal.md) adds a fixed `[orphan_tool_result]` notice for an otherwise valid draft containing a result whose call is absent. Pilcrow rejects the draft and tells the editor to restore the complete tool batch or remove it in full; it does not repair or retry the edit. The accepted context stays unchanged. A retained call whose result is missing still yields `[missing_tool_result]`; malformed drafts and mixed pairing defects still yield the generic rejection.

The rebuilt source CLI reproduced the original generic response on both Codemode and Bash before the change. The exact Focused Spec scenario passed after the fix and failed on the original notice when only that notice was reverted in a disposable copy. The complete PH-25 scope passed (13 scenarios, 19 unique targets). Loopback tests verified unchanged request history and no denied revision, successful whole-batch removal, correlated content-free diagnostics, and identical Bash feedback with diagnostics disabled. See the [implementation checklist](../../openspec/changes/archive/2026-12-20-transcript-orphan-tool-result-diagnostic/tasks.md) for project-wide verification. No released binary, deployed service, or live transcript was changed by this follow-up.
