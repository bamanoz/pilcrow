# Bash-only Pilcrow 0.9.0

## Why

Make Pilcrow's agent tool surface predictably Bash-only without giving up the retained shell, native Pi profile or existing live MCP access. Match the useful FreeHand transcript-editing behavior without replacing Pi's native session storage.

## What changes

- Remove Pilcrow's Codemode tools, workers, bridges, prompts, renderers and activation modes. The bundled Pi Codemode cannot reappear in Pilcrow through configuration, extensions or native activation.
- Expose only Pilcrow's stateful Bash with the 0.7.1 schema. Native tool selection may suppress Bash or a trusted extension may replace the handler under the name `bash`; no other callable can be added. Continue reading the same Pi profile and keep native non-tool settings and extension lifecycle.
- Preserve MCP discovery and calls through the current Bash bridge, including native activation, access checks, hooks and opt-out; do not advertise MCP functions directly.
- Apply valid edits to the advertised conversation draft before the next ordinary request, including a complete valid edit made by a Bash invocation that subsequently returns a normal nonzero exit. Preserve the tool-turn tail, validation, rollback and compatible Pi session history.
- Set local branch package and lock metadata to 0.9.0. No publication, tag, remote push or benchmark is in scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `model-interface`: fixed Bash-only provider surface; unchanged Bash MCP route.
- `context-management`: FreeHand-style edit adoption through Bash, normal nonzero exit is not a publication veto.
- `retained-execution`: preserve retained Bash and remove Eval.
- `pi-extensions`: native extension lifecycle without additional agent tools.
- `cli-delivery`: Bash-only product, verification and presentation.
- `observability`: retain Bash/context/MCP observations and retire Eval/Codemode telemetry.

## Impact

Base: released `v0.7.1^{commit}` (`c85d44b`), separate local branch `0.9.0`. The dirty 0.8.0 checkout and running benchmark are not changed. Pi profile files and existing saved sessions are not migrated or rewritten. Existing code snippets that invoke Codemode must use Bash instead.
