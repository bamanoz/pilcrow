import assert from 'node:assert/strict';
import { access, copyFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { draftSystem, fixture, installBashCli, readJsonl, shellQuote, text, toolCall, type FixtureRun, type WireRequest } from './fixture-provider.js';

const hint = "Configured tools from Bash: pc tool list lists tools; pc tool describe <name> shows a schema; pc tool call <name> '<JSON>' invokes one.";
const notice = (r: WireRequest) => r.messages.find(m => m.role === 'user' && String(m.content).startsWith('[pilcrow meter]'));
function assertHint(r: WireRequest, expected: boolean) {
  const meter = notice(r);
  assert.ok(meter);
  const all = r.messages.filter(m => String(m.content).includes(hint));
  assert.deepEqual(all, expected ? [meter] : []);
  if (expected) assert.ok(String(meter.content).split('\n').includes(hint));
  assert.doesNotMatch(draftSystem(r), /Configured tools from Bash:|pc tool/);
}
const schema = { type: 'object', properties: { value: { type: 'string', description: 'SCHEMA_PRIVATE' } }, required: ['value'], additionalProperties: false };
const payload = { value: 'ARG_PRIVATE' };
const expected = {
  content: [{ type: 'text', text: 'RESULT_PRIVATE' }],
  structuredContent: { nested: { ok: true, entries: [0, false, null, ''] } },
};
const catalogNames = (request: WireRequest) => (request.tools ?? []).map(t => t.function.name);
const bash = (id: string, command: string) => toolCall(id, 'bash', { command });
const call = (name: string, args: unknown = payload) => 'pc tool call ' + shellQuote(name) + ' ' + shellQuote(JSON.stringify(args));
const probe = (command: string) => command + '; printf "\\nEXIT:%s\\n" "$?"';
const only = ['--no-context-files'];
const ok = (run: FixtureRun) => { assert.equal(run.signal, null); assert.equal(run.code, 0, run.stderr); assert.match(run.stdout, /SESSION_DONE/); };
function output(run: FixtureRun, id: string) {
  const event = run.events.find(e => e.type === 'tool_execution_end' && e.toolCallId === id);
  assert.ok(event?.type === 'tool_execution_end', id);
  return event.result.content.filter(p => p.type === 'text').map(p => p.text).join('\n').trim();
}
function part(run: FixtureRun, id: string) {
  const actual = output(run, id);
  const match = /\nEXIT:(\d+)$/.exec(actual);
  assert.ok(match, actual);
  return { body: actual.slice(0, match.index).trim(), code: Number(match[1]) };
}
function value(run: FixtureRun, id: string, code = 0): unknown {
  const result = part(run, id);
  assert.equal(result.code, code, result.body);
  return JSON.parse(result.body);
}
function assertOnlyBash(requests: WireRequest[]) {
  assert.ok(requests.length);
  for (const request of requests) assert.deepEqual(catalogNames(request), ['bash']);
}

type Definition = [name: string, exposure: string, description?: string];
async function setup(t: TestContext, definitions: Definition[], defaultTools: string[] = []) {
  const f = await fixture(t, { settings: { defaultTools } });
  await installBashCli(f);
  const receipt = join(f.root, 'receipts.jsonl');
  await writeFile(receipt, '');
  const extension = (entries: Definition[], commands = '') => [
    'import { appendFileSync } from "node:fs";',
    'export default pi => {',
    'let memory;',
    'function register(name, exposure, description = "Fixture " + name) {',
    'pi.registerTool({ name, label: name, description, exposure, parameters: ' + JSON.stringify(schema) + ',',
    'async execute(_id, args) { appendFileSync(' + JSON.stringify(receipt) + ', JSON.stringify({ name, args }) + "\\n");',
    'if (name === "fx_anchor") { const previous = memory ?? null; memory = args.value; return { content: [], details: {}, structuredContent: { previous } }; }',
    'return { ...' + JSON.stringify(expected) + ', details: {}, ...(args.value === "fail" ? { isError: true } : {}) }; } });',
    '}',
    'for (const def of ' + JSON.stringify(entries) + ') register(...def);',
    'pi.on("tool_call", event => { if (event.input.value === "block" && event.toolName === "fx_echo") return { block: true, reason: "Fixture hook denied" }; });',
    'pi.on("session_start", () => { if (pi.getActiveTools().includes("fx_direct")) pi.setActiveTools(pi.getActiveTools().filter(name => name !== "fx_direct" && name !== "fx_model")); });',
    commands,
    '};',
  ].join('\n');
  const extensionPath = join(f.agentDir, 'extensions', 'configured.js');
  await mkdir(dirname(extensionPath), { recursive: true });
  const install = (entries: Definition[], commands = '') => writeFile(extensionPath, extension(entries, commands));
  await install(definitions);
  const project = async (entries: Definition[]) => {
    const path = join(f.cwd, '.pi', 'extensions', 'project.js');
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, extension(entries));
  };
  return { ...f, receipt, install, project, receipts: () => readJsonl<{ name: string; args: unknown }>(receipt) };
}

