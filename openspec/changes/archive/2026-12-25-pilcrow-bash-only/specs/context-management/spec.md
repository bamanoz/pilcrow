# context-management delta

## REMOVED Requirements

### Requirement: PH-08 · Reject invalid edits
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

### Requirement: PH-25 · Freely editable working transcript
**Reason**: Replaced by the Bash-only requirement with the same stable PH identifier; the retired Codemode scenarios no longer apply.
**Migration**: Use the replacement requirement in this delta.

## ADDED Requirements

### Requirement: PH-08 · Reject invalid Bash edits
Invalid or abandoned context edits MUST NOT commit.

#### Scenario: Reject invalid edits contract
- **WHEN** the applicable conditions below arise
- **THEN** the following behavior applies:

Malformed or stale edits, invalid or incomplete tool groups, and unfinished or aborted edits leave the accepted projection unchanged. Raw history and sibling branches are preserved.

<!-- focused-spec:id=PH-08.invalid-edits -->
#### Scenario: Rejected edits preserve the prior projection
- **WHEN** a model invocation leaves an invalid transcript edit or a Bash invocation is cancelled before the draft can be accepted
- **THEN** no edit commits, the model receives a bounded rejection or invocation failure, and the raw history, sibling branch and tool pairings stay unchanged

### Requirement: PH-25 · Editable Bash conversation draft

Pilcrow MUST expose a writable working conversation to model Bash. Model edits MUST be able to replace, remove, reorder and insert conversation messages without rewriting the original session, executing historical tools, altering system instructions or declaring another provider tool. Ordinary requests, recovery, branch selection, compaction and reopen MUST consume the same accepted working projection.

<!-- focused-spec:id=PH-25.bash-rewrite -->
#### Scenario: Bash rewrites the whole working conversation by editing one file
- **WHEN** a model in Bash edits its invocation transcript JSON to change a user message, remove an old tool batch, reorder existing messages and insert new ones
- **THEN** the next ordinary request automatically uses that replacement in the new order, retains the complete current response and tool batch and Pi-owned prompt and tools, and does not execute edited historical calls or rewrite original entries

<!-- focused-spec:id=PH-25.replay-compaction -->
#### Scenario: Accepted revisions survive resume and feed compaction
- **WHEN** a rewritten branch is reopened and compacted or selected through native branch navigation
- **THEN** accepted changes are present in that branch's working projection and summary input, original and sibling history remain intact, and new raw messages follow the revised prefix

<!-- focused-spec:id=PH-25.stock-resume -->
#### Scenario: Stock Pi continues the accepted branch from the same native files
- **WHEN** a PH-25 session finishes and a compatible unmodified Pi CLI opens that same session file using the same profile without Pilcrow extensions
- **THEN** Pi continues the accepted edited conversation in its saved order, writes a follow-up to the same native JSONL, and needs no migration, private session entry semantics, extra persistent file or altered configuration format

<!-- focused-spec:id=PH-25.denial -->
#### Scenario: Bad or unauthorized file edits are not adopted
- **WHEN** file contents are invalid, oversized, stale or break tool pairing, file access is denied, the editing invocation is cancelled, or multiple edits conflict
- **THEN** no candidate is adopted and the prior projection remains intact; neither a stale file, the user `!` shell nor a separate terminal gains a live edit path

<!-- focused-spec:id=PH-25.rollback -->
#### Scenario: A provider history rejection restores the last accepted context
- **WHEN** a trial revision is rejected as invalid history before its response can dispatch tools
- **THEN** the next attempt uses the last accepted revision plus the same intact tail, retries at most once without replaying tools, and neither the rejected revision nor speculative compaction becomes accepted or reappears after reopen

<!-- focused-spec:id=PH-25.edit-feedback -->
#### Scenario: The model is told when a transcript conflict or rollback occurs
- **WHEN** more than one invocation submits a conflicting edit in one tool batch, or the provider rejects trial history and Pilcrow restores the last accepted revision for its native continuation
- **THEN** the next ordinary request carries one concise outcome notice after the complete tool batch: no edit was accepted due to conflict and any retry should use one editing invocation, or the earlier context was restored after provider rejection. Neither notice contains provider error text, paths, identifiers, or transcript contents. Notices are not in the system prompt, persistent history, or editable file, and are not repeated on subsequent ordinary requests. Other outcomes do not emit these notices.

