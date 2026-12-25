# observability Specification

## Purpose
Provide a request-local context meter and opt-in local structured diagnostics without exporting user content.

## Requirements

### Requirement: PH-10 · In-context meter
Ordinary provider requests MUST carry one current meter, outside persisted history.

#### Scenario: In-context meter contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

After a completed turn and before the next ordinary provider request, deliver exactly one current meter in the model input: completed-turn count, context tokens/window when available, cumulative input/output/cached tokens for the session, cost when known, and elapsed time. Counters survive reopen via Pi's session accounting; elapsed time measures the current run with a monotonic clock. When Pi cannot estimate context just after compaction, or cost is unavailable, mark the value unknown rather than giving a false zero. Do not accumulate meter lines in provider context or write them into the conversation history. The meter is not a TUI-only indicator.

#### Scenario: Each ordinary request carries one fresh meter
- **WHEN** an ordinary provider request follows a completed turn
- **THEN** the request gets one current meter, which is not written to session history

### Requirement: PH-11 · Bash-only local observation
Opt-in local diagnostics MUST correlate outcomes without logging protected contents.

#### Scenario: Local observation contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

With `PILCROW_DIAGNOSTICS=1`, stderr contains correlated local spans, outcome counts and durations for runs, provider turns, Bash, tool denials, context operations and live MCP calls. No diagnostics contain prompts, source, commands, arguments, results, paths, credentials or raw provider errors. With diagnostics off, Pilcrow emits no such events and exports no telemetry.

<!-- focused-spec:id=PH-11.diagnostics-rename -->
#### Scenario: The diagnostic opt-in controls local structured output
- **WHEN** a CLI run receives `PILCROW_DIAGNOSTICS=1`, or runs with only the former opt-in variable or with canonical diagnostics disabled
- **THEN** only the canonical opt-in produces diagnostics, and its correlated run and metrics use the Pilcrow identifiers without emitting former identifiers