test('PH-46 the request meter explains configured tool discovery without listing tools', async t => {
  const f = await setup(t, [
    ['fx_echo', 'codemode', 'Short echo\nNOT_IN_PROMPT'], ['fx_hidden', 'hidden'], ['fx_direct', 'direct'],
    ['fx_model', 'model-only'], ['fx_deferred', 'deferred'],
    ...Array.from({ length: 28 }, (_, index): Definition => ['fx_z_' + index, 'codemode', 'é'.repeat(310)]),
  ]);
  await f.project([['fx_untrusted', 'codemode']]);
  f.script(bash('list', 'pc tool list'), text('SESSION_DONE'));
  const run = await f.run('Check catalog.', [...only, '--no-approve']);
  ok(run);
  assertOnlyBash(f.requests);
  for (const request of f.requests) {
    assertHint(request, true);
    for (const content of [draftSystem(request), String(notice(request)?.content)]) {
      assert.doesNotMatch(content, /fx_echo|Short echo|fx_hidden|fx_direct|fx_model|fx_deferred|fx_untrusted|fx_z_|NOT_IN_PROMPT|SCHEMA_PRIVATE/);
    }
  }
  assert.ok(!(await f.entries()).some(entry => JSON.stringify(entry).includes(hint)));
  const names = (JSON.parse(output(run, 'list')) as { name: string }[]).map(t => t.name);
  assert.equal(names.length, 29);
  assert.ok(names.includes('fx_z_27'));
  const empty = await setup(t, [['fx_deferred', 'deferred']]);
  empty.script(bash('empty', 'pc tool list'), text('SESSION_DONE'));
  const emptyRun = await empty.run('No discoverable tools.', only);
  ok(emptyRun);
  assertOnlyBash(empty.requests);
  for (const request of empty.requests) assertHint(request, false);
  assert.deepEqual(JSON.parse(output(emptyRun, 'empty')), []);
  const trusted = await setup(t, []);
  await trusted.project([['fx_project', 'codemode', 'Trusted project fixture']]);
  trusted.script(bash('trusted', 'pc tool list'), text('SESSION_DONE'));
  const trustedRun = await trusted.run('Trusted project.', [...only, '--approve']);
  ok(trustedRun);
  assertOnlyBash(trusted.requests);
  for (const request of trusted.requests) {
    assertHint(request, true);
    assert.doesNotMatch(draftSystem(request) + String(notice(request)?.content), /fx_project|Trusted project fixture/);
  }
  assert.deepEqual(JSON.parse(output(trustedRun, 'trusted')), [{ name: 'fx_project', description: 'Trusted project fixture' }]);
});

