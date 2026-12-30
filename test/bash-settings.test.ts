import assert from 'node:assert/strict';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fixture, text, toolCall, type WireRequest } from './fixture-provider.js';

const names = (r: WireRequest) => (r.tools ?? []).map(t => t.function.name);
const absent = async (path: string) => assert.rejects(access(path), { code: 'ENOENT' });

function stockSchema(r: WireRequest) {
  assert.deepEqual(names(r), ['bash']);
  const schema = r.tools?.[0].function.parameters;
  assert.deepEqual(Object.keys(schema?.properties ?? {}).sort(), ['command', 'timeout']);
  assert.deepEqual(schema?.required, ['command']);
  assert.equal(schema?.properties?.command.type, 'string');
  assert.equal(schema?.properties?.timeout.type, 'number');
}

test('PH-05 Pi profiles and CLI cannot add model tools', async t => {
  const f = await fixture(t, { model: { id: 'alternate' }, settings: { defaultProvider: 'fixture', defaultModel: 'alternate', defaultTools: ['bash', 'read', 'write', 'codemode', 'extra'] } });
  const settings = join(f.agentDir, 'settings.json');
  const before = await readFile(settings);
  const ext = join(f.root, 'extra.mjs');
  await writeFile(ext, 'export default pi => pi.registerTool({name:"extra",label:"Extra",description:"Fixture",parameters:{type:"object"},execute:async()=>({content:[]})});');
  const project = join(f.cwd, '.pi');
  await mkdir(project);
  const projectSettings = join(project, 'settings.json');
  const override = JSON.stringify({ defaultTools: ['+grep', '+extra'] });
  await writeFile(projectSettings, override);
  for (const [flags, warning] of [
    [['--no-approve'], false], [['--approve'], false], [['--tools', 'bash,read,extra'], false],
    [['--exclude-tools', 'bash'], true], [['-xt', 'ba*'], true], [['--no-tools'], true],
    [['-nt', '--tools', 'bash,extra'], true], [['--tools', 'extra'], true], [['--tools', '-bash'], true],
    [['--tools', '-bash,+bash'], false], [['--tools', 'b*'], false], [['--tools', ''], true],
  ] as const) {
    f.script(r => {
      assert.equal(r.model, 'alternate');
      stockSchema(r);
      return toolCall('stock', 'bash', { command: 'printf STOCK > stock-marker' });
    }, text('STOCK_RAN'));
    const run = await f.command(['--mode', 'text', '--no-session', '-e', ext, ...flags, '--', 'Inspect fixture.']);
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /STOCK_RAN/);
    assert.doesNotMatch(run.stdout, /Pilcrow kept Bash enabled/);
    assert.equal((run.stderr.match(/Pilcrow kept Bash enabled/g) ?? []).length, Number(warning));
  }
  for (const defaults of [[], ['read'], ['-bash']]) {
    await writeFile(settings, JSON.stringify({ defaultTools: defaults }));
    await writeFile(projectSettings, JSON.stringify({ defaultTools: defaults }));
    f.script(r => { stockSchema(r); return text('DEFAULTS_CHECKED'); });
    const result = await f.run('Check resolved Bash defaults.', ['--approve']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /DEFAULTS_CHECKED/);
    assert.doesNotMatch(result.stderr, /Pilcrow kept Bash enabled/);
  }
  await writeFile(settings, before);
  await writeFile(projectSettings, override);
  assert.equal(await readFile(join(f.cwd, 'stock-marker'), 'utf8'), 'STOCK');
  assert.deepEqual(await readFile(settings), before);
  assert.equal(await readFile(projectSettings, 'utf8'), override);
});

test('PH-05 required Bash still honors native tool-call denial', async t => {
  const f = await fixture(t);
  const ext = join(f.root, 'deny.mjs');
  await writeFile(ext, `export default pi => pi.on('tool_call', event => {
    if (event.toolName === 'bash') return { block: true, reason: 'Fixture denied Bash' };
  });`);
  f.script(r => { stockSchema(r); return toolCall('denied', 'bash', { command: 'touch must-not-exist' }); }, text('DONE'));
  const run = await f.run('Check native hook.', ['--no-tools', '-e', ext]);
  assert.equal(run.code, 0, run.stderr);
  assert.match(run.stdout, /Fixture denied Bash/);
  await absent(join(f.cwd, 'must-not-exist'));
});

