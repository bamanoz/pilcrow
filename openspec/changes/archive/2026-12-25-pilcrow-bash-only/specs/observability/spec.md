# observability delta

## REMOVED Requirements

### Requirement: PH-11 · Local observation
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

## ADDED Requirements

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