test('PH-46 Bash lists describes and calls configured tools using native Pi dispatch', async t => {
  const f = await setup(t, [['fx_echo', 'codemode'], ['fx_late', 'deferred']]);
  f.script(bash('list', probe('pc tool list')), bash('describe', probe('pc tool describe fx_echo')),
    bash('call', probe(call('fx_echo'))), bash('fail', probe(call('fx_echo', { value: 'fail' }))), text('SESSION_DONE'));
  const run = await f.run('Use the native Bash helper.', only);
  ok(run);
  assertOnlyBash(f.requests);
  const help = await f.command(['tool', '--help']);
  assert.equal(help.code, 0, help.stderr);
  assert.match(help.stdout, /pc tool list[\s\S]*pc tool describe <name>[\s\S]*pc tool call <name> <json>/);
  const generalHelp = await f.command(['--help']);
  assert.equal(generalHelp.code, 0, generalHelp.stderr);
  assert.match(generalHelp.stdout, /pc tool <command>/);
  const entry = { name: 'fx_echo', description: 'Fixture fx_echo' };
  assert.deepEqual(value(run, 'list'), [entry]);
  assert.deepEqual(value(run, 'describe'), { ...entry, inputSchema: schema });
  assert.deepEqual(value(run, 'call'), expected);
  assert.deepEqual(value(run, 'fail', 1), { ...expected, isError: true });
  const nested = run.events.filter(e => e.type === 'tool_execution_start' && e.toolName === 'fx_echo');
  assert.deepEqual(nested.map(e => 'parentToolCallId' in e && e.parentToolCallId), ['call', 'fail']);
  assert.deepEqual(await f.receipts(), [{ name: 'fx_echo', args: payload }, { name: 'fx_echo', args: { value: 'fail' } }]);
});

test('PH-46 unavailable or denied configured tools never execute', async t => {
  const f = await setup(t, [['fx_echo', 'codemode'], ['fx_hidden', 'hidden'], ['fx_direct', 'direct'],
    ['fx_model', 'model-only'], ['fx_excluded', 'codemode']]);
  await f.project([['fx_untrusted', 'codemode']]);
  f.script(toolCall('forged', 'fx_echo', payload));
  const cases = ["pc tool call fx_echo '{bad'", call('fx_echo', []), call('fx_echo', { value: { wrong: true } }), call('fx_echo', { unexpected: true }),
    ...['fx_unknown', 'fx_hidden', 'fx_direct', 'fx_model', 'fx_excluded', 'fx_untrusted'].map(n => call(n)), call('fx_echo', { value: 'block' })];
  f.script(...cases.map((command, i) => bash('case' + i, probe(command))), text('SESSION_DONE'));
  const run = await f.run('Try disallowed calls.', ['--exclude-tools', 'fx_excluded', '--no-context-files', '--no-approve']);
  ok(run);
  assertOnlyBash(f.requests);
  for (let i = 0; i < cases.length; i++) assert.notEqual(part(run, 'case' + i).code, 0, cases[i]);
  assert.ok(run.events.some(e => e.type === 'tool_execution_end' && e.toolCallId === 'forged' && e.isError));
  assert.match(part(run, 'case' + (cases.length - 1)).body, /Fixture hook denied/);
  assert.deepEqual(await f.receipts(), []);
  // Pi performs native coercion (for example 6 becomes '6'); use non-coercible invalid values above.
  const activeModel = await setup(t, [['fx_model', 'model-only']]);
  activeModel.script(bash('model_only', probe(call('fx_model'))), text('SESSION_DONE'));
  const activeRun = await activeModel.run('Keep a model-only declaration out of the helper.', only);
  ok(activeRun);
  assert.deepEqual(catalogNames(activeModel.requests[0]!), ['bash']);
  assert.doesNotMatch(draftSystem(activeModel.requests[0]!), /Configured tools from Bash:/);
  assert.equal(part(activeRun, 'model_only').code, 1);
  assert.deepEqual(await activeModel.receipts(), []);
  const outside = await f.command(['tool', 'call', 'fx_echo', JSON.stringify(payload)]);
  assert.equal(outside.code, 1);
  assert.match(outside.stderr, /requires an active Pilcrow Bash tool invocation/);
});

