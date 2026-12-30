## MODIFIED Requirements

### Requirement: PH-05 · Bash-only model tools
Pilcrow MUST keep `bash` as its sole direct model tool across Pi defaults, startup flags, and saved loadouts. Preserve Pi settings, old history, other tools’ restrictions, project trust and native execution hooks. Trusted extensions MAY replace the handler.

<!-- focused-spec:id=PH-05.native-default-tools -->
#### Scenario: Pi configuration cannot add an agent tool
- **WHEN** a fresh or reloaded Pilcrow session reads a Pi profile or trusted project that selects built-ins, Codemode, or an extension-registered tool, including empty or modifier-only defaults and selection via CLI
- **THEN** every ordinary provider request advertises only the Bash schema; the profile retains its non-tool settings and remains unchanged on disk. A CLI conflict emits one startup warning in the TUI or on stderr, not in headless response output

<!-- focused-spec:id=PH-05.fixed-dispatch -->
#### Scenario: Bash can be replaced without adding direct model calls
- **WHEN** an extension registers another tool or tries to replace Bash, or a provider sends an undeclared call to Pi or Codemode
- **THEN** no direct non-Bash handler executes; the configured replacement handler runs if present, otherwise the retained handler runs. The stock Bash MCP route is unchanged

<!-- focused-spec:id=PH-05.restore-bash -->
#### Scenario: An older saved loadout without Bash does not disable it on reopen
- **WHEN** pc opens saved history from Pi that did not have Bash active
- **THEN** the next ordinary request declares Bash, it executes through the native tool-call path, and the existing history remains unchanged

## ADDED Requirements

### Requirement: PH-46 · Bash access to configured Pi tools

Pilcrow MUST expose eligible non-MCP tools loaded by native Pi from profile and trusted-project configuration through the live stock Bash invocation, using Pi tool identity, validation, hooks and policy. This route MUST work with Bash as the only execution tool. It MUST NOT change native configuration formats or open another MCP connection.

<!-- focused-spec:id=PH-46.prompt-catalog -->
#### Scenario: The request meter advertises configured tool discovery
- **WHEN** the next ordinary provider request has stock model Bash available and a discoverable profile or trusted-project tool
- **THEN** the request-local `[pilcrow meter]` message includes a fixed `pc tool list`, `describe` and `call` hint. Neither that hint nor the system prompt lists configured tool names, descriptions or schemas. When stock Bash or discoverable tools are unavailable, omit the hint. The hint is not persisted and adds no direct provider declarations

<!-- focused-spec:id=PH-46.native-dispatch -->
#### Scenario: Bash discovers and invokes the native configured tool
- **WHEN** an active model Bash invocation uses `pc tool list`, `pc tool describe <name>`, and `pc tool call <name> <json>`
- **THEN** listing returns the permitted configured tools, description shows the registered input schema, and call accepts one JSON object and dispatches once through Pi with the Bash parent call identity. The shell returns the native content and structured result in the MCP-style JSON envelope without rewriting their values

<!-- focused-spec:id=PH-46.native-denial -->
#### Scenario: Disallowed configured tool calls do not execute
- **WHEN** the request has invalid arguments, has no live lease, targets a tool unavailable to nested calls, or is blocked by a Pi hook
- **THEN** the helper exits nonzero and the target handler does not run; a tool that executes and reports an error returns its result with `isError: true` and a nonzero exit

<!-- focused-spec:id=PH-46.cli-exclusion -->
#### Scenario: Explicit CLI exclusion removes configured tools from every helper route
- **WHEN** an otherwise eligible configured tool matches `--exclude-tools` by exact name or Pi-supported pattern while Bash remains available
- **THEN** the tool is absent from provider declarations and `pc tool list`; `pc tool describe` and `pc tool call` reject the exact name, and its handler does not run

<!-- focused-spec:id=PH-46.bash-excluded -->
#### Scenario: Bash exemption preserves other helper exclusions
- **WHEN** `--exclude-tools` matches Bash by exact name or Pi-supported pattern
- **THEN** Bash remains declared and executable with a startup notice; any other matching tools remain unavailable through their helpers and unrelated tools retain their existing eligibility

<!-- focused-spec:id=PH-46.live-session -->
#### Scenario: Discovery and dispatch follow live session policy
- **WHEN** native reload or session replacement changes the eligible registered tools
- **THEN** the next invocation sees the new catalog, and an expired Bash invocation cannot list, describe, or dispatch a tool into the replacement session. Separate Bash calls before reload use the same live extension state; the helper does not persist that state across reload

<!-- focused-spec:id=PH-46.mcp-isolation -->
#### Scenario: MCP opt-out does not disable independent configured tools
- **WHEN** `pc --no-mcp` runs with a configured MCP server and an independent permitted Pi extension tool
- **THEN** the native MCP server never starts or appears through any helper, and `pc tool` can still discover and invoke the independent tool

<!-- focused-spec:id=PH-46.diagnostics -->
#### Scenario: Configured tool dispatch emits only bounded local diagnostics
- **WHEN** a configured-tool call succeeds and another call is denied with diagnostics on or off
- **THEN** opted-in stderr contains the same run and operation identity in the span, count, latency and outcome records for each call and no names, arguments, results, commands, paths or credentials; opt-out produces no such signal
