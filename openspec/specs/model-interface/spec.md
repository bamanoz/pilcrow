# model-interface Specification

## Purpose
Expose the Freehand-style prompt and callable tools through Pi while keeping the provider-visible tool loadout minimal.

## Requirements

### Requirement: PH-04 · Minimal prompt
The provider prompt MUST contain only the Pilcrow instructions and allowed Pi context and metadata. Use FreeHand’s prompt as the wording baseline, retaining its phrasing and paragraph order wherever they accurately describe Pilcrow and fit the authored budget. Adapt only for Pilcrow’s runtime, workspace authority, and mode-specific behavior.

#### Scenario: Minimal prompt contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Given a new prompt, the model receives at most 200 words of Pilcrow-authored prose explaining autonomy, the retained Bash tool and its conditional MCP discovery route, context editing, the meter and completion by replying without a tool call. The prompt describes transcript editing in system instructions outside the editable conversation, without teaching adoption timing, exit-code behavior, or a checklist of what to keep. It assigns the agent ownership of its approach and directs it to work accurately and efficiently. When editing is available, it assigns ongoing context management and recovery from rejected edits without requiring routine rewrites. It describes the appended request-local status line in FreeHand’s wording, adapted to the reported turn count, without a separate instruction to use the Pilcrow meter. At completion it asks for the result and, when applicable, the artifact location. Only interactive terminal sessions append FreeHand’s interactive paragraph; there is no separate progress instruction. It advertises only currently eligible access routes and never advertises the former `context_memory` callable. Pi's stock instructions and undiscovered workspace text are absent. Pi-discovered `AGENTS.md` or `CLAUDE.md` files are included by default in native discovery order; `--no-context-files` opts out. Automatic prompt-template injection remains disabled. Discovered context files and Pi-generated tool, MCP, and skill metadata do not count toward the Pilcrow prose limit.

<!-- focused-spec:id=PH-04.context-files -->
#### Scenario: Project context uses Pi discovery and opt-out
- **WHEN** Pi discovers both profile and project instructions
- **THEN** the provider receives them in native order by default and neither when context files are disabled

<!-- focused-spec:id=PH-25.prompt-access -->
#### Scenario: The model sees only the available transcript access routes
- **WHEN** an ordinary request is built with or without an eligible Bash edit route, including after a rewrite and reopen
- **THEN** the system prompt describes the appended status line and how to conclude in all cases; it advertises `$PILCROW_CONTEXT_FILE` only for eligible Bash and omits the editing instructions when that route is unavailable; neither the instructions nor a live path appears in the editable transcript

<!-- focused-spec:id=PH-04.interactive-progress -->
#### Scenario: Only interactive terminals receive the FreeHand interactive paragraph
- **WHEN** `pc` builds an ordinary request for a native interactive terminal, including one with no transcript tool available, or for print, JSON, or RPC mode
- **THEN** the authored prompt ends with the shared meter and tool-free completion paragraph followed only in an interactive terminal by FreeHand’s interactive paragraph verbatim. It does not add a separate progress paragraph, and the authored text stays within 200 words.

<!-- focused-spec:id=PH-04.task-agency -->
#### Scenario: The prompt gives the agent ownership of its approach
- **WHEN** an ordinary provider request is made with or without transcript editing tools
- **THEN** its system prompt directs the agent to take responsibility for the task and choose an accurate and efficient approach, using FreeHand’s opening paragraph verbatim, without prescribing a sequence of work. Pilcrow keeps its workspace-authority rule in a separate paragraph

<!-- focused-spec:id=PH-04.context-agency -->
#### Scenario: The agent owns context maintenance and recovery from rejected edits
- **WHEN** an ordinary provider request is made with or without the Bash transcript editing route
- **THEN** only an eligible prompt directs the agent to manage context throughout the task, limit tool output first, preserve stable prefixes for prompt caching, and batch edits for clarity or capacity rather than routine cleanup. It requires the agent to diagnose rejected edits, correct them and verify that they took effect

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
Pilcrow MUST keep `bash` as its sole direct model tool across Pi defaults, startup flags, and saved loadouts. Preserve Pi settings, old history, other tools’ restrictions, project trust and native execution hooks. Trusted extensions MAY replace the handler.

<!-- focused-spec:id=PH-05.native-default-tools -->
#### Scenario: Pi configuration cannot add an agent tool
- **WHEN** a fresh or reloaded Pilcrow session reads a Pi profile or trusted project that selects built-ins, Codemode, or an extension-registered tool, including selection via CLI
- **THEN** every ordinary provider request advertises only the Bash schema; the profile retains its non-tool settings and remains unchanged on disk. A CLI conflict emits one startup warning in the TUI or on stderr, not in headless response output

<!-- focused-spec:id=PH-05.fixed-dispatch -->
#### Scenario: Bash can be replaced without adding direct model calls
- **WHEN** an extension registers another tool or tries to replace Bash, or a provider sends an undeclared call to Pi or Codemode
- **THEN** no non-Bash handler executes; the configured replacement handler runs if present, otherwise the retained handler runs. The stock Bash MCP route is unchanged


<!-- focused-spec:id=PH-05.restore-bash -->
#### Scenario: An older saved loadout without Bash does not disable it on reopen
- **WHEN** pc opens saved history from Pi that did not have Bash active
- **THEN** the next ordinary request declares Bash, it executes through the native tool-call path, and existing entries are not rewritten