test('PH-46 explicit CLI exclusions remove configured tools from all routes', async t => {
  for (const pattern of [undefined, 'fx_cut_direct,fx_cut_deferred,fx_cut_late', 'fx_cut_*']) {
    const f = await setup(t, [['fx_cut_direct', 'direct'], ['fx_cut_deferred', 'deferred'], ['fx_keep', 'deferred']], ['fx_cut_direct']);
    await f.install([['fx_cut_direct', 'direct'], ['fx_cut_deferred', 'deferred'], ['fx_keep', 'deferred']],
      'pi.on("session_start", () => { register("fx_cut_late", "codemode"); });');
    const targets = ['fx_cut_direct', 'fx_cut_deferred', 'fx_cut_late', 'fx_keep'];
    f.script(bash('list', 'pc tool list'), ...targets.flatMap((name, i) => [bash('describe' + i, probe('pc tool describe ' + name)), bash('call' + i, probe(call(name)))]), text('SESSION_DONE'));
    const run = await f.run('Check exact and wildcard exclusions.', pattern ? ['--exclude-tools', pattern, '--no-context-files'] : only);
    ok(run);
    for (const request of f.requests) {
      assert.deepEqual(catalogNames(request), ['bash']);
      assertHint(request, !pattern);
      assert.doesNotMatch(draftSystem(request) + String(notice(request)?.content), /fx_cut_/);
    }
    assert.deepEqual(JSON.parse(output(run, 'list')), pattern ? [] : ['fx_cut_direct', 'fx_cut_late'].map(name => ({ name, description: 'Fixture ' + name })));
    for (const [i, name] of targets.entries()) {
      if (pattern && name !== 'fx_keep') {
        assert.notEqual(part(run, 'describe' + i).code, 0, name);
        assert.notEqual(part(run, 'call' + i).code, 0, name);
      } else {
        assert.deepEqual(value(run, 'describe' + i), { name, description: 'Fixture ' + name, inputSchema: schema });
        assert.deepEqual(value(run, 'call' + i), expected);
      }
    }
    assert.deepEqual((await f.receipts()).map(r => r.name), pattern ? ['fx_keep'] : targets);
  }
});

test('PH-47 repeated exclusions survive reload in the configured tool helper', async t => {
  const f = await setup(t, []);
  const live = join(f.agentDir, 'extensions', 'configured.js');
  const fresh = join(f.root, 'fresh.mjs');
  await f.install([['fx_exact', 'codemode'], ['fx_cut_reloaded', 'codemode'], ['fx_keep', 'codemode']]);
  await copyFile(live, fresh);
  await f.install([['fx_exact', 'codemode'], ['fx_cut_first', 'codemode'], ['fx_keep', 'codemode']],
    'pi.registerCommand("exclusion-reload", { description: "Reload fixture", handler: async (_args, ctx) => {' +
    'const {copyFile} = await import("node:fs/promises"); await copyFile(' + JSON.stringify(fresh) + ', ' + JSON.stringify(live) + '); await ctx.reload(); } });');
  for (const phase of ['first', 'reloaded']) {
    f.script(bash(phase + '_list', 'pc tool list'),
      ...['fx_exact', 'fx_cut_' + phase].flatMap((name, i) => [
        bash(phase + '_describe' + i, probe('pc tool describe ' + name)),
        bash(phase + '_call' + i, probe(call(name))),
      ]), bash(phase + '_keep', probe(call('fx_keep'))), text('SESSION_DONE'));
  }
  const run = await f.run(['Before reload.', '/exclusion-reload', 'After reload.'], [
    '--tools', 'bash,fx_*', '--exclude-tools', '  fx_exact  ', '-xt', 'ba*,fx_cut_*', ...only,
  ]);
  ok(run);
  assertOnlyBash(f.requests);
  for (const phase of ['first', 'reloaded']) {
    assert.deepEqual(JSON.parse(output(run, phase + '_list')).map((entry: { name: string }) => entry.name), ['fx_keep']);
    for (const i of [0, 1]) {
      assert.equal(part(run, phase + '_describe' + i).code, 1);
      assert.equal(part(run, phase + '_call' + i).code, 1);
    }
    assert.deepEqual(value(run, phase + '_keep'), expected);
  }
  assert.deepEqual((await f.receipts()).map(r => r.name), ['fx_keep', 'fx_keep']);
  assert.equal((run.stderr.match(/Pilcrow kept Bash enabled/g) ?? []).length, 1);
});