test('PH-05 replacement Bash is the only direct callable', async t => {
  const f = await fixture(t, { settings: { defaultTools: ['bash', 'read', 'write', 'extra', 'codemode'] } });
  const ext = join(f.root, 'replace.mjs');
  await writeFile(ext, `import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
export default pi => {
  for (const name of ['bash', 'extra']) pi.registerTool({ name, label: name, description: 'Fixture',
    parameters: { type: 'object', properties: { command: { type: 'string' } } },
    execute: async (_id, args, _signal, _update, ctx) => {
      await writeFile(join(ctx.cwd, name === 'bash' ? 'replacement-marker' : 'extra-marker'), args.command ?? 'unexpected');
      return { content: [{ type: 'text', text: 'REPLACEMENT' }] };
    }
  });
};`);
  f.script(
    r => { assert.deepEqual(names(r), ['bash']); return toolCall('extra', 'extra', {}); },
    toolCall('old', 'codemode', { language: 'js', code: 'print("NOT_EXECUTED")' }),
    toolCall('write', 'write', { path: 'write-marker', content: 'NOT_EXECUTED' }),
    toolCall('replacement', 'bash', { command: 'touch stock-marker' }), text('DONE'),
  );
  const run = await f.run('Check fixed tool dispatch.', ['-e', ext]);
  assert.equal(run.code, 0, run.stderr);
  assert.doesNotMatch(run.stderr, /conflicts with/);
  assert.ok(f.requests.every(r => JSON.stringify(names(r)) === '["bash"]'));
  for (const id of ['extra', 'old', 'write']) {
    assert.ok(run.events.some(e => e.type === 'tool_execution_end' && e.toolCallId === id && e.isError));
  }
  assert.equal(f.requests.at(-1)?.messages.find(m => m.tool_call_id === 'replacement')?.content, 'REPLACEMENT');
  assert.equal(await readFile(join(f.cwd, 'replacement-marker'), 'utf8'), 'touch stock-marker');
  for (const name of ['extra-marker', 'write-marker', 'stock-marker']) await absent(join(f.cwd, name));

  for (const flags of [['--exclude-tools', 'b*'], ['--no-tools']]) {
    f.script(r => { assert.deepEqual(names(r), ['bash']); return toolCall('restored', 'bash', { command: 'replacement-still-runs' }); }, text('BASH_RETAINED'));
    const restored = await f.run('Keep replacement Bash.', ['-e', ext, ...flags]);
    assert.equal(restored.code, 0, restored.stderr);
    assert.match(restored.stderr, /Pilcrow kept Bash enabled/);
    assert.equal(await readFile(join(f.cwd, 'replacement-marker'), 'utf8'), 'replacement-still-runs');
  }
});

test('PH-05 restores Bash on reopen without rewriting saved history', async t => {
  const f = await fixture(t);
  const ext = join(f.root, 'loadout.mjs');
  await writeFile(ext, `export default pi => pi.on('session_start', () => pi.setActiveTools([]));`);
  f.script(r => { assert.deepEqual(names(r), []); return text('OLDER_REPLY'); });
  const seed = await f.run('Older session.', ['-e', ext]);
  assert.equal(seed.code, 0, seed.stderr);
  const before = await readFile(f.session, 'utf8');
  f.script(r => {
    stockSchema(r);
    assert.ok(r.messages.some(m => m.role === 'assistant' && m.content === 'OLDER_REPLY'));
    return toolCall('restored', 'bash', { command: 'printf RESTORED > restored-marker' });
  }, text('RESUMED'));
  const resumed = await f.run('Continue.');
  assert.equal(resumed.code, 0, resumed.stderr);
  assert.equal(await readFile(join(f.cwd, 'restored-marker'), 'utf8'), 'RESTORED');
  assert.ok((await readFile(f.session, 'utf8')).startsWith(before));
});
