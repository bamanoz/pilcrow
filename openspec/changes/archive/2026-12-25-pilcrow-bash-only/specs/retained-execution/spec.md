# retained-execution delta

## MODIFIED Requirements

### Requirement: PH-27 · Retained Bash transport isolation
The Bun host MUST run model Bash in the agent process, including when that process is supervised; no separate model Bash worker is supported. Bash MUST NOT inherit Pilcrow's or a supervising launcher's IPC channel environment; this protection is not a shell sandbox or a guarantee about unrelated descriptors or user-created variable values.

<!-- focused-spec:id=PH-27.ipc-environment -->
#### Scenario: A model Bash child cannot inherit launch IPC variables
- **WHEN** a model Bash call starts in the Bun agent, including a supervised child or a fresh shell after timeout/cancellation
- **THEN** both launch IPC keys (NODE_CHANNEL_FD and NODE_CHANNEL_SERIALIZATION_MODE) are absent from initial shell state and from a normally spawned child, while legitimate inherited variables, ordinary retained shell mutations and invocation-scoped MCP/transcript access still work
- **AND** a real Node child on PATH completes successfully and its shell continuation runs once, without disturbing the live launcher IPC connection

<!-- focused-spec:id=PH-27.bash-lifecycle -->
#### Scenario: In-process Bash preserves the existing lifecycle
- **WHEN** model Bash commands run, time out, are cancelled or are interrupted by an orderly session replacement or CLI shutdown
- **THEN** calls retain state across ordinary success and nonzero exits, drop it on timeout/cancellation/replacement, and interrupt tracked active jobs without replaying calls

## REMOVED Requirements

### Requirement: PH-17 · Retained Bash
**Reason**: Replaced by the Bash-only requirement with the same PH identifier.
**Migration**: Use the replacement requirement in this delta.


### Requirement: PH-18 · Retained Eval
**Reason**: Pilcrow no longer exposes Eval or Codemode.
**Migration**: Use Bash to invoke local interpreters; retained Bash does not retain those interpreter cells.

## ADDED Requirements

### Requirement: PH-17 · Stateful Bash calls
Model Bash calls MUST share the session’s retained shell and preserve the 0.7.1 tool API.

#### Scenario: Retained Bash contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Model `bash` accepts a required string `command` and an optional numeric `timeout` in seconds, with no background job parameters. Calls in a live session share one retained Bash shell. Calls are serialized and retain variables, functions, aliases and options. Each command starts in the Pi session working directory; a `cd` affects only the current command. A normal nonzero exit reports its status without discarding the shell. Timeout or cancellation reports the outcome and the next call uses a fresh shell. Closing, switching or reopening a session does not restore process state from JSONL.

<!-- focused-spec:id=PH-17.shared-environment -->
#### Scenario: Bash preserves inherited-environment edits
- **WHEN** one Bash call changes inherited variables and a later call unsets them
- **THEN** the later call sees the changes and its unset is visible to the next Bash call

<!-- focused-spec:id=PH-17.timeout-reset -->
#### Scenario: Bash starts fresh after a timeout
- **WHEN** a deadline interrupts a running Bash command
- **THEN** it reports a timeout and the next Bash command cannot read the previous shell state