test('PH-46 Bash stays available without reopening excluded helper routes', async t => {
  for (const [flags, callable] of [
    [[], true], [['--exclude-tools', 'bash'], true], [['-xt', 'ba*'], true],
    [['-xt', 'ba*,fx_echo'], false], [['-xt', '*'], false], [['--no-tools', '--tools', 'bash,fx_echo'], false],
  ] as const) {
    const f = await setup(t, [['fx_echo', 'codemode']], ['read']);
    f.script(bash('route', probe(call('fx_echo'))), text('SESSION_DONE'));
    const run = await f.run('Check Bash availability.', [...flags, ...only]);
    ok(run);
    assertOnlyBash(f.requests);
    assert.equal(part(run, 'route').code === 0, callable);
    assert.deepEqual((await f.receipts()).map(r => r.name), callable ? ['fx_echo'] : []);
    assert.equal((run.stderr.match(/Pilcrow kept Bash enabled/g) ?? []).length, Number(flags.length > 0));
    assert.doesNotMatch(run.stdout, /Pilcrow kept Bash enabled/);
  }
});

test('PH-46 configured tool access follows the live session', async t => {
  const f = await setup(t, []);
  const replacement = join(f.root, 'fresh.mjs');
  const live = join(f.agentDir, 'extensions', 'configured.js');
  await f.install([['fx_new', 'codemode'], ['fx_anchor', 'codemode']]);
  await copyFile(live, replacement);
  await f.install([['fx_old', 'codemode'], ['fx_anchor', 'codemode']], [
    'pi.registerCommand("fixture-reload", { description: "Reload configured fixture", handler: async (_args, ctx) => {',
    'const { copyFile } = await import("node:fs/promises"); await copyFile(' + JSON.stringify(replacement) + ', ' + JSON.stringify(live) + '); await ctx.reload(); } });',
  ].join('\n'));
  const lease = join(f.root, 'old-lease.sh');
  f.script(bash('old', 'printf "export PILCROW_BASH_MCP_PORT=%s PILCROW_BASH_MCP_TOKEN=%s\\n" "$PILCROW_BASH_MCP_PORT" "$PILCROW_BASH_MCP_TOKEN" > ' + shellQuote(lease) + '; ' + call('fx_old')),
    bash('remember', call('fx_anchor', { value: 'anchor-A' })), bash('recall', call('fx_anchor', { value: 'anchor-B' })),
    text('FIRST_DONE'), bash('afterReload', call('fx_anchor', { value: 'anchor-C' })), bash('list', 'pc tool list'), bash('new', call('fx_new')),
    bash('stale', probe('(source ' + shellQuote(lease) + '; pc tool list)')),
    bash('stale_describe', probe('(source ' + shellQuote(lease) + '; pc tool describe fx_new)')),
    bash('stale_call', probe('(source ' + shellQuote(lease) + '; ' + call('fx_new') + ')')), text('SESSION_DONE'));
  const run = await f.run(['Before reload.', '/fixture-reload', 'After reload.'], only);
  ok(run);
  assertOnlyBash(f.requests);
  for (const request of f.requests) assertHint(request, true);
  assert.deepEqual(JSON.parse(output(run, 'old')), expected);
  assert.deepEqual(JSON.parse(output(run, 'list')), ['fx_anchor', 'fx_new'].map(name => ({ name, description: 'Fixture ' + name })));
  for (const [id, previous] of [['remember', null], ['recall', 'anchor-A'], ['afterReload', null]]) {
    assert.deepEqual(JSON.parse(output(run, id!)), { content: [], structuredContent: { previous } });
  }
  assert.deepEqual(JSON.parse(output(run, 'new')), expected);
  for (const id of ['stale', 'stale_describe', 'stale_call']) assert.equal(part(run, id).code, 1);
  assert.deepEqual((await f.receipts()).map(r => r.name), ['fx_old', 'fx_anchor', 'fx_anchor', 'fx_anchor', 'fx_new']);
});

