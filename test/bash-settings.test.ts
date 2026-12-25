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
  for (const [flags, active] of [
    [['--no-approve'], true], [['--approve'], true], [['--approve', '--tools', 'bash,read,extra'], true],
    [['--approve', '--exclude-tools', 'bash'], false], [['--approve', '--no-tools'], false],
    [['--no-approve', '--tools', 'extra'], false],
  ] as const) {
    f.script(r => {
      assert.equal(r.model, 'alternate');
      if (active) stockSchema(r);
      else assert.deepEqual(names(r), []);
      return active ? toolCall('stock', 'bash', { command: 'printf STOCK > stock-marker' }) : text('NO_BASH');
    });
    if (active) f.script(text('STOCK_RAN'));
    const run = await f.command(['--mode', 'text', '--no-session', '-e', ext, ...flags, '--', 'Inspect fixture.']);
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, active ? /STOCK_RAN/ : /NO_BASH/);
  }
  for (const [profile, projectDefaults, flags, active] of [
    [[], [], [], true], [['read'], ['read'], [], true], [['-bash'], ['-bash'], [], true],
    [['-bash'], ['-bash'], ['--tools', '-bash'], false], [[], ['read'], ['--tools', 'read'], false],
  ] as const) {
    await writeFile(settings, JSON.stringify({ defaultTools: profile }));
    await writeFile(projectSettings, JSON.stringify({ defaultTools: projectDefaults }));
    f.script(r => { assert.deepEqual(names(r), active ? ['bash'] : []); return text('DEFAULTS_CHECKED'); });
    const result = await f.run('Check resolved Bash defaults.', ['--approve', ...flags]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /DEFAULTS_CHECKED/);
  }
  await writeFile(settings, before);
  await writeFile(projectSettings, override);
  assert.equal(await readFile(join(f.cwd, 'stock-marker'), 'utf8'), 'STOCK');
  assert.deepEqual(await readFile(settings), before);
  assert.equal(await readFile(projectSettings, 'utf8'), override);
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

  for (const flag of ['--exclude-tools', '--no-tools']) {
    f.script(r => { assert.deepEqual(names(r), []); return toolCall('disabled', 'bash', { command: 'wrong' }); }, text('BASH_DISABLED'));
    const disabled = await f.run('Keep Bash disabled.', ['-e', ext, flag, ...(flag === '--exclude-tools' ? ['bash'] : [])]);
    assert.equal(disabled.code, 0, disabled.stderr);
    assert.ok(disabled.events.some(e => e.type === 'tool_execution_end' && e.toolCallId === 'disabled' && e.isError));
    assert.equal(await readFile(join(f.cwd, 'replacement-marker'), 'utf8'), 'touch stock-marker');
  }
});
