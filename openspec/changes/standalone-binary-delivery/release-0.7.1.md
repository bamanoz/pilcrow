# Pilcrow 0.7.1 release qualification amendment

Status: operator-approved implementation and full stable release. The operator instructed that the existing runtime exceptions carry to this new release and approved the complete plan. This amendment governs exactly `0.7.1`, never a version range. Preserve the 0.5.0, 0.6.0 and 0.7.0 decisions and evidence. No installed CLI or profile changes.

## Release scope and gates

- Reconcile the two already implemented PH-25 transcript-diagnostic changes in dependency order (missing result, then orphan result). Verify their independent working checkpoints and preflight native archives in an isolated copy. Promote all surviving exact bindings to `current`, preserving selectors and unrelated scopes; validate and execute current source evidence. Include the already-published upstream main commit `057e825` (CLI help) without overwriting dirty local work. No unrelated change archives.
- Patch version `0.7.1` in `package.json`; keep `bun.lock` synchronized. Before release, test the upstream exact stable OMP agent/native/utils pins (19.8.6 observed at preflight, with Pi agent/TUI 1.10.0 unchanged) in an isolated fresh install. Promote only if compatible with the same source runtime/specification checks; retain the current pins with explicit evidence if the trial fails. Do not upgrade a separately installed OMP.
- Use one clean reviewed source commit and frozen lock for the npm receipt and all three standalone archives (darwin-arm64, linux-arm64-gnu, windows-x64). Require exact native macOS and Linux arm64 acceptance; require the correct Windows ZIP, name, version/commit and SHA-256 but do not run Windows/ConPTY. Record `not_run` with exception `0.7.1-windows-runtime`.
- For Docker, use the same verified npm bytes; require both exact OCI child manifests/configs, labels, index identity, blob integrity, protected versioned tag and authenticated registry prerequisites. Require exact native Linux arm64 candidate acceptance. Do not execute or emulate Linux amd64. Record `not_run` with exception `0.7.1-linux-amd64-runtime`. Verify clean anonymous retrieval of both children and all their blobs; run the downloaded arm64 child natively. Promote the same raw versioned index to `latest` only after that verification and destination checks. Do not change any existing versioned tag or protection rule without separate authority.
- After preflight for every channel and the exact standalone matrix, publish npm and independently verify exact bytes and anonymous install; publish the matching source commit/annotated tag and GitHub Release standalone assets with public checksum verification. Complete the Docker version tag and then alias from the same retained OCI bytes. Record each publication separately; do not close a partial release as complete. Leave active local launcher unchanged.

## Native and executable scope

The existing `standalone-binary-delivery`, `publish-dockerhub-image` and `publish-dockerhub-latest` changes own these amended requirements. Preserve all prior scenario IDs, exact selectors and unmodified clauses. Add the independently failing version-specific PH-35 gate scenario; the real public index and alias verification are operator readbacks, not fixture passes.

| Native occurrence | Exact final executable evidence |
| --- | --- |
| standalone-binary-delivery / PH-34.release-verified-matrix | `node-test::test/standalone-release.test.ts::PH-34 complete standalone matrix records the exact release bytes` |
| standalone-binary-delivery / PH-34.release-incomplete-matrix | `node-test::test/standalone-release.test.ts::PH-34 incomplete standalone matrix cannot advance` |
| publish-dockerhub-image / PH-35.release-0.7.1-matrix | `node-test::test/docker-release.test.ts::PH-35 qualifies both exact 0.7.1 Docker children without an amd64 runtime pass` |
| publish-dockerhub-image / PH-35.release-0.7.0-matrix | Existing exact 0.7.0 selector, unchanged |
| publish-dockerhub-image / PH-35.release-denial | `node-test::test/docker-release.test.ts::PH-35 gate denies unsafe Docker Hub promotion and reports the preflight failure` |
| publish-dockerhub-image / PH-36.container-profile | Existing `node-test::test/docker-release.test.ts::PH-36 exact native Docker candidate retains the mounted profile`, run against exact 0.7.1 arm64 config digest |

During implementation add only this new registry row to the existing scope in `.focused-spec/evidence.yaml` (the row does not exist in planning):

```yaml
    PH-35.release-0.7.1-matrix:
      evidence:
        - "node-test::test/docker-release.test.ts::PH-35 qualifies both exact 0.7.1 Docker children without an amd64 runtime pass"
```

### Exact application changes

