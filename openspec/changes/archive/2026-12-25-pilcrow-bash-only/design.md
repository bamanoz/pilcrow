## Context

Build from release v0.7.1, not the dirty 0.8.0 worktree. Retain the Pi profile and native session lifecycle. The benchmark comparison is motivation, not an acceptance criterion or a reason to run more trials.

## Decisions

1. **Fixed model surface.** Filter direct declarations and dispatch by name after native registration. Respect Pi selection and allow an enabled native extension to replace the `bash` handler. Pilcrow-specific transcript and MCP leases belong to the stock handler. Verify the pinned Pi startup, reload and dispatch APIs before choosing the concrete interception points. Existing trusted extension code is not sandboxed by this change.
2. **Remove Codemode rather than default it off.** Remove Pilcrow's tool registration, nested bridge, workers, dedicated prompts, renderers, CLI hints and diagnostics. Do not mount Pi's own Codemode in the product. Keep the 0.7.1 Bash schema (command, optional timeout in seconds), retained shell and deadline/cancellation semantics. No 0.8.0 background-job API.
3. **MCP is separate from direct tool selection.** Keep the existing pc mcp tools/call transport, live-session eligibility, hooks and --no-mcp lifecycle. Filtering provider declarations must not filter out eligible tools in the bridge's live MCP catalog or turn ordinary extension tools into Bash-callable MCP tools.
4. **Transcript edits are file edits, not tool submissions.** Keep the 0.7.1 invocation-local draft and editable prefix. At ordinary Bash completion, validate the draft independently of the exit code, then combine the accepted prefix with the real current call/result batch. Cancellation, timeout, invalid edits and conflicting revisions are not accepted. Retain native session persistence, compaction, provider-rejection rollback and draft cleanup. Match the user-visible workflow, not FreeHand's JSON layout or storage implementation.
5. **Local version only.** Update local version metadata to 0.9.0 and verify the installed artifact. No tag, release, remote push or production change.

## Acceptance design

Use the existing loopback-provider fixture through the real pc entry point, with no paid requests. Inspect the provider request, marker files written by handlers, and next-turn messages; an isolated SDK session or a matching help string is not sufficient. See acceptance.md for the changed boundary checks and their planned evidence. Retain unaffected applicable evidence from the current scope; every changed or removed condition must be reconciled in the registry before verification and again after archiving.
