# Planned changed-boundary evidence

## PH-05.native-default-tools

Selector: `node-test::test/bash-settings.test.ts::PH-05 Pi profiles and CLI cannot add model tools`.

Start real pc with a Pi agent directory that selects bash/read/write/codemode and a named local fixture extension. Capture a normal provider request; assert exactly the released Bash tool schema and the configured model setting. Repeat after native session replacement and with a trusted project selection, explicit CLI additions, and explicit Bash exclusion. Expected tool declarations respectively remain exactly Bash, exactly Bash, and empty after exclusion. Read the profile JSON back byte-for-byte unchanged. The positive call must create a marker from the real Bash handler, not merely appear in declarations.

## PH-05.fixed-dispatch

Selector: `node-test::test/bash-settings.test.ts::PH-05 replacement Bash is the only direct callable`.

Register a fixture tool and a fixture replacement for Bash that write separate sentinel files. Script loopback provider turns requesting the ordinary fixture tool, Codemode and a Pi built-in directly; assert none dispatches (no non-Bash sentinel or requested side effect). Request Bash and assert that the replacement marker and output are present while the stock command marker is absent. Re-run the existing positive and negative Bash MCP scenarios to show that eligible MCP calls still dispatch via the live session and denied calls do not.

## PH-25.edit-after-nonzero

Selector: `node-test::test/context-transcript.test.ts::PH-25 adopts a valid Bash edit despite nonzero exit`.

Use the existing Bash fixture that rewrites ORIGINAL_PREFIX to REWRITTEN_PREFIX, then append `; exit 9`. In the next ordinary provider request assert the rewritten user prefix and absence of the old one; assert exactly one tool result paired with the current call ID, still reporting exit 9. Assert the native accepted branch resumes with the changed prefix and that the ephemeral draft is gone. Keep separate invalid-edit, cancellation, timeout, conflict, compaction and rollback tests; use two Bash calls for the parallel conflict fixture rather than Bash plus Eval.

## Dependent regressions

Keep PH-17 environment-retention and timeout evidence, updated to exercise Bash across two calls without Eval. Assert the wire schema is only command and optional timeout, and that timeout resets shell state without changing the configured cwd policy. Keep PH-23 Bash MCP discovery, live dispatch, permission denial and diagnostic evidence and PH-38 opt-out across native replacement. Rewrite tests that mixed presentation/CLI regressions with Codemode to assert the remaining Bash behavior; remove Codemode-only bindings after scope verification. The plan does not require byte-identical FreeHand transcripts or exporting any private session data.
