# Design

## Context

`src/transcript/snapshot.ts` validates each retained assistant tool-call batch against its results. `src/transcript/coordinator.ts` currently maps draft-read failures to the same generic message and the `invalid_manifest` reason. It already has a path to append a text block and set `isError` on the editing invocation's result; this work uses that path rather than adding a new request notice or tool.

## Goals / Non-Goals

- Identify omissions for any historical tool, including partial omissions from parallel batches, on both model Bash and Codemode edit routes.
- Do not identify the individual call in the public diagnostic. Do not change which drafts are accepted, relax pairing, silently repair history, or change notices for stale, malformed, oversized, conflicting or provider-rejected edits.

## Decisions

1. Classify `missing_tool_result` only after envelope, source and message validation. Within each assistant batch, match retained results to expected `(id, name)` pairs in order. A strict ordered subsequence, including no results at all, indicates omissions. Use a forward cursor over the expected calls without rescanning; defer reporting omissions until the entire draft has been checked. Unexpected, foreign, mismatched, reordered or duplicate results or calls retain the existing generic error, including when another batch has a missing result. Preserve the current pairing verdict for all inputs. The existing trial/publication validation and rollback paths remain intact.
2. Carry a closed rejection reason through draft reading. For this reason only, append the exact English text in the spec as an `isError: true` tool result for the editing invocation, preserving its existing output. The bracketed code is stable and visible in the text seen by the model; the contract does not rely on provider-specific structured metadata. Do not interpolate tool names, IDs, paths, revision, arguments, or raw exceptions. All other draft-read failures keep their existing generic text and reason. The separate transient conflict and provider rollback notices are unchanged.
3. Reuse opt-in `context.edit` signals on local stderr (`PILCROW_DIAGNOSTICS=1). Correlate the span, `pilcrow_operations_total`, `pilcrow_operation_duration_ms`, and `operation_finished` log using existing run and operation IDs. The span and completion log use `outcome=denied` and allowlisted `reason=missing_tool_result`; metric shape is unchanged. An accepted edit still emits success with no rejection reason. No draft content, identifiers, paths, tool names, or upstream errors are added. Diagnostics disabled means no such signals; the operator controls stderr retention. No export.

## Risks / Trade-offs

Narrow classification avoids misleading repair advice on corrupt or stale drafts. The generic fallback deliberately remains for other malformed pairings. Test with a loopback provider through the real CLI so a typed validator error alone cannot be mistaken for model-visible feedback.
