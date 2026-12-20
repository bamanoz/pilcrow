## Why

During [manual transcript compaction](../../../docs/incidents/transcript-compaction-orphan-result.md), a retained suffix started with a tool result and excluded the assistant message that called the tool. Pilcrow correctly rejected the draft, but its generic invalid/stale/oversized notice did not identify how to repair it. The incident was reproduced at the CLI boundary on 0.7.0 and the working source.

## What Changes

- Report an actionable, stable English `orphan_tool_result` error when the only pairing defect is one or more retained results whose calls are absent from the draft.
- Preserve strict validation, the prior projection, and the existing inverse `missing_tool_result` feedback. Duplicates, misplaced results, wrong names and mixed pairing defects still use the generic rejection.
- Reuse opt-in content-free diagnostics; no automatic repair, retry, new telemetry sink, session format, provider protocol, new dependencies, release or deployment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `context-management`: extend PH-25 with one actionable rejection for orphan results.

## Impact

Pilcrow's transcript validator, editing invocation error result, existing diagnostic reason allowlist, context editing guide and PH-25 evidence. The [missing-result change](../2026-12-20-transcript-missing-tool-result-diagnostic/proposal.md) is the working baseline, not part of this scope. Apply may use that existing implementation without archiving it; the native deltas must be reconciled in that order before archival so neither addition is lost.
