# Developing Pilcrow

[Back to the README](../README.md) · [Runtime and source layout](runtime-compatibility.md) · [Release guide](releasing.md)

## Build from source

You need Bun 1.4.4+ to build and run the agent. Use Node.js 22.19+ to drive the test suite, Python 3.9+ for Python cases and Expect for PTY cases. See the [release checklist](releasing.md#prepare-a-revision) for the full maintainer toolchain.

```sh
bun install --frozen-lockfile
bun run build
```

To try the built package, run `bun pm pack --ignore-scripts` and install the printed tarball with `bun install --global ./<tarball>`. To try an uncommitted build without replacing your normal `pc`, follow [local visual previews](releasing.md#local-visual-previews).

## Verify changes

```sh
bun run test           # Build and run the tests; Node drives tests, not the agent
bun run spec:validate  # Validate specs and resolve evidence bindings
bun run spec:verify    # Run the bound evidence
```

Behavioral changes start with the [OpenSpec and Focused Spec workflow](../openspec/README.md). Consult the [current specifications](../openspec/specs/) rather than historical experiments for the supported contract.

## Maintain the model prompt

[FreeHand 0.1.6’s system prompt](https://github.com/microsoft/FreeHand/blob/faaeec523becd49dfa66830495ff82f5993212ea/src/freehand/prompt.md) is the wording baseline. Keep the opening paragraph identical to FreeHand, and put the Pilcrow workspace-authority rule in a separate paragraph. Review all other provider-visible paragraphs side by side, rather than treating similar intent as wording parity. Keep deviations tied to actual Pilcrow behavior: workspace authority (before the closing paragraphs), eligible Bash transcript access, and the meter. Keep FreeHand’s two closing paragraphs in order, using FreeHand’s appended-line phrasing without naming the meter and adding the interactive paragraph verbatim in TUI only. Do not add a separate progress paragraph. Keep FreeHand’s “Your editable context is stored in” wording, using `$PILCROW_CONTEXT_FILE` for the path. Keep the paragraph about where the file is, what the model can do with it, and why; leave adoption timing, exit codes, and rewrite checklists out of the system prompt. Do not copy prompts about a persistent provider-format transcript or unconditional tool access. Verify the outgoing prompt with the provider loopback in each affected mode.

Wording parity is meant to reduce a confound when comparing whether models proactively edit their own context before automatic compaction. Provider-loopback checks verify the text, not the model’s behavior. For a behavioral comparison, hold the model, task, and Pilcrow runtime settings fixed, vary only the prompt, and distinguish model-initiated transcript edits from automatic compaction.
