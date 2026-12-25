## Why

Pi 1.10.0 silently drops earlier denylist occurrences, accepts a following flag as a value, and omits the denylist from the printed quit command. A Bash-first agent should not silently regain a tool when a second exclusion is added or a session is reopened using that command.

## What Changes

- Combine comma-separated `--exclude-tools` and `-xt` occurrences on a working invocation; reject an occurrence without a nonempty list before startup.
- Preserve the effective exclusion when Pilcrow offers a command to reopen the session.
- Explain the Bash, configured-tool and MCP boundaries in the CLI help and usage guide.

## Capabilities

### Modified Capabilities

- `model-interface`: make invocation-scoped tool exclusions consistent across model and helper access paths.

## Impact

Pilcrow CLI parsing, help and quit command; verify the existing Pi registry and native lifecycle rather than extending them. No settings migration, alternate tool registry, SDK patch, connection policy change or sandbox.
