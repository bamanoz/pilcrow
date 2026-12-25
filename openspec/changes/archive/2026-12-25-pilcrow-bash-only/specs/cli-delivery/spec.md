# cli-delivery delta

## MODIFIED Requirements

### Requirement: PH-02 · Pi TUI with Pilcrow startup mark
The terminal UI MUST retain native Pi interaction while showing Pilcrow branding with its bundled themes.

#### Scenario: Pi TUI with Pilcrow startup mark contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Given the installed command in a PTY and a configured provider, the Pi TUI shows the provider's final response and accepts its normal exit binding. With either bundled Pilcrow theme active, its built-in startup header uses the approved five-row paragraph mark with aligned stems and the Pilcrow name and package version, or the plain Pilcrow wordmark where Pi falls back to text. Preserve every occupied and blank cell and the subdued left stem. On first rendering of the built-in mark in an ordinary truecolor launch, run one diagonal color-only sweep for about 720 ms and settle on a static gold reflection. Use a dark-theme gold ramp or a light-theme amber ramp according to the active theme. The sweep MUST NOT delay input, loop, restart on a native header refresh, or continue drawing after header replacement or TUI shutdown. With indexed color keep the existing flat amber (`#E6A23C` for dark appearance and `#8A5200` for light appearance, converted by the theme as before). A hidden or text-only mark does not animate. Other themes retain the native Pi header and working indicator. Pi's startup help, expand binding, quiet setting, session display, and footer remain native. The printed exit hint uses `pc` with the native session selector and any profile and directory arguments.

<!-- focused-spec:id=PH-02.pilcrow-mark -->
#### Scenario: An ordinary interactive startup displays the Pilcrow mark
- **WHEN** the installed pc starts in a PTY on a terminal that supports Pi’s block mark, without quiet startup and with either bundled Pilcrow theme active
- **THEN** it displays the unchanged five-row glyph grid and the Pilcrow version, without the former mark, retains the native header hints, and in truecolor draws a one-shot reflection before settling into the appropriate light or dark gold finish

<!-- focused-spec:id=PH-02.indexed-amber -->
#### Scenario: An indexed-color terminal keeps the flat amber mark
- **WHEN** pc starts with the block mark enabled and Pi selects indexed color under either bundled Pilcrow theme
- **THEN** the five existing rows keep the original theme-specific flat amber in indexed ANSI colors, with the same label and no animated redraw

<!-- focused-spec:id=PH-02.working-indicator -->
#### Scenario: The working indicator uses a compact gold sweep
- **WHEN** a provider is responding in an interactive session with either bundled Pilcrow theme active and without a custom working indicator
- **THEN** the native working row shows a fixed-width gold cell sweep in truecolor (a static mark in indexed color) and the existing status text; the animation ends when that row ends and does not replace Pi's retry or compaction indicator

<!-- focused-spec:id=PH-02.tool-presentation -->
#### Scenario: Pilcrow tools use distinct terminal and editor layouts
- **WHEN** either bundled Pilcrow theme is active and the default interactive renderers show Pilcrow model Bash calls
- **THEN** Bash shows the theme-matched terminal surface, cwd prompt and a readable final outcome. Native expansion preserves Bash output. Transcript execution data and model-facing results are unchanged

<!-- focused-spec:id=PH-02.user-presentation -->
#### Scenario: User extensions take precedence over Pilcrow presentation defaults
- **WHEN** a bundled Pilcrow theme is active and at startup or after reload a user extension installs a header, working indicator or Bash renderer
- **THEN** its selected presentation replaces the corresponding Pilcrow default; Pilcrow does not resume a replaced header's animation, reapply its indicator, or impose the specialized Bash layout over the extension's selection. Before extensions bind Pi may display the built-in header. User theme, keybindings and display settings are not changed

<!-- focused-spec:id=PH-02.resume-hint -->
#### Scenario: The quit hint reopens the same session through pc
- **WHEN** the operator exits a PTY session with explicit profile and session directory
- **THEN** the printed pc command retains both locations and its selector reopens that session

<!-- focused-spec:id=PH-02.quiet-startup -->
#### Scenario: Quiet startup hides the mark
- **WHEN** quiet startup is enabled with a bundled Pilcrow theme
- **THEN** the Pilcrow startup mark is absent

<!-- focused-spec:id=PH-02.wordmark -->
#### Scenario: The text fallback shows the Pilcrow wordmark
- **WHEN** Pi uses the Apple Terminal text fallback with an explicitly selected bundled Pilcrow theme
- **THEN** the header shows the Pilcrow wordmark and version instead of the block mark

