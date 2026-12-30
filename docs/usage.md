# Using Pilcrow

[Back to the README](../README.md) · [Docker guide](docker.md) · [Pi documentation](https://github.com/earendil-works/pi/tree/v1.10.0/packages/coding-agent/docs)

## Install or upgrade

Install or upgrade [`Pilcrow` from npm](https://www.npmjs.com/package/@bamanoz/pilcrow) using npm or Bun. Either way, running `pc` requires **Bun 1.4.4+** installed separately and on your `PATH`. This applies on macOS, Linux, and Windows; the npm package does not bundle the Bun executable.

```sh
npm install --global --include=optional @bamanoz/pilcrow
# Or: bun install --global @bamanoz/pilcrow
pc --version
```

See the [README quickstart](../README.md#quickstart) for first launch.

### Standalone downloads

Use [GitHub Releases](https://github.com/bamanoz/pilcrow/releases) if you do not want to install Bun. Choose the archive for macOS arm64, Linux arm64 (glibc), or Windows x64. Compare its SHA-256 with the corresponding line in `SHA256SUMS` (`shasum -a 256 <archive>`, or `Get-FileHash <archive> -Algorithm SHA256` in PowerShell). Extract the entire archive and run `./pc --version` or `.\pc.exe --version` from the extracted directory. Do not copy the executable away from its sidecar assets. The standalone command uses the same Pi profile and sessions as the npm command.

Jump to [profiles and sessions](#profiles-and-sessions), [Bash](#bash), [skills, extensions, and MCP](#skills-extensions-and-mcp), or [context and diagnostics](#context-and-diagnostics).

## Profiles and sessions

`pc` reads the same Pi profile as `pi`: `--agent-dir` overrides `PI_CODING_AGENT_DIR`, which overrides `~/.pi/agent/`. The selected profile supplies provider credentials, settings, extensions, MCP servers, trust decisions, and default session storage. Use `/login` and `/model` or configure a provider in the profile's `models.json`. Selecting a profile never copies or merges its state.

| Command | Use it to |
| --- | --- |
| `pc --continue` | Continue the latest session for the current directory. |
| `pc --resume` | Pick a saved session. |
| `pc --session <path-or-id>` | Open a specific session. |
| `pc --agent-dir <path>` | Use a separate Pi profile. |
| `pc --no-context-files` | Leave out Pi-discovered `AGENTS.md` and `CLAUDE.md`. |

Pi's session-directory overrides still apply. Pi can read the project's `sessionDir` setting before trust is resolved; this does not authorize project code. Shell state is live process state, not session history. Reopening an older session preserves its native history; removed tool names cannot be called again.

Windows is not qualified for the current 0.5.0 release; see [release scope](releasing.md#build-and-verify). The experimental Windows interactive terminal path runs under a restart supervisor. In a saved idle session, `/restart` reopens the same native Pi session after the old agent stops. It does not replay the initial prompt or restore live shell/kernel state. Print, JSON, RPC, and non-Windows runs are not supervised.

## Bash

Stock Bash takes a required `command` and optional `timeout` in seconds. Functions, aliases, variables and shell options persist across calls; each command starts in the session working directory with `set -e` off. A nonzero exit reports status; a timeout or cancellation resets the shell.

Bash is the sole direct model tool and is required by `pc`. It remains active when omitted by Pi's `defaultTools`, a CLI tool selection, or a saved session loadout. `--no-tools` leaves only Bash. A CLI selection that would disable Bash produces one startup warning (in the interactive UI, or on stderr in headless modes). No Pi settings are written. A trusted Pi extension may replace the `bash` handler, but cannot add direct model tools under other names. The transcript draft and Bash MCP bridge belong to the stock handler. The Bash exception does not bypass trust or Pi's tool-call hooks.

`--exclude-tools` (or `-xt`) accepts comma-separated registered tool names and `*` patterns. Repeat it to add exclusions; a missing or empty value is an error. For example, `pc --exclude-tools jig -xt 'mcp__github__*'` keeps Bash but blocks matching configured and MCP tools from discovery, schema lookup and execution. Exclusions win over `--tools` and profile defaults for every tool except Bash, survive reload and Pilcrow’s printed resume command, and do not change saved settings. Even `--exclude-tools '*'` leaves Bash without reopening other tool routes. Use `--no-mcp` to prevent built-in MCP connections; tool exclusions do not sandbox Bash or disable servers.

The bundled themes show a `user@host:cwd$` prompt and a block caret while arguments stream. Timing and outcome appear after the output. Use **Ctrl+O** to expand the output with default Pi keybindings.

## Skills, extensions, and MCP

- **Skills:** Pi loads profile skills from `<agent-dir>/skills/` and `~/.agents/skills/`. In trusted projects it also searches the working directory's `.pi/skills/` and `.agents/skills/` up to the Git root (filesystem root outside Git). Settings, packages, `--skill <path>`, and `--no-skills` are native Pi controls. Eligible skills expose names, descriptions, and paths to the model, not bodies until requested. Use `/skill:<name>` to invoke a loaded skill explicitly.
- **Extensions:** Put personal extensions in `<agent-dir>/extensions/` and project extensions in `.pi/extensions/`, or register them in Pi's `settings.json`. Use `pc -e ./extension.ts` for one run and `/reload` to reload. Use `pc install <source>` for local, npm, or Git Pi packages; `--local` registers the package in the project. Manage packages with `pc list`, `pc config`, `pc remove <source>`, and `pc update --extensions`. To update `pc` itself and its bundled runtimes, [upgrade Pilcrow from npm](#install-or-upgrade).
- **MCP:** Register stdio with `pc mcp add <name> -- <command> [args...]` or Streamable HTTP with `pc mcp add <name> --url <url>`. Both write to `<agent-dir>/mcp.json` by default; `--local` writes `.pi/mcp.json`, which Pi reads in trusted projects. You can also edit `mcpServers` directly. Check connections with `pc mcp list` or `/mcp`. No MCP exposure adds a direct model tool. Eligible tools are available through the stock Bash bridge. Use `pc --no-mcp` to disable the built-in integration across sessions without changing config, independent extensions, or management commands.

### Call configured Pi tools from Bash

From the stock model Bash, use `pc tool list`, `pc tool describe <name>`, or `pc tool call <name> '<JSON object>'`. When discoverable profile or trusted-project tools are available, a short hint beside `[pilcrow meter]` explains these commands. Names, descriptions, and schemas are fetched on demand, not injected into the system prompt. Deferred tools can be addressed by exact name without being advertised. Pi validates calls and applies its nested hooks; hidden, inactive direct, model-only and CLI-excluded tools remain unavailable. This route does not use MCP or Codemode. Calls return native `content` and optional `structuredContent`; native errors add `isError: true` and exit nonzero. A replacement Bash or an ordinary terminal has no stock lease. With `PILCROW_DIAGNOSTICS=1`, `tool.bash.dispatch` reports only outcomes and timing, never names or payloads.

### Call MCP tools from Bash

Inside an active stock Bash call, use:

```bash
pc mcp tools docs                         # List permitted tools and short descriptions
pc mcp tools docs search                  # Read one input schema
pc mcp call docs search '{"query":"setup"}' # Dispatch on Pi’s live connection
```

No launch flag is required. The model gets a short list of eligible server names once Pi discovers their tools. Each command writes one JSON value on success. A call preserves Pi’s MCP result envelope (including `structuredContent`, when present); an MCP error result is still JSON, with a nonzero exit status. Invalid, denied, expired or oversized requests fail without retrying. These two commands cannot be used from a separate terminal or Pi’s `!` shell; `pc mcp --help` also lists the management commands that work outside Bash. CLI calls do not bypass Pi’s validation or nested tool hooks.

Pi's native project trust governs project extensions, packages, and MCP. Use `/trust` for saved trust decisions or `--approve` / `--no-approve` for a single run. MCP calls do not prompt for approval by default: you can disable a server with `enabled: false`, configure visibility with `exposure: "hidden"` and `toolExposure`, or use a Pi `tool_call` hook to block or confirm specific nested calls. None of these settings restrict direct filesystem or network access from Bash.

Extensions that require direct provider tool declarations, replace the system prompt or provider payload, or override Pilcrow's tools or compaction may not be compatible. Automatic prompt-template loading is disabled; Pi's context-file and skill discovery remain available.

In print, JSON, and RPC modes, ordinary extension logs and writes to the JavaScript stdout stream go to stderr. Stdout carries the answer or the machine-readable output, including during plugin startup. This does not isolate extensions or redirect writes directly to the operating system's file descriptor.

In the interactive chat, an unconfigured profile follows terminal appearance with the bundled `pilcrow-light/pilcrow-dark` pair. This default does not write a theme setting. The bundled themes use the Polished Gold startup mark, working indicator, editor border, bold Markdown accents, and bold orange default tool names. Other themes retain the native Pi header and working indicator. Use `/settings` → **Theme** to save a choice, or `--use-theme system` to opt out for one run and use Pi’s system theme. Both bundled variants can also be selected individually. Explicit CLI and saved themes keep their normal precedence; `--no-themes` disables the bundled default and discovery. Package themes still work in the running chat. The project trust prompt uses the bundled palette by default and respects `--use-theme`, your global theme and `--no-themes`. Before chat starts, automatic pairs use `COLORFGBG` to infer a light background and otherwise default to dark. The project's own theme can apply only after you grant trust. The session picker and themes unavailable before chat may still use fallback colors. Set `PILCROW_TUI_GLYPHS` to `unicode` (default), `nerd` (Nerd Font), or `ascii` to choose the bundled working-row cells. Native themes and other symbols are unchanged.

## Compaction and cache warming

Pi 1.10.0 turns on both automatic compaction near the context limit and automatic compact-and-retry after a context overflow. Set `"compaction": { "enabled": false }` in the Pi profile to disable both. Manual `/compact` is still available when there is compactable history. Pilcrow does not set its own threshold or overflow retry policy.

Pi’s `cacheWarming` defaults to `idle`; use `"cacheWarming": "off"` to suppress warming requests. Warming may incur charges on eligible models. Normal provider prompt caching is independent. `/session` shows the effective warming mode.

## Context and diagnostics

The model can rewrite the dialogue, including reordering messages, replacing one result, or substituting a summary. Read and write the invocation-local JSON file through `$PILCROW_CONTEXT_FILE` in stock model Bash. Edit the `messages` array, leave `version` and `revision` alone, and preserve the task and constraints. The file is not available in the user’s `!` shell. The former `context_memory` tool is no longer provided.

The next ordinary request automatically tries a valid edit from a normally completed call, even on nonzero exit, preserving the current tool batch. Cancelled, timed-out, and invalid edits are not adopted. If multiple completed calls edit the transcript in one tool batch, none of those edits is accepted. Recognized provider history rejection restores the previous prefix and retries once without executing tools again. In either case, Pilcrow adds a one-time notice beside the context meter in the next model request; the notice is not saved to the session. The context meter and native Pi compaction use the working transcript.

If the editing tool result contains `[missing_tool_result]`, the draft omitted a result for a retained tool call. Keep the call and its result together, or remove both. The edit was rejected and the context was not changed.

When keeping a recent suffix during manual compaction, choose its start at a complete tool-batch boundary, not by a fixed message count. Keep the assistant message with its tool calls and all their results together and in order, or summarize and remove the entire batch. If the editing tool result contains `[orphan_tool_result]`, the draft retained a result whose call is absent. Restore the complete tool batch or remove it in full. The edit was rejected and the context was not changed. See the [compaction incident](incidents/transcript-compaction-orphan-result.md).

Once an edit is accepted, the interactive chat shows `Context edited.` without changing the messages already on screen. Reopen or navigate the session to see the revised conversation. The notice is not saved or sent to the model.

After an abrupt exit, the next working launch removes marked Pilcrow drafts and staging files when it can confirm their owner is gone on the same boot. It leaves files from older versions that used different recovery names untouched. On macOS and Linux, live or reused PIDs and unmarked, linked, or ambiguous files are left untouched. If ownership cannot be checked (including on other platforms), automatic recovery skips those files.

After `pc` exits, open the same native JSONL with stock Pi 1.10.0 and the same profile. No extension, converter, or sidecar is needed. The edited branch is the default; original entries remain available in the session tree. Use one writer at a time; the atomic file replacement is not a lock or a power-loss guarantee. Bash keeps local process authority, and transcript validation is not a sandbox.

The SDK-backed working-session launcher does not implicitly load Pi’s built-in llama.cpp provider or `/llama` on Pi 1.10.0. Explicit providers and extensions continue to work; standalone Pi and existing profile data are unchanged.

Set `PILCROW_DIAGNOSTICS=1` for structured diagnostic events on stderr. The session operation is `pilcrow.run`; the count and duration metric names are `pilcrow_operations_total` and `pilcrow_operation_duration_ms`. `extension.profile_check` records `bash_direct` and project trust; `mcp.bash.dispatch` records Bash MCP call outcomes and timing without server names or payloads. In the interactive TUI, `tool.presentation` records the first renderer selection for each stock model Bash row (bundled, native, or fallback) without including its contents. Pilcrow does not export telemetry. This does not change what you choose to send to a configured model provider.