- `scripts/standalone-matrix.mjs`: set `windowsRuntimeExceptions = new Set(['0.6.0', '0.7.0', '0.7.1'])`. The existing dynamic exception, mandatory `verifyBytes`, candidate identity, macOS/Linux receipts and nonpublishing output behavior remain unchanged.
- `scripts/docker-release-gate.mjs`: replace the `release070` boolean with `const skipAmd64Runtime = version === '0.7.0' || version === '0.7.1';`. Use it in the same version allowlist, raw platform document checks, amd64 runtime-only skip, index descriptor size check and full receipt branch. The exception field becomes `exception: version + '-linux-amd64-runtime'`. Retain the 0.5.0 path unchanged, default-deny all other versions, including prerelease and 0.7.2. Do not loosen any digest, index, ARM acceptance or destination check.
- `scripts/docker-release-smoke.mjs`: add exact `0.7.1` to the existing accepted version list and usage text. Keep the native-engine, exact config, workspace, profile, startup and cleanup assertions unchanged. No emulation or amd64 execution required for 0.7.1.
- `docs/releasing.md`: expand the exact Windows and Docker policy bullets for 0.7.1 and state that PH-36 uses the current exact release version. Keep prior policy history and pending checklist clarification.

### Exercise the real gates first (red, then green)

In `test/standalone-release.test.ts`, wrap the existing 0.7.0 exception-only positive block and the exception denial block separately with `for (const exceptedVersion of ['0.7.0', '0.7.1'])`, and replace the fixture version in each block with `exceptedVersion`. In the positive block assert the literal computed expectation `[exceptedVersion, commit]`, the same exact Windows target/artifact/digest/toolchain and `evidence: { result: 'not_run', exception: exceptedVersion + '-windows-runtime' }`; require the Windows checksum line and existing correlated success diagnostics. The denial block must preserve all existing assertions for each version: absence of macOS or Linux receipt, wrong Windows build commit, missing Windows ZIP and tampered ZIP deny with the original reasons and no success output or matrix write. Change the unapproved version fixture from `0.7.1` to `0.7.2`, remove Windows acceptance and assert `invalid_receipt` with no output. Keep the ordinary native-matrix path and the historical 0.6.0 test exactly as before.

In `test/docker-release.test.ts` parameterize `evidence070(version = '0.7.0')` by extracting the existing version constant to the parameter (labels, acceptance version, index and remote tag still generated from that supplied version). Keep the existing 0.7.0 positive scenario and add this new exact top-level test. Its expected object is independent of the gate's decision; the fixture supplies the raw OCI documents and known digests, not the outcome:

```ts
test('PH-35 qualifies both exact 0.7.1 Docker children without an amd64 runtime pass', async t => {
  const root = await mkdtemp(join(process.env.PILCROW_TEST_TMPDIR ?? tmpdir(), 'pilcrow-docker-gate-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const fixture = evidence070('0.7.1');
  const file = join(root, 'evidence.json');
  await writeFile(file, JSON.stringify(fixture));
  const run = spawnSync(process.execPath, [gate, file], { encoding: 'utf8', timeout: 5000 });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const { runId, elapsedMs, stage, ...receipt } = JSON.parse(run.stdout);
  assert.equal(stage, 'conflict-preflight');
  assert.match(runId, /^[a-f0-9-]+$/);
  assert.ok(elapsedMs >= 0);
  assert.deepEqual(receipt, { outcome: 'ready-for-explicit-publish', version: '0.7.1',
    revision: fixture.revision, archive: fixture.archive, index: fixture.index.digest,
    platforms: fixture.candidates.map(({ platform, image, manifest }, i) => ({ platform, image, manifest, runtime: i === 0 ?
      { result: 'passed', native: true } : { result: 'not_run', exception: '0.7.1-linux-amd64-runtime' } })) });
  assert.deepEqual(assess({ ...fixture, remote: { ...fixture.remote, state: 'present', digest: fixture.index.digest } }),
    { ...receipt, outcome: 'verify-existing' });
  assert.deepEqual(assess(evidence070('0.7.2')), { outcome: 'blocked', reason: 'invalid-release-input' });
  assert.deepEqual(assess(evidence070('0.7.1-rc.1')), { outcome: 'blocked', reason: 'invalid-release-input' });
});
```

