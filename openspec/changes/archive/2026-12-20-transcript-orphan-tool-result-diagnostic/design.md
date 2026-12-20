## Context

Snapshot parsing checks envelope, source references and message shape before checking tool pairing. The existing batch check distinguishes ordered omissions but currently rejects results without a matching call as generic. Use the same edit rejection path; do not change provider trial/publication or rollback behavior.

## Goals / Non-Goals

- Distinguish a missing call from a missing result or another pairing error without accepting any input that was previously rejected.
- Produce one actionable tool-result notice and predictable diagnostics, regardless of editor or the number of orphan results.
- No automatic repair, retries, extra transcript data, terminal acceptance notices, or private session changes.

## Decisions

1. Pre-index all decoded call IDs (including source-derived/opaque call blocks) in a set, rejecting duplicated call IDs. Track result IDs across the draft and reject duplicates, including duplicate orphan IDs. Only an ID absent from the entire draft is an orphan candidate. Skip such results for the ordered pair check and defer the final decision until all messages have been checked. A call ID present outside the active batch, a result out of order, or a mismatch of names for an ID present in the draft is generic invalid. A single otherwise-valid orphan next to a complete batch is specific; any combination of missing calls and missing results is generic. Envelope or source failures still take precedence. Keep the existing forward ordered cursor for calls; the extra pass and sets scale linearly with the draft. The acceptance set is unchanged: after verification any candidate with an orphan is denied.
2. Return the fixed English text in the existing editing invocation's error result. Match the inverse diagnostic's style so recovery is clear without leaking names or identifiers. Keep the previous projection and ordinary tool tail; do not request an automatic retry.
3. Reuse opt-in local stderr with `PILCROW_DIAGNOSTICS=1`: `context.edit` emits a correlated span and `operation_finished` log with `outcome=denied`, allowlisted `reason=orphan_tool_result`, and existing `pilcrow_operations_total` and `pilcrow_operation_duration_ms` metrics. Correlate with run/operation IDs. The metrics retain their existing fields; success has no denial reason. With diagnostics off, no signals are emitted and the tool's feedback stays identical. No prompts, draft contents, tool names/IDs, paths, or upstream errors are added; operators control access and retention via local stderr. No export.

## Compatibility and rollback

No migration. The missing-result behavior and unrelated denial paths stay intact. Rollback removes the new classification/notice and restores generic rejection; no persisted-format migration or projection repair is required. Archive is a later lifecycle operation: land and reconcile the missing-result delta first, then confirm the combined PH-25 block and explicitly rebind the surviving occurrences before executing current-scope evidence.
