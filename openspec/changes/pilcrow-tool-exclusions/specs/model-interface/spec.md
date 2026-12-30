## ADDED Requirements

### Requirement: PH-47 · Invocation-scoped tool exclusions

Pilcrow MUST combine all working CLI occurrences of `--exclude-tools` and `-xt` into one invocation-scoped denylist using Pi's canonical names and `*` patterns. Except for the required `bash` tool, exclusions MUST take precedence over settings and CLI tool selection for model and stock helper access, including after reload and session replacement.

<!-- focused-spec:id=PH-47.accumulation -->
#### Scenario: An added exclusion does not undo a previous exclusion
- **WHEN** a working invocation supplies multiple occurrences, mixing exact names and patterns, and keeps stock Bash available
- **THEN** matched configured and MCP tools are absent from discovery and do not resolve or execute by exact name through their Bash helpers, including configured tools registered on reload; an unaffected tool remains usable and a server with excluded tools can still connect

<!-- focused-spec:id=PH-47.invalid-value -->
#### Scenario: A missing or empty denylist is an argument error
- **WHEN** a working launch supplies `--exclude-tools` or `-xt` with no value, a following flag or `--` instead of a value, or a comma-separated value with no nonblank entries
- **THEN** Pilcrow exits nonzero with a usage diagnostic before starting a session or submitting a provider request

<!-- focused-spec:id=PH-47.resume -->
#### Scenario: The printed quit command retains the denylist
- **WHEN** a saved interactive session launched with multiple exclusions prints its quit command and the operator uses it to resume
- **THEN** the command reopens that session with the same denylist, preserving literal wildcard patterns; Bash remains available with a startup notice, while exclusions continue to apply to other matching tools. Tool exclusions do not sandbox the shell or change persisted settings
