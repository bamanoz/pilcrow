# model-interface delta

## MODIFIED Requirements

### Requirement: PH-04 · Minimal prompt
The provider prompt MUST contain only the Pilcrow instructions and allowed Pi context and metadata.

#### Scenario: Minimal prompt contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Given a new prompt, the model receives at most 200 words of Pilcrow-authored prose explaining autonomy, the retained Bash tool and its conditional MCP discovery route, context editing, the meter and completion by replying without a tool call. The prompt describes transcript editing in system instructions outside the editable conversation, including automatic adoption and preserving the task, constraints, key decisions, evidence, and next steps in a rewrite. It assigns the agent ownership of its approach and directs it to work accurately and efficiently. When editing is available, it also assigns the agent ownership of context and tells it to trim or summarize spent output after substantial steps before continuing. It explains how to use the request-local meter to monitor context. At completion it asks for the result and, when applicable, the artifact location. Only interactive terminal sessions include short progress guidance in the user’s language; print, JSON, and RPC do not. It advertises only currently eligible access routes and never advertises the former `context_memory` callable. Pi's stock instructions and undiscovered workspace text are absent. Pi-discovered `AGENTS.md` or `CLAUDE.md` files are included by default in native discovery order; `--no-context-files` opts out. Automatic prompt-template injection remains disabled. Discovered context files and Pi-generated tool, MCP, and skill metadata do not count toward the Pilcrow prose limit.

<!-- focused-spec:id=PH-04.context-files -->
#### Scenario: Project context uses Pi discovery and opt-out
- **WHEN** Pi discovers both profile and project instructions
- **THEN** the provider receives them in native order by default and neither when context files are disabled

<!-- focused-spec:id=PH-25.prompt-access -->
#### Scenario: The model sees only the available transcript access routes
- **WHEN** an ordinary request is built with or without an eligible Bash edit route, including after a rewrite and reopen
- **THEN** the system prompt explains how to use the meter and how to conclude in all cases; when at least one edit route is available, it also explains automatic adoption and carrying forward the task, constraints, key decisions, evidence, and next steps, advertises `$PILCROW_CONTEXT_FILE` only for eligible Bash, and omits the editing instructions when neither route is available; neither the instructions nor a live path appears in the editable transcript

<!-- focused-spec:id=PH-04.interactive-progress -->
#### Scenario: Only interactive terminals receive progress guidance
- **WHEN** `pc` builds an ordinary request for a native interactive terminal, including one with no transcript tool available, or for print, JSON, or RPC mode
- **THEN** only the interactive prompt asks for a brief update before the first tool and at meaningful findings, changes of plan, or blockers; updates use the user’s language and accompany a tool call when work remains. Both interactive and headless prompts ask for the result and any applicable artifact location in a final tool-free reply, within the 200-word authored budget.

<!-- focused-spec:id=PH-04.task-agency -->
#### Scenario: The prompt gives the agent ownership of its approach
- **WHEN** an ordinary provider request is made with or without transcript editing tools
- **THEN** its system prompt directs the agent to take responsibility for the task and choose an accurate and efficient approach, without changing the existing workspace-authority boundary

<!-- focused-spec:id=PH-04.context-agency -->
#### Scenario: The prompt calls for proactive context maintenance when editing is available
- **WHEN** an ordinary provider request is made with or without the Bash transcript editing route
- **THEN** if editing is available, its system prompt gives the agent responsibility for keeping context focused and tells it to trim or summarize spent output after substantial steps before continuing; if editing is unavailable, the prompt omits that editing directive

### Requirement: PH-23 · Bash access to session MCP

Pilcrow MUST preserve its model-visible defaults and offer a shell interface to permitted tools on the live Pi MCP session whenever Bash can invoke them, without a separate opt-in. The shell interface MUST NOT change MCP tool visibility, connect a second client, or bypass native dispatcher validation, policy and hooks.

#### Scenario: MCP help identifies session-only commands
- **WHEN** a caller requests `pc mcp --help` outside an active Bash invocation
- **THEN** help lists existing MCP management and authentication commands plus `tools` and `call`, using the `pc` command name and explaining the active Bash requirement

<!-- focused-spec:id=PH-23.bash-mcp-dispatch -->
#### Scenario: Bash lists and calls a live MCP tool without another declaration
- **WHEN** a session has an eligible Bash tool and a connected permitted MCP server
- **THEN** the model receives a short hint with server names and discovery syntax but no tool schemas or new declarations, and the Bash commands list permitted tools, describe an individual input schema, and call the tool on the live Pi connection with structured output

<!-- focused-spec:id=PH-23.bash-mcp-denial -->
#### Scenario: Unavailable Bash MCP routes do not execute a tool
- **WHEN** an invocation is outside the active Bash call, stale, targets a disabled, hidden or excluded MCP tool, or is denied by a Pi hook
- **THEN** the shell command exits nonzero and the target server does not receive a tool call

<!-- focused-spec:id=PH-23.bash-mcp-diagnostics -->
#### Scenario: Bash MCP outcomes are visible in opt-in local diagnostics
- **WHEN** a permitted call succeeds and another call is denied
- **THEN** opted-in stderr contains correlated span, count, latency and outcome log without command, server name or payload, and diagnostics-off execution emits no such signals

## REMOVED Requirements

### Requirement: PH-38 · Native MCP opt-out
**Reason**: Replaced by the Bash-only requirement with the same PH identifier.
**Migration**: Use the replacement requirement in this delta.


### Requirement: PH-05 · Two declared tools
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

## ADDED Requirements

### Requirement: PH-38 · Bash MCP opt-out

`pc` MUST honor `--no-mcp` as a one-invocation opt-out of Pi’s built-in MCP integration. It MUST NOT change persisted MCP configuration, disable independent extensions, or reinterpret tool exposure on runs without the flag.

<!-- focused-spec:id=PH-38.no-mcp-server -->
#### Scenario: A flagged run never starts built-in MCP servers
- **WHEN** a working `pc` invocation uses `--no-mcp` with a configured built-in MCP server
- **THEN** that server does not start or connect, and the built-in `/mcp` command and tool declarations are absent throughout the invocation, including after session replacement

<!-- focused-spec:id=PH-38.no-mcp-routes -->
#### Scenario: A flagged run has no built-in MCP route from Bash
- **WHEN** a model in a working `pc --no-mcp` invocation tries to discover or invoke a configured built-in MCP tool via Bash
- **THEN** Bash does not expose or execute the tool and remains available when selected


### Requirement: PH-05 · Bash-only model tools
Pilcrow MUST expose only a tool named `bash`, or none when Bash is disabled. A trusted Pi extension MAY replace the default retained Bash. Configuration, extensions and MCP MUST NOT add any other direct model tool.

<!-- focused-spec:id=PH-05.native-default-tools -->
#### Scenario: Pi configuration cannot add an agent tool
- **WHEN** a fresh or reloaded Pilcrow session reads a Pi profile or trusted project that selects built-ins, Codemode, or an extension-registered tool, including selection via CLI
- **THEN** every ordinary provider request advertises only the selected Bash schema, or no tools when Bash is deselected; the profile retains its non-tool settings and remains unchanged on disk

<!-- focused-spec:id=PH-05.fixed-dispatch -->
#### Scenario: Bash can be replaced without adding direct model calls
- **WHEN** an extension registers another tool or tries to replace Bash, or a provider sends an undeclared call to Pi or Codemode
- **THEN** no non-Bash handler executes; when Bash is selected the configured replacement handler runs if present, otherwise the retained handler runs. The stock Bash MCP route is unchanged