<!-- focused-spec:id=PH-02.llama-sdk-exception -->
#### Scenario: An unavailable built-in llama.cpp integration does not block startup
- **WHEN** the installed SDK-backed pc creates a session on a Pi version whose public SDK does not expose the built-in llama.cpp extension
- **THEN** pc does not implicitly register that extension’s provider or its `/llama` command, continues to honor explicitly configured providers and extensions, and requires no configuration or session migration

#### Scenario: Startup dialog colors can fall back without changing chat themes
- **WHEN** the installed SDK-backed pc opens a session selector or trust dialog before the normal interactive chat on a Pi version without public startup theme registration and color discovery
- **THEN** the dialog can use fallback colors without changing the configured theme, package loading or trust policy of the running chat

### Requirement: PH-19 · Product version reporting

The standalone version command MUST report the Pilcrow package version without starting the agent. Native help and management subcommands MUST retain their argument handling.

<!-- focused-spec:id=PH-19.package-version -->
#### Scenario: Both version flags report the package version without Bun
- **WHEN** the supported Bun interpreter invokes the installed entry with `--version` or `-v`, with no additional Bun executable on PATH and no OMP worker or addon available
- **THEN** each prints the installed Pilcrow package version and one newline, not the Pi version, with exit status zero and does not load Pi, start a worker or scan the profile

The scenario title is retained for OpenSpec continuity; the interpreter itself is required.

#### Scenario: Opt-in version diagnostics preserve stdout
- **WHEN** the standalone version command runs with `PILCROW_DIAGNOSTICS=1`
- **THEN** stderr carries the correlated `cli.version` span, count, latency, and completion log without paths, command arguments, or provider data
- **AND** stdout remains the package SemVer followed by one newline

#### Scenario: Invalid package identity fails cleanly
- **WHEN** the standalone version command cannot obtain a valid package SemVer
- **THEN** it fails without printing a version and records a closed error outcome if diagnostics are enabled

### Requirement: PH-28 · Bun CLI compatibility
Pilcrow MUST use one Bun build and runtime while preserving its documented Pi-facing behavior, including the native session format, profile decisions and output streams.

<!-- focused-spec:id=PH-28.bun-cli -->
#### Scenario: The Bun build preserves the installed CLI interfaces
- **WHEN** the Bun-built tarball is installed and exercised in isolated profiles against a scripted provider
- **THEN** version/help, native management, RPC events and replacement, and PTY startup/resume obey the existing contracts; ordinary extension writes remain on stderr in text, JSON and RPC modes
- **AND** Bash, MCP permissions, writable transcript adoption and stock Pi reopen keep their existing outcomes without a Node executable on the target PATH unless the fixture or a user-selected integration explicitly requires Node

<!-- focused-spec:id=PH-28.bun-network -->
#### Scenario: The Bun CLI respects the Pi HTTP settings
- **WHEN** controlled requests use the profile HTTP proxy, loopback bypass, and configured idle timeout
- **THEN** proxied and bypassed requests take their intended routes, a stalled response fails within the tested budget, and no partial error answer is emitted on stdout

### Requirement: PH-31 · Pilcrow terminal theme
Interactive pc MUST offer a Pilcrow light/dark theme while preserving Pi's native theme selection and existing user preferences.

<!-- focused-spec:id=PH-31.automatic-default -->
#### Scenario: An unconfigured interactive profile uses the Pilcrow pair
- **WHEN** pc starts its normal interactive chat with theme loading enabled and without a CLI or effective saved theme selection
- **THEN** it uses the appropriate Pilcrow variant through Pi's automatic light/dark handling, and keeps that default on reload and session replacement without saving a theme setting

<!-- focused-spec:id=PH-31.gold-emphasis -->
#### Scenario: The Pilcrow pair styles the editor border and assistant emphasis
- **WHEN** either Pilcrow variant is active in the interactive chat
- **THEN** the ordinary editor border expresses the native thinking level in the variant's warm range, and strong text in native Markdown, including ordinary assistant replies, is both bold and contrast-appropriate gold; ordinary body text and the terminal background are not painted gold, and editing, message text, and native interaction are unchanged

<!-- focused-spec:id=PH-31.unified-presentation -->
#### Scenario: One theme controls the complete Polished Gold treatment
- **WHEN** pc starts with or switches into or out of a bundled Pilcrow variant
- **THEN** the complete Polished Gold treatment follows that choice: the unchanged startup glyph and its one-shot sweep, native working-row gold frames, the Bash terminal presentation, input border and Markdown emphasis belong to the pair. Other themes show the native Pi header, including its native mark or wordmark where applicable, and use the native working indicator and existing default Bash renderer. Quiet startup and custom headers remain authoritative under either choice. Only the initial built-in mark can animate; switching does not start another sweep. User presentation overrides remain authoritative and execution and message contents are unchanged.

