- [x] Add and bind the PTY case, confirm the current fallback fails its color assertion.
- [x] Apply the bundled palette to the built-in trust selector only, retaining the native fallback and keybindings.
- [x] Update user and runtime documentation; verify both appearances, precedence, opt-out, cancellation and chat handoff.
- [x] Run strict checks, scoped evidence, reversible sensitivity check, restore and rerun, then run the native suite. Record results and limitations here.
- [ ] On authorized archive, reconcile current evidence and repeat final-scope verification.

## Working-scope verification

- The original launcher rendered indexed color 5 instead of truecolor #E6A23C. After `npm run build`, `focused-spec run --root . --scope theme-project-trust-prompt --scenario PH-02.trust-palette` passed. Temporarily bypassing bundled selection in `src/startup/ui.ts` and rebuilding reproduced the same failed title assertion. Restored source and rebuilt output compared byte-for-byte; the exact rerun passed.
- `npm run spec:validate` passed. The working scope passed all 10 scenarios (12 targets). Its nine unchanged PH-02 markers explicitly retain all corresponding current evidence in the change scope. `npm run spec:verify` passed all 93 npm scenarios. `npm test` passed 116 with no failures, including custom confirmation binding; Docker candidate, standalone archive and Windows ConPTY checks were skipped, not verified.
- Source CLI only. No installation, release or archive. Archive will retire the duplicated working bindings, leaving their current counterparts unchanged.