<!-- focused-spec:id=PH-25.terminal-notice -->
#### Scenario: An accepted rewrite is marked in the interactive chat
- **WHEN** a working transcript rewrite is accepted in the interactive terminal
- **THEN** pc shows one content-free acceptance notice without rewriting already displayed messages; neither a failed rewrite nor a headless launch shows this notice, and it does not enter the model context or session file

<!-- focused-spec:id=PH-25.crash-cleanup -->
#### Scenario: Startup cleans up confirmed abandoned private drafts
- **WHEN** pc starts or creates a replacement runtime and finds a marked private editable draft or publication stage in the Pilcrow namespace whose same-boot owner is confirmed dead
- **THEN** pc removes the abandoned file and its temporary directory without touching live, ambiguous, unmarked or symlinked items or the canonical session. New artifacts use the `pilcrow-transcript-` or `.pilcrow-revision-` prefix with the `.pilcrow-owner-v1` marker. Artifacts of older versions in the former namespace are not scanned or removed; opt-in diagnostics report the cleanup outcome and timing without private contents

<!-- focused-spec:id=PH-25.diagnostics -->
#### Scenario: Transcript outcomes are observable without contents
- **WHEN** a revision is accepted, denied or rolled back with diagnostics enabled
- **THEN** local stderr reports correlated edit span, count, duration and outcome log without transcript data or identifiers, and diagnostics-off execution emits none of those signals

<!-- focused-spec:id=PH-25.context-env-compat -->
#### Scenario: The canonical Bash context path is invocation-local
- **WHEN** an eligible model Bash invocation receives an editable file
- **THEN** only `PILCROW_CONTEXT_FILE` is supplied by Pilcrow, it points to that invocation's file and is unavailable in ineligible Bash, and ambient spoofed values cannot grant context access

<!-- focused-spec:id=PH-25.missing-tool-result -->
#### Scenario: A transcript edit missing tool results is rejected with actionable feedback
- **WHEN** an otherwise valid model Bash transcript edit retains one or more tool calls but omits one or more of their corresponding results, and any results still present match in order
- **THEN** Pilcrow rejects the edit without changing the last accepted projection, and the editing invocation's error result includes: `[missing_tool_result] Transcript edit rejected: a tool call is missing its result. Keep the call and its result together, or remove both. Context unchanged.`
- **AND** the same code and English text are used regardless of which tool lost its result; the diagnostic includes no transcript contents, tool names or identifiers, and does not repair history or retry the edit automatically
- **AND** with local diagnostics enabled, the correlated `context.edit` span and completion log report the denial with reason `missing_tool_result`, and the existing count and duration metrics are emitted; disabled diagnostics emit no `context.edit` signals

<!-- focused-spec:id=PH-25.orphan-tool-result -->
#### Scenario: A transcript edit with orphan tool results is rejected with actionable feedback
- **WHEN** model Bash submits an otherwise valid working transcript edit containing one or more tool results whose call IDs are absent from the draft, with no other pairing defects
- **THEN** Pilcrow rejects the edit without changing the last accepted projection, and the editing invocation’s error result includes: `[orphan_tool_result] Transcript edit rejected: a tool result is missing its call. Restore the complete tool batch, or remove it in full. Context unchanged.`
- **AND** the diagnostic contains no transcript contents, tool names or IDs; Pilcrow neither repairs nor retries the edit automatically
- **AND** with local diagnostics enabled, the correlated `context.edit` span and completion log report the denial with reason `orphan_tool_result`, and the existing count and duration metrics are emitted; disabled diagnostics emit no `context.edit` signals

<!-- focused-spec:id=PH-25.edit-after-nonzero -->
#### Scenario: A valid edit survives ordinary Bash failure
- **WHEN** Bash completes a valid draft edit and subsequently exits nonzero without cancellation
- **THEN** the next ordinary provider request uses the edited prefix and includes the actual nonzero Bash result, without asking the model to submit the edit or replaying historical calls
