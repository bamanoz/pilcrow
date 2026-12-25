# Configured tool access in Pilcrow 0.9.0

Bring the approved `pc tool list/describe/call` interface to the Bash-only 0.9.0 worktree. Keep Bash as the only possible direct model tool; independent Pi extension tools are called only through the stock model Bash helper. Carry forward native trust, CLI exclusions and validation, the live invocation lease, bounded discovery and content-free diagnostics. Keep MCP separate and Codemode absent. No release, SDK changes, archive or deployment in this implementation.

The sole fixed model surface is unchanged. The prior prohibition on executing non-Bash handlers applies to direct model calls; the approved nested route is the explicit exception. Trusted Bash replacements do not inherit stock Bash helpers.
