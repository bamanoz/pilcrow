# Tasks

## 1. Exercise the CLI behavior

- [x] 1.1 Add and enroll the exact CLI regression in `evidence-plan.md`. Run it against the old implementation and verify it fails for lack of the specific diagnostic, not a fixture or startup error.
- [x] 1.2 Add classifier tests for a wholly missing result, a missing first or middle result in a parallel batch, an entirely missing batch of results, a complete batch, and mismatched, orphaned, duplicate or out-of-order messages. Confirm mixed invalidities keep the generic error and the set of accepted edits is unchanged.

## 2. Implement the targeted diagnostic

- [x] 2.1 Classify result omissions at transcript validation, route the stable English tool-result diagnostic, and add the closed opt-in diagnostic reason. Keep rejection atomic and leave generic and rollback paths unchanged.
- [x] 2.2 Update the Pilcrow usage guide's context diagnostics section with the code, the repair action and the unchanged context behavior.

## 3. Verify and hand off

- [x] 3.1 Run the enrolled scenario through the rebuilt CLI using the loopback provider; verify the specific denial, generic denial, repaired success, and opt-in/on-off observations.
- [x] 3.2 Run the relevant transcript suite plus the project's full `npm run spec:validate`, `npm run spec:verify` and `npm test` gates with no external `PILCROW_BIN`. Record commands, results and any unexercised behavior. No release or deployment is included.

Verification: the transcript suite (27/27), `npm test`, and all 12 scenarios in this change scope passed. Both repository-wide spec gates were run. Native OpenSpec passed; Focused Spec is blocked by five pre-existing missing evidence bindings in `standalone-binary-delivery`. The 0.7.1 release qualification resolved those bindings. With no external `PILCROW_BIN`, both repository-wide spec gates passed again before archival (12 native items, 112 enrolled scenarios, and both full transcript scopes passing in the source partition).