In the existing 0.7.0 exact-positive test change the unapproved version/tag from 0.7.1 to 0.7.2; its receipt still asserts 0.7.0. In the existing denial test run the `evidence070()` candidate, `replace` helper and all subsequent candidate-specific checks for both `'0.7.0'` and `'0.7.1'`. Also assert for each version that changing the hashed index's amd64 descriptor size while recomputing its own digest produces `index-matrix-mismatch`, and that a valid raw config from the other version (rehash config/manifest/index) denies `platform-identity-mismatch` by its version label. Preserve the existing baseline 0.5.0 denials and JSON stage outcome/elapsed/run ID check on the real CLI. Run the existing smoke nonmatching-engine test with both exact versions: expect the same `native-engine-platform-mismatch` and clean termination before image inspection or runtime.

## Verification and release completion

- Run the exact changed native cases before applying the gate changes: new 0.7.1 positive cases must fail on the old version denial, not a setup problem. Append the new Focused Spec row only after the new exact test exists. Build and verify exact selectors; use the installed Focused Spec verify guidance and native OpenSpec strict validation. Re-run the regression assertions against controlled isolated copies reverting 0.7.1 allowlist support, removing the Windows ZIP digest check, bypassing required native arm64 or raw OCI config validation, and removing the 0.7.1 smoke argument entry; confirm intended behavioral failures, compare protected bytes and rerun after restoration. Preserve previous denial checks. No registry writes in fixture tests.
- Reuse the standalone matrix's existing correlated span, count/duration metrics and stage completion log, with bounded denial reasons and no fixture canaries. Docker gate emits the existing single sanitized runId/stage/outcome/elapsedMs receipt and bounded reason; retain per-stage smoke and public verification outcomes. No new telemetry exporter. `not_run` is not a pass.
- Run `npm test`, `npm run spec:validate`, `npm run spec:verify`, both exact PH-34 cases, both exact PH-35 matrix cases and PH-35 denial. The native source pipeline partitions artifact-only PH-33/PH-36 away from npm evidence. Exercise PH-33 on both exact required standalone archives and PH-36 on the exact native arm64 image, including download-back. Do not count ordinary skips as acceptance. Use the documented concurrency cap only for load-sensitive reruns and record default-run failures separately.
- Complete the release checklist from [the maintainer guide](../../../docs/releasing.md): clean commit and same-version artifacts, package identity and digest, authorized npm account, public readbacks, exact tag and GitHub assets, Docker native-arm64 and both clean anonymous pull paths, then unchanged-index alias. Keep verified outputs under CC `deployments/pilcrow/versions/0.7.1/` and stage/cleanup uniquely owned resources. Confirm disk reserves (host and VM) first. Do not use production Docker contexts, provision a new runner, prune shared caches, or install the release locally. No public writes when preflight or required verification is unresolved.

## Preflight observations (before implementation)

- Public npm and GitHub Release latest: 0.7.0. GitHub authentication is available; local main `5958bfa` is behind origin/main `057e825` with nonoverlapping CLI help edits. No public 0.7.1 tag observed.
- npm CLI `whoami` returned E401, so publication requires official interactive authentication and verification; no credentials in artifacts. A local macOS arm64 host and Docker Desktop Linux arm64 engine are available. Confirm authorized Docker Hub repository/tag policy and a fresh anonymous pull path before publication; do not assume past authorization. Host output space observed 33 GiB; check peak use and VM capacity before builds.
- The default prior gate cannot accept 0.7.1: this is a native contract change, not a transient failure or a reason to bypass the gate. Preserve earlier release receipts and open historical tasks; extend only the exact new version.

## Source qualification

- Both PH-25 scopes passed with the restored global bindings before archival. Isolated native archive rehearsal and the real missing-result then orphan-result archives produced identical canonical output, including both diagnostics. Surviving selectors are enrolled in `current`; strict validation reported 10 native items, 89 enrollments, and 100 unique targets.
- The new PH-34/PH-35 and smoke cases failed on the previous exact-version denial, then passed on the amended gates. Isolated rule reversions detected loss of 0.7.1 support, Windows ZIP digest checks, required arm64 acceptance and raw OCI config validation. PH-36 and PH-33 require exact artifacts.
- With exact OMP agent/native/utils 19.8.6 and unchanged Pi/TUI 1.10.0, an isolated fresh install passed strict validation, source evidence verification, and default `npm test` (118 passed, four artifact/host-specific skips, no failures). The candidate uses those exact dependencies.
