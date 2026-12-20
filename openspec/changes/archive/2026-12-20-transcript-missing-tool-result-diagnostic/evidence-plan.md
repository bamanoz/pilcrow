# Planned exact evidence

Planning only. Keep the existing OpenSpec Markdown format, registry and Node runner. After approval, bind the new scenario in `.focused-spec/evidence.yaml` as follows (use `planned:` only while its exact test is absent). Bind every unchanged PH-25 scenario present in the delta under this same scope by copying its existing `current` row; do not change those selectors or the `current` scope during apply. At archive, explicitly move the new binding to `current` and revalidate it there.

```yaml
  transcript-missing-tool-result-diagnostic:
    PH-25.missing-tool-result:
      evidence:
        - "node-test::test/context-transcript.test.ts::PH-25 reports missing transcript tool results without committing the edit"
```

Implement one top-level Node test in `test/context-transcript.test.ts` using `fixture`, real `pc`, and the scripted loopback provider. Seed a complete historical batch with harmless synthetic calls. Exercise a Bash edit of a historical Codemode call and a Codemode edit of a historical Bash call; add a seeded parallel batch and omit its first result with a later matching result still present. In each rejection, the draft also replaces a user marker, so a provider-request assertion can distinguish the old and proposed prefixes. Assert the next request retains the old marker and historical call/results, has exactly one new editing result with the spec-defined text/code and no injected names, IDs, paths, or marker, and makes no speculative request with the rejected marker. Check the corresponding CLI tool-end result has `isError: true`. Do not execute historical calls again. Inspect the requests and tool events, not only stdout text or exit code.

In the same test, exercise a malformed manifest as a generic denial control and submit a corrected edit removing the complete call/result pair (or keeping the complete batch) to prove the corrected prefix is used and no missing-result diagnostic emitted. With diagnostics enabled, parse stderr as in the existing PH-25 diagnostics test: correlate denial and success `context.edit` span, count, duration, and completion log; assert the denial reason, success without the rejection reason, and absence of sentinel content or identifiers. Repeat the missing-result edit with diagnostics off and assert the tool result still contains the diagnostic while stderr emits no `context.edit` signals. Add non-enrolled validator controls in the transcript test suite for classification precedence and boundary cases.
