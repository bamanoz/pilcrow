# Report missing tool results in transcript edits

## Why

A manual compaction cut retained a Bash call but removed its historical result. Pilcrow correctly rejected the draft, but the generic error did not explain how to fix it. The same failure is possible for any tool in the transcript.

## What Changes

- Return an actionable English diagnostic with stable `missing_tool_result` code when an otherwise valid transcript edit omits one or more results for retained calls.
- Keep the edit rejected and the previously accepted projection intact. Do not repair history, replay tools, or retry automatically.
- Record the denial with the existing opt-in local `context.edit` diagnostics, without transcript content.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `context-management`: add a specific rejection diagnostic to PH-25 while preserving existing edit, rollback, and commit behavior.

## Impact

Pilcrow transcript validation, editing-invocation tool result, existing diagnostic reason allowlist, and executable PH-25 CLI coverage. No provider, session format, tool declaration, dependency, deployment, or localization changes.