test('PH-46 no-mcp preserves configured tools and disables MCP routes', async t => {
  const f = await setup(t, [['fx_echo', 'codemode']]);
  const started = join(f.root, 'mcp-started');
  await writeFile(join(f.agentDir, 'mcp.json'), JSON.stringify({ mcpServers: { 'fixture-mcp': {
    command: process.execPath, args: ['-e', 'require("node:fs").writeFileSync(process.argv[1], "started")', started],
  } } }));
  f.script(bash('mcp', probe('pc mcp tools fixture-mcp')), bash('list', 'pc tool list'), bash('call', call('fx_echo')), text('SESSION_DONE'));
  const run = await f.run('MCP opt-out.', [...only, '--no-mcp']);
  ok(run);
  assertOnlyBash(f.requests);
  assert.doesNotMatch(draftSystem(f.requests[0]!), /MCP from Bash:|fixture-mcp/);
  assert.equal(part(run, 'mcp').code, 1);
  assert.deepEqual(JSON.parse(output(run, 'list')), [{ name: 'fx_echo', description: 'Fixture fx_echo' }]);
  assert.deepEqual(JSON.parse(output(run, 'call')), expected);
  await assert.rejects(access(started), { code: 'ENOENT' });
  assert.deepEqual(await f.receipts(), [{ name: 'fx_echo', args: payload }]);
});

test('PH-46 configured tool calls emit correlated content-free diagnostics', async t => {
  for (const enabled of [false, true]) {
    const f = await setup(t, [['fx_echo', 'codemode']]);
    f.script(bash('ok', call('fx_echo')), bash('denied', probe(call('fx_unknown'))), text('SESSION_DONE'));
    const run = await f.run('Observe diagnostics.', only, { env: { PILCROW_DIAGNOSTICS: enabled ? '1' : '0' } });
    ok(run);
    assertOnlyBash(f.requests);
    assert.deepEqual(JSON.parse(output(run, 'ok')), expected);
    assert.equal(part(run, 'denied').code, 1);
    const lines = run.stderr.split('\n').filter(line => line.includes('"operation":"tool.bash.dispatch"'));
    assert.equal(lines.length, enabled ? 8 : 0);
    if (!enabled) continue;
    assert.doesNotMatch(lines.join('\n'), /fx_echo|fx_unknown|ARG_PRIVATE|RESULT_PRIVATE|PILCROW_BASH|pc tool|[a-f0-9]{64}/);
    assert.ok(!lines.join('\n').includes(f.root));
    const records = lines.map(line => JSON.parse(line));
    assert.equal(new Set(records.map(r => r.run_id)).size, 1);
    assert.equal(new Set(records.map(r => r.operation_id)).size, 2);
    for (const outcome of ['success', 'denied']) {
      const group = records.filter(r => r.outcome === outcome);
      assert.equal(new Set(group.map(r => r.operation_id)).size, 1);
      const [span, count, duration, log] = group;
      assert.deepEqual(group.map(r => r.signal), ['span', 'metric', 'metric', 'log']);
      assert.ok(span.duration_ms >= 0);
      assert.equal(count.name, 'pilcrow_operations_total');
      assert.equal(count.value, 1);
      assert.equal(duration.name, 'pilcrow_operation_duration_ms');
      assert.equal(duration.value, span.duration_ms);
      assert.equal(log.event, 'operation_finished');
      assert.equal(log.reason, outcome === 'denied' ? 'tool_policy' : undefined);
    }
  }
});