<!-- focused-spec:id=PH-31.explicit-theme -->
#### Scenario: Explicit preferences and discovery policy retain priority
- **WHEN** the user names a theme or pair for the run, configures a theme globally or in a trusted project, saves a choice with the native theme selector, selects a theme through the native extension UI, or disables theme discovery
- **THEN** Pi's precedence and persistence are unchanged; both Pilcrow themes are selectable when available, other themes do not acquire Pilcrow's Markdown accent, and low-priority defaults do not replace an explicitly selected or colliding user theme or defeat `--no-themes`

<!-- focused-spec:id=PH-31.theme-diagnostics -->
#### Scenario: Theme resolution is locally observable
- **WHEN** initial interactive theme availability is resolved with Pilcrow diagnostics opted in
- **THEN** stderr reports the default, override, disabled, or unavailable branch through a correlated outcome span, count, duration and completion log without theme names, paths, settings, or chat contents; a failed bundled registration cannot prevent the normal native fallback, and without opt-in or in noninteractive mode this operation is silent

## REMOVED Requirements

### Requirement: PH-01 · Local install
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

### Requirement: PH-32 · Tool row presentation in the bundled Pilcrow themes
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

## ADDED Requirements

### Requirement: PH-01 · Bash-only local install
Local installation MUST supply one pc executable using Bun as its only supported agent runtime.

#### Scenario: Local install contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Given a local npm tarball, Bun ≥1.4.4 and an installer (Bun or npm) with optional dependencies enabled, installation selects the matching prebuilt OMP addon and exposes exactly one executable, `pc`. Running pc uses Bun and does not require Node, a separate `pi` or `omp` executable, or a runtime-dependent backend. An explicit Node launch of the JS entry fails with a Bun-required message before loading the agent. The intended platform matrix remains macOS, Linux and Windows on x64 and arm64; the 0.4.0 verified release targets are macOS and Linux arm64 only. Do not promote a release with unverified support claims. Missing or unsupported runtime/addon failures are actionable when the launcher can run; an absent Bun executable is an interpreter prerequisite, not a fallback. Python is not a dependency of the Pilcrow agent runtime.

<!-- focused-spec:id=PH-01.cli-help -->
#### Scenario: Top-level help names the executable pc
- **WHEN** pc receives --help
- **THEN** the native help is presented under pc, including Pi’s profile override

### Requirement: PH-32 · Bash tool row presentation
Interactive pc MUST render stock model Bash commands without changing execution or results.

<!-- focused-spec:id=PH-32.bash-terminal-row -->
#### Scenario: Model Bash shows a theme-matched terminal excerpt
- **WHEN** the default interactive model Bash renderer is used under either bundled Pilcrow theme
- **THEN** a single bold `user@short-host:cwd$` prompt introduces the neutral command, using the display user, OS short hostname and full invocation working directory. The trailing `$` is fixed for all accounts and platforms and does not indicate privilege. The path is `~` at home, `~` followed by the native separator and relative path below home, and absolute elsewhere. At narrow widths the prompt wraps without eliding path components. The row uses the terminal's configured font on a flat pure black background under `pilcrow-dark` or pure white under `pilcrow-light`, covering the command and result but not the surrounding chat. The background and bold prompt stay fixed across pending, success and failure: pure white text for the prompt on black and pure black for the prompt on white. Only the completion outcome label receives an outcome-dependent accent. Native output, useful exit or error details, timing and expansion remain available, with no separate Bash header

<!-- focused-spec:id=PH-32.bash-completion-footer -->
#### Scenario: Bash concludes with a single footer after its output
- **WHEN** a bundled-theme model Bash call finishes under the default renderer
- **THEN** one final footer after output and truncation details, with one blank row after the last visible output or detail and no divider, shows the configured timeout if present and valid, the measured duration if available, and one actual outcome: Succeeded, Failed, Timed out or Cancelled. It does not duplicate the timeout on the command line or the timer or outcome elsewhere in the UI; native stdout, stderr and actionable error details are retained. No final status is shown on a running call

<!-- focused-spec:id=PH-32.bash-stream-cursor -->
#### Scenario: Bash marks incoming command text while its arguments stream
- **WHEN** the default interactive Bash renderer in either bundled Pilcrow theme receives a visible partial command from Pi
- **THEN** a one-cell block in the same foreground color as the prompt follows the received text and disappears when arguments finish, execution begins, or the row is no longer live. No fabricated characters, input delays, editor cursor changes or persistent cursor are introduced

<!-- focused-spec:id=PH-32.presentation-diagnostics -->
#### Scenario: Owned tool presentation is observable without logging user content
- **WHEN** an owned model Bash row first resolves its renderer with Pilcrow diagnostics opted in
- **THEN** a bounded and correlated span, count, duration and completion log distinguish bundled, native and applicable fallback presentation without capturing source, arguments, titles, output, paths or theme names; the observation is silent in noninteractive mode or without opt-in
