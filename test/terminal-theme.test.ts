import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { hostname } from 'node:os';
import test, { type TestContext } from 'node:test';
import { stripVTControlCharacters as plain } from 'node:util';
import { fixture, text, toolCall } from './fixture-provider.js';

const hasExpect = process.platform !== 'win32' && spawnSync('expect', ['-v']).status === 0;
const pty = { skip: !hasExpect && 'requires expect for a PTY' };
const setup = String.raw`set timeout 8
set stty_init "rows 52 columns 110"
fconfigure stdout -buffering none
match_max -d 65536
spawn -noecho {*}$argv
proc see {word} {
  expect {
    -exact $word {}
    timeout {puts "missing: $word"; exit 124}
    eof {puts "ended before: $word"; exit 125}
  }
}
proc drain {seconds} {
  expect -timeout $seconds {
    -exact "UNUSED_THEME_SENTINEL" { exit 127 }
    timeout {}
    eof { exit 128 }
  }
}
proc submit {value} { send -- "$value\r" }
proc done {} {
  drain 1
  submit "/quit"
  expect {
    timeout { puts "quit timed out"; exit 126 }
    eof {}
  }
  exit [lindex [wait] 3]
}
`;
const done = '\ndone\n';
const regular = ['--tui-mode', 'regular'];
const clean = [...regular, '--no-approve', '--no-session'];
const ready = 'THEME_FIXTURE_READY';
const displayUser = 'fixture-user';
const hostSuffix = '@' + hostname().split('.')[0] + ':';
const promptPrefix = displayUser + hostSuffix;
// Tests that inspect a contiguous SGR span need room for release staging paths.
// The dedicated narrow PTY probe below still verifies the full wrapped prompt.
const columnsForPrompt = (path: string, minimum = 110) => Math.max(minimum, promptPrefix.length + path.length + 16);
const goldMark = '███████████';
const nativeMark = /▀▀█ +v|█▄▀ █▀█/;
const settingsPath = (f: Awaited<ReturnType<typeof fixture>>) => join(f.agentDir, 'settings.json');
async function profile(t: TestContext, settings: Record<string, unknown> = {}, model?: Record<string, unknown>) {
  return fixture(t, { model, settings: { lastChangelogVersion: '1.10.0', quietStartup: false, ...settings } });
}
async function probe(f: Awaited<ReturnType<typeof fixture>>, args: string[], script: string, env: NodeJS.ProcessEnv = {}, { cwd = f.cwd, columns = 110 } = {}) {
  const child = spawn('expect', ['-f', '-', '--', f.executable, ...f.args, ...f.modelArgs, ...args], {
    cwd, env: { ...f.env, USER: displayUser, FORCE_COLOR: '1', COLORTERM: 'truecolor', ...env },
    stdio: ['pipe', 'pipe', 'pipe'], timeout: 30_000, killSignal: 'SIGKILL',
  });
  let raw = '';
  for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', chunk => { raw += chunk; });
  child.stdin.end(setup.replace('columns 110', 'columns ' + columns) + script + done);
  const [code, signal] = await once(child, 'close');
  assert.equal(signal, null, raw);
  assert.equal(code, 0, plain(raw).replaceAll('\r', '\n').slice(-6500));
  return raw;
}
const inspect = String.raw`
export default pi => {
  const show = (ctx, prefix) => ctx.ui.notify('ACTIVE_' + prefix + '_' + ctx.ui.theme.name, 'info');
  pi.on('session_start', (event, ctx) => show(ctx, event.reason));
  pi.registerCommand('theme-probe', { handler: (_, ctx) => show(ctx, 'inspection') });
  pi.registerCommand('theme-probe-switch', { handler: (name, ctx) => {
    const result = ctx.ui.setTheme(name);
    if (!result.success) throw new Error(result.error);
    show(ctx, 'switch');
  } });
};
`;
async function inspection(f: Awaited<ReturnType<typeof fixture>>) {
  const file = join(f.root, 'theme-probe.mjs');
  await writeFile(file, inspect);
  return ['-e', file];
}
const tap = (word: string) => 'see "' + word + '"\n';
const withPrompt = (line = 'Check theme.') => ['--', line];
const answer = (word = ready) => text(word);
const delayed = (word: string) => async () => { await new Promise(resolve => setTimeout(resolve, 750)); return text(word); };

// Track SGR foreground and weight to distinguish actual emphasis from a color elsewhere on the row.
function stylesAt(raw: string, token: string) {
  const marks: { fg: string; bg: string; bold: boolean }[] = [];
  for (const line of raw.split(/[\r\n]/)) {
    let fg = '', bg = '', bold = false;
    for (const match of line.matchAll(/\x1b\[([\d;]*)m|[^\x1b]+/g)) {
      if (match[1] === undefined) {
        if (match[0].includes(token)) marks.push({ fg, bg, bold });
        continue;
      }
      const values = match[1].split(';').map(Number);
      while (values.length) {
        const v = values.shift();
        if (v === 0 || v === 39) fg = '';
        if (v === 0 || v === 49) bg = '';
        if (v === 0 || v === 22) bold = false;
        if (v === 1) bold = true;
        if (v === 38 || v === 48 || v === 58) {
          const kind = values.shift();
          const color = [kind, ...values.splice(0, kind === 2 ? 3 : 1)].join(';');
          if (v === 38) fg = color;
          if (v === 48) bg = color;
        } else if (v !== undefined && ((v >= 30 && v <= 37) || (v >= 90 && v <= 97))) fg = String(v);
      }
    }
  }
  return marks;
}
function style(raw: string, token: string, fg: string, bold?: boolean) {
  assert.ok(stylesAt(raw, token).some(s => s.fg === fg && (bold === undefined || s.bold === bold)),
    token + ' expected ' + fg + ' bold=' + bold + '; saw ' + JSON.stringify(stylesAt(raw, token)));
}

test('PH-31 follows terminal appearance with the unsaved default across rebind', pty, async t => {
  for (const initial of ['dark', 'light']) {
    const opposite = initial === 'dark' ? 'light' : 'dark';
    const f = await profile(t);
    const before = await readFile(settingsPath(f));
    const ext = await inspection(f);
    const raw = await probe(f, [...regular, '--no-approve', '--session-dir', f.sessionDir, '--session', f.session, ...ext],
      tap('ACTIVE_startup_pilcrow-' + initial) + String.raw`
send -- "\033\[?997;` + (opposite === 'dark' ? '1' : '2') + String.raw`n"
drain 1
submit "/theme-probe"
` + tap('ACTIVE_inspection_pilcrow-' + opposite) + 'submit "/reload"\n' + tap('Reloaded keybindings') +
      'submit "/theme-probe"\n' + tap('ACTIVE_inspection_pilcrow-' + opposite) +
      'submit "/new"\n' + tap('New session started') + 'submit "/theme-probe"\n' + tap('ACTIVE_inspection_pilcrow-' + opposite),
      { COLORFGBG: initial === 'dark' ? '15;0' : '0;15' });
    style(raw, '────', '2;189;131;64');
    style(raw, '────', '2;135;83;29');
    assert.deepEqual(await readFile(settingsPath(f)), before);
    assert.equal(f.requests.length, 0);
  }
});

test('PH-31 draws a warm editor border and gold Markdown emphasis only in Pilcrow themes', pty, async t => {
  for (const [theme, off, strong, next] of [
    ['pilcrow-dark', '2;189;131;64', '2;251;200;100', '2;196;139;69'],
    ['pilcrow-light', '2;135;83;29', '2;138;82;0', '2;132;80;26'],
    ['dark', '', '', ''],
  ] as const) {
    const f = await profile(t, { theme, defaultThinkingLevel: 'off' }, { reasoning: true });
    const ext = await inspection(f);
    f.script(answer('BODY_PROBE **STRONG_PROBE** ' + ready));
    const path = ['--session-dir', f.sessionDir, '--session', f.session];
    const raw = await probe(f, [...regular, '--no-approve', ...path, ...ext],
      tap('ACTIVE_startup_' + theme) + 'submit "EDITOR_INPUT_PROBE"\n' + tap(ready) + 'drain 1\nsend -- "\\033\\[Z"\ndrain 1\n');
    style(raw, 'BODY_PROBE', '', false);
    style(raw, 'STRONG_PROBE', strong, true);
    if (off) {
      style(raw, '────', off);
      style(raw, '────', next);
    }
    const user = f.requests[0]?.messages.find(m => m.role === 'user');
    const content = typeof user?.content === 'string' ? user.content : user?.content?.map(part => part.text).join('');
    assert.equal(content, 'EDITOR_INPUT_PROBE');
    const restored = await probe(f, [...regular, '--no-approve', ...path, ...ext], tap(ready));
    style(restored, 'STRONG_PROBE', strong, true);
  }
  const f = await profile(t, { theme: 'pilcrow-light', terminal: { trueColor: false } });
  f.script(answer('BODY_PROBE **STRONG_PROBE** ' + ready));
  const raw = await probe(f, [...clean, ...withPrompt()], tap(ready));
  style(raw, 'STRONG_PROBE', '5;94', true);
  assert.ok(stylesAt(raw, '────').some(s => s.fg.startsWith('5;')));
});

test('PH-31 switches the startup mark and working row with the active Pilcrow theme', pty, async t => {
  const f = await profile(t);
  const ext = await inspection(f);
  f.script(delayed('GOLD_TURN'), delayed('NATIVE_TURN'), delayed('GOLD_AGAIN'));
  const raw = await probe(f, [...clean, ...ext, ...withPrompt('First')], tap('GOLD_TURN') + String.raw`
puts "CUT_NATIVE"
submit "/theme-probe-switch dark"
see "ACTIVE_switch_dark"
submit "Second"
see "NATIVE_TURN"
puts "CUT_GOLD"
submit "/theme-probe-switch pilcrow-dark"
see "ACTIVE_switch_pilcrow-dark"
submit "Third"
see "GOLD_AGAIN"
`, { PILCROW_DIAGNOSTICS: '1' });
  const [initial, native, returned] = raw.split(/CUT_NATIVE|CUT_GOLD/);
  assert.ok(plain(initial).includes(goldMark), 'bundled mark at startup');
  assert.match(initial, /▪.*Working/);
  assert.doesNotMatch(plain(native), /███████████|▪/);
  assert.match(plain(native), nativeMark);
  assert.match(plain(native), /Working/);
  assert.ok(plain(returned).includes(goldMark), 'bundled mark after returning');
  assert.match(returned, /▪.*Working/);
  assert.deepEqual(events(raw, 'startup.brand').filter(e => e.signal === 'span').map(e => e.branch), ['sweep']);

  const live = await profile(t);
  live.script(async () => { await new Promise(resolve => setTimeout(resolve, 2200)); return text('LIVE_TURN_DONE'); });
  const midTurn = await probe(live, [...clean, ...withPrompt()], String.raw`
see "Working"
send -- "\033\[?997;2n"
see "LIVE_TURN_DONE"
`, { COLORFGBG: '15;0' });
  const frames = midTurn.split(/[\r\n]+/).filter(line => plain(line).includes('▪▪▪▪▪ Working'));
  style(frames.join('\n'), '▪', '2;189;131;64');
  style(frames.join('\n'), '▪', '2;135;83;29');
});

test('PH-31 switches model Bash accents without changing results', pty, async t => {
  const f = await profile(t);
  const ext = await inspection(f);
  for (const phase of ['gold', 'native']) f.script(
    toolCall(phase + 'b', 'bash', { command: "printf 'BASH_%s\\n' EARLY 2 3 4 5 6 LATE" }),
    answer('TURN_' + phase));
  const raw = await probe(f, [...clean, '--tools', 'bash', ...ext, ...withPrompt('First')], String.raw`
see "TURN_gold"
send -- "\017"
see "BASH_EARLY"
puts "CUT_SWITCH"
submit "/theme-probe-switch dark"
see "ACTIVE_switch_dark"
drain 1
puts "CUT_NATIVE"
submit "Next"
see "TURN_native"
`, {}, { columns: columnsForPrompt(f.cwd) });
  const [gold, , native] = raw.split(/CUT_SWITCH|CUT_NATIVE/).map(plain);
  assert.ok(gold.includes(promptPrefix + f.cwd + '$'), gold.slice(-1700));
  assert.doesNotMatch(gold, /(?:^|[\r\n])\s*bash · succeeded/);
  assert.match(native, /Took [\d.]+m?s/);
  assert.ok(!native.includes(promptPrefix));
  assert.doesNotMatch(gold + native, /▏ (?:read|Read)/);
  for (const output of [gold, native]) {
    assert.match(output, /BASH_LATE/);
  }
  const results = f.requests.at(-1)?.messages.filter(m => m.role === 'tool');
  for (const key of ['b']) {
    const result = (phase: string) => results?.find(m => m.tool_call_id === phase + key)?.content;
    assert.ok(result('gold'));
    assert.deepEqual(result('gold'), result('native'));
  }
});

async function projectTheme(f: Awaited<ReturnType<typeof fixture>>, name: string) {
  const dir = join(f.cwd, '.pi');
  await mkdir(dir);
  await writeFile(join(dir, 'settings.json'), JSON.stringify({ theme: name }));
}

test('PH-02 colors the project trust prompt before chat', pty, async t => {
  const dark = ['2;230;162;60', '2;189;131;64'] as const;
  const light = ['2;138;82;0', '2;135;83;29'] as const;
  for (const [settings, args, background, palette, chat] of [
    [{}, [], '', dark, 'dark'],
    [{}, [], '0;15', light, 'pilcrow-light'],
    [{ theme: 'pilcrow-light' }, [], '15;0', light, 'pilcrow-light'],
    [{ theme: 'system' }, ['--use-theme', 'pilcrow-dark'], '0;15', dark, 'pilcrow-dark'],
    [{}, ['--no-themes'], '15;0', undefined, 'system'],
    [{}, ['--use-theme', 'system'], '15;0', undefined, 'system'],
    [{ theme: 'pilcrow-light/pilcrow-dark' }, [], '0;15', light, 'pilcrow-light'],
    [{}, [], '15;0', undefined, 'system'],
  ] as const) {
    const f = await profile(t, { defaultProjectTrust: 'ask', ...settings });
    if (!palette && !args.length) await collision(f);
    await projectTheme(f, 'dark');
    const title = 'Trust project folder?';
    const navigate = chat === 'dark'
      ? 'send -- "j"\nsend -- "j"\n' + tap('Trust (this session only)') + 'send -- "\\r"\n'
      : 'send -- "\\033"\n';
    const raw = await probe(f, [...regular, '--no-session', ...await inspection(f), ...args],
      tap(title) + tap('cancel') + navigate + tap('ACTIVE_startup_' + chat), { COLORFGBG: background });
    const prompt = raw.split('ACTIVE_startup_')[0]!;
    if (palette) {
      style(prompt, title, palette[0], true);
      style(prompt, '→ ', palette[0]);
      style(prompt, 'Trust', palette[0], false);
      style(prompt, '────', palette[1]);
    } else {
      assert.ok(stylesAt(prompt, title).length > 0);
      assert.ok(stylesAt(prompt, title).every(s => s.fg !== dark[0] && s.fg !== light[0]));
    }
  }
});

test('PH-31 preserves CLI and trusted profile theme precedence', pty, async t => {
  const f = await profile(t, { theme: 'system' });
  await projectTheme(f, 'pilcrow-dark');
  const ext = await inspection(f);
  const before = await readFile(settingsPath(f));
  for (const [expected, args, vars] of [
    ['system', ['--no-approve'], {}],
    ['pilcrow-dark', ['--approve'], {}],
    ['light', ['--approve', '--use-theme', 'light'], {}],
    ['pilcrow-light', ['--approve', '--use-theme', 'pilcrow-light/pilcrow-dark'], { COLORFGBG: '0;15' }],
  ] as const) {
    const raw = await probe(f, [...regular, '--no-session', ...ext, ...args], tap('ACTIVE_startup_' + expected), vars);
    if (expected.startsWith('pilcrow-')) assert.ok(plain(raw).includes(goldMark), 'bundled mark for ' + expected);
    else assert.match(plain(raw), nativeMark);
  }
  assert.deepEqual(await readFile(settingsPath(f)), before);
});

test('PH-31 offers both variants through the native theme selector', pty, async t => {
  const f = await profile(t, { theme: 'dark' });
  const ext = await inspection(f);
  f.script(answer('BODY_PROBE **STRONG_PROBE** ' + ready));
  const raw = await probe(f, [...clean, ...ext, ...withPrompt()], tap(ready) + String.raw`
submit "/settings"
see "Type to search"
send -- "theme"
see "Theme"
send -- "\r"
see "pilcrow-dark"
see "pilcrow-light"
puts "CUT_SELECTION"
send -- "\033\[B\033\[B\033\[B"
drain 1
send -- "\r"
drain 1
send -- "\033"
drain 1
submit "/theme-probe"
see "ACTIVE_inspection_pilcrow-light"
`);
  const [before, after] = raw.split('CUT_SELECTION');
  style(before, 'STRONG_PROBE', '', true);
  style(after, 'STRONG_PROBE', '2;138;82;0', true);
  assert.equal(JSON.parse(await readFile(settingsPath(f), 'utf8')).theme, 'pilcrow-light');
});

async function collision(f: Awaited<ReturnType<typeof fixture>>) {
  const dir = join(f.agentDir, 'themes');
  await mkdir(dir);
  // Use the owning Pi dark theme schema and its independent native token values.
  const agent = import.meta.resolve('@earendil-works/pi-coding-agent');
  const doc = JSON.parse(await readFile(new URL('./modes/interactive/theme/dark.json', agent), 'utf8'));
  const file = join(dir, 'private-theme.json');
  await writeFile(file, JSON.stringify({ ...doc, name: 'pilcrow-dark' }));
  return file;
}

test('PH-31 preserves user theme collisions and native no-themes behavior', pty, async t => {
  const f = await profile(t);
  const ext = await inspection(f);
  const file = await collision(f);
  for (const [expected, args] of [
    ['system', []], ['system', ['--no-themes']], ['dark', ['--no-themes', '--use-theme', 'dark']],
    ['pilcrow-dark', ['--no-themes', '--theme', file, '--use-theme', 'pilcrow-dark']],
  ] as const) {
    const raw = await probe(f, [...clean, ...ext, ...args], tap('ACTIVE_startup_' + expected));
    assert.doesNotMatch(plain(raw), /███████████|▪/);
    assert.match(plain(raw), nativeMark);
  }
  const unconfigured = await profile(t);
  const native = await probe(unconfigured, [...clean, '--no-themes', ...await inspection(unconfigured)], tap('ACTIVE_startup_system'));
  assert.doesNotMatch(plain(native), /███████████/);
});

type Event = { tool?: string; signal: string; branch: string; outcome: string; operation: string; run_id: string; operation_id: string; name?: string; value?: number; duration_ms?: number; event?: string };
function events(raw: string, operation: string): Event[] {
  return [...raw.matchAll(/\{"signal":"(?:span|metric|log)"[^\r\n]*?\}(?=\r?\n)/g)]
    .map(([record]) => JSON.parse(record)).filter(record => record.operation === operation);
}
test('PH-31 observes theme resolution without leaking user content or emitting headless events', pty, async t => {
  for (const [branch, outcome] of [['default', 'success'], ['explicit', 'success'], ['disabled', 'denied'], ['unavailable', 'error']]) {
    const f = await profile(t);
    if (branch === 'unavailable') await collision(f);
    f.script(answer());
    const flags = branch === 'explicit' ? ['--use-theme', 'dark'] : branch === 'disabled' ? ['--no-themes'] : [];
    const raw = await probe(f, [...clean, ...flags, ...withPrompt('PRIVATE_THEME_CANARY')], tap(ready), { PILCROW_DIAGNOSTICS: '1' });
    const records = events(raw, 'startup.theme');
    assert.deepEqual(records.map(e => [e.signal, e.branch, e.outcome]), ['span', 'metric', 'metric', 'log'].map(signal => [signal, branch, outcome]));
    assert.equal(new Set(records.map(e => e.operation_id)).size, 1);
    assert.equal(new Set(records.map(e => e.run_id)).size, 1);
    assert.equal(records[0].run_id, events(raw, 'provider.turn')[0]?.run_id);
    assert.equal(records[1].name, 'pilcrow_operations_total');
    assert.equal(records[1].value, 1);
    assert.equal(records[2].name, 'pilcrow_operation_duration_ms');
    assert.equal(records[2].value, records[0].duration_ms);
    assert.equal(records[3].event, 'operation_finished');
    assert.doesNotMatch(JSON.stringify(records), /PRIVATE_THEME_CANARY|pilcrow-dark|settings\.json|private-theme\.json/);
  }
  const f = await profile(t);
  f.script(answer(), answer(), answer());
  const raw = await probe(f, [...clean, ...withPrompt()], tap(ready));
  assert.deepEqual(events(raw, 'startup.theme'), []);
  for (const mode of ['text', 'json']) {
    const run = await f.command([...f.modelArgs, '--no-session', '--mode', mode, ...withPrompt()], { env: { PILCROW_DIAGNOSTICS: '1' } });
    assert.equal(run.code, 0, run.stderr);
    assert.match(run.stdout, /THEME_FIXTURE_READY/);
    assert.deepEqual(events(run.stderr, 'startup.theme'), []);
  }
  const rpc = spawn(f.executable, [...f.args, ...f.modelArgs, '--no-session', '--mode', 'rpc'], {
    cwd: f.cwd, env: { ...f.env, PILCROW_DIAGNOSTICS: '1' }, stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 15_000, killSignal: 'SIGKILL',
  });
  let out = '', err = '';
  rpc.stdout.setEncoding('utf8').on('data', chunk => { out += chunk; });
  rpc.stderr.setEncoding('utf8').on('data', chunk => { err += chunk; });
  rpc.stdin.end(JSON.stringify({ type: 'get_state', id: 'theme-rpc' }) + '\n');
  assert.deepEqual(await once(rpc, 'close'), [0, null], err);
  const responses = out.trim().split('\n').map(line => JSON.parse(line));
  assert.ok(responses.some(reply => reply.type === 'response' && reply.id === 'theme-rpc' && reply.success));
  assert.deepEqual(events(err, 'startup.theme'), []);
});


const sessionFlags = (f: Awaited<ReturnType<typeof fixture>>) => [...regular, '--no-approve', '--session-dir', f.sessionDir, '--session', f.session];
const themeFlags = (name: string) => ['--use-theme', name, '--tools', 'bash'];
function wire(f: Awaited<ReturnType<typeof fixture>>, id: string) {
  const result = f.requests.flatMap(r => r.messages).find(m => m.role === 'tool' && m.tool_call_id === id);
  return result?.role === 'tool' ? result.content : undefined;
}
const savedResults = async (f: Awaited<ReturnType<typeof fixture>>) => (await f.entries()).flatMap(e =>
  e.type === 'message' && e.message.role === 'toolResult' ? [e.message] : []);
function fgBg(raw: string, token: string, fg: string, bg: string, bold?: boolean) {
  const styles = stylesAt(raw, token);
  assert.ok(styles.some(s => s.fg === fg && s.bg === bg && (bold === undefined || s.bold === bold)),
    token + ' expected ' + fg + '/' + bg + '; saw ' + JSON.stringify(styles));
}
const painted = (raw: string) => plain(raw).replace(/\r+\n/g, '\n').split(/[\r\n]/).map(s => s.trim());
const timePattern = /Took \d+(?:\.\d+)?m?s/;
const noCaret = (raw: string) => assert.doesNotMatch(plain(raw), /(?<!█)█(?!█)/);
function footerAfter(raw: string, before: RegExp, status: string, limit?: number, background?: string) {
  const rows = raw.split(/\r+\n|[\r\n]/);
  const all = rows.map(row => plain(row).trim());
  const footer = new RegExp('^' + (limit === undefined ? '' : 'Timeout ' + String(limit).replace('.', '\\.') + 's · ') + timePattern.source + ' · ' + status + '$');
  assert.ok(all.some((line, i) => footer.test(line) && all[i - 1] === '' && before.test(all[i - 2] ?? '') &&
    (!background || stylesAt(rows[i - 1], '   ').some(s => s.bg === background))),
    JSON.stringify(all.filter(line => before.test(line) || line.includes(status)).slice(-20)));
}
const colors = {
  'pilcrow-dark': { gold: '2;230;162;60', prompt: '2;255;255;255', terminal: '2;0;0;0', cmd: '2;217;217;217', success: '2;154;196;169', error: '2;240;166;158', muted: '2;184;172;160', editor: '2;37;35;31', status: '2;60;52;42', neutral: '2;224;217;209', blue: '2;157;189;228', ochre: '2;227;187;133' },
  'pilcrow-light': { gold: '2;138;82;0', prompt: '2;0;0;0', terminal: '2;255;255;255', cmd: '2;51;51;51', success: '2;36;94;67', error: '2;151;43;41', muted: '2;98;89;82', editor: '2;243;235;223', status: '2;230;217;200', neutral: '2;48;43;38', blue: '2;51;95;150', ochre: '2;128;83;20' },
} as const;
const bundled = Object.keys(colors) as (keyof typeof colors)[];
const fixtureCommand = (id: string, command: string, timeout?: number) => toolCall(id, 'bash', { command, timeout });

test('PH-32 renders model Bash on a theme-matched terminal surface', pty, async t => {
  for (const [name, indexed] of [...bundled.map(n => [n, false] as const), ['dark', false] as const, ...bundled.map(n => [n, true] as const)]) {
    const f = await profile(t, { quietStartup: true });
    const inHome = name === 'pilcrow-dark' && !indexed;
    const belowHome = name === 'pilcrow-light' && !indexed;
    const cwd = inHome ? f.home : belowHome ? join(f.home, 'project', 'work') : f.home + '-neighbor';
    await mkdir(cwd, { recursive: true });
    f.script(fixtureCommand('ok', "printf 'B_SURF_%s\n' ONE TWO THREE FOUR FIVE SIX SEVEN"),
      fixtureCommand('bad', 'printf "B_SURF_ERR1\n";\nprintf "B_SURF_ERR2\n"; exit 9'), answer());
    const raw = await probe(f, [...clean, ...themeFlags(name), ...withPrompt('CHAT_SURFACE_CONTROL')], tap(ready)
      + 'puts "EXPAND"\nsend -- "\\017"\nsee "B_SURF_ONE"\n', indexed ? { COLORTERM: '' } : {}, { cwd, columns: columnsForPrompt(cwd, 140) });
    const [compact, expanded] = raw.split('EXPAND');
    assert.match(plain(compact), /earlier lines, ctrl\+o to expand/);
    assert.match(plain(compact), /Command exited with code 9/);
    assert.match(plain(compact), /B_SURF_ERR2/);
    assert.match(plain(expanded), /B_SURF_ONE/);
    assert.doesNotMatch(plain(raw), /▏ Bash/);
    assert.match(plain(raw), timePattern);
    assert.equal(wire(f, 'ok'), 'B_SURF_ONE\nB_SURF_TWO\nB_SURF_THREE\nB_SURF_FOUR\nB_SURF_FIVE\nB_SURF_SIX\nB_SURF_SEVEN\n');
    assert.match(wire(f, 'bad') ?? '', /^B_SURF_ERR1\nB_SURF_ERR2\s+Command exited with code 9$/);
    if (name === 'dark') { assert.ok(!plain(raw).includes(promptPrefix)); continue; }
    const c = colors[name];
    const dark = name === 'pilcrow-dark';
    const bg = indexed ? dark ? '5;16' : '5;231' : c.terminal;
    const fg = indexed ? dark ? '5;231' : '5;16' : c.prompt;
    const prompt = promptPrefix + (inHome ? '~' : belowHome ? '~/project/work' : cwd) + '$';
    fgBg(compact, prompt, fg, bg, true);
    assert.ok(stylesAt(compact, prompt).every(s => s.fg === fg && s.bg === bg));
    if (!indexed) fgBg(compact, 'printf', c.cmd, bg, false);
    for (const token of ['B_SURF_SEVEN', 'Command exited with code 9']) assert.ok(stylesAt(compact, token).some(s => s.bg === bg));
    assert.ok(stylesAt(raw, 'CHAT_SURFACE_CONTROL').every(s => s.bg !== bg));
  }
  const narrow = await profile(t, { quietStartup: true });
  const cwd = join(narrow.home, 'source', 'long-' + 'w'.repeat(65), 'leaf');
  await mkdir(cwd, { recursive: true });
  narrow.script(fixtureCommand('wrap', 'printf WRAP_BASH_OUTPUT'), answer());
  const raw = await probe(narrow, [...clean, ...themeFlags('pilcrow-dark'), ...withPrompt()], tap(ready), { USER: undefined, USERNAME: 'fixture-alt' }, { cwd, columns: 48 });
  const rows = painted(raw);
  const prefix = 'fixture-alt' + hostSuffix;
  const prompt = prefix + '~/source/long-' + 'w'.repeat(65) + '/leaf$';
  assert.ok(rows.some((line, i) => line.startsWith(prefix) && rows.slice(i, i + 4).join('').startsWith(prompt)), plain(raw));
  assert.equal(wire(narrow, 'wrap'), 'WRAP_BASH_OUTPUT');
});

test('PH-32 places one Bash completion footer after the native output', pty, async t => {
  const f = await profile(t, { quietStartup: true });
  const c = colors['pilcrow-dark'];
  f.script(fixtureCommand('success', 'printf "Succeeded\nB_DONE_OK\n"; sleep 1.4', 6),
    fixtureCommand('failure', 'printf "B_DONE_FAIL\n"; exit 7'),
    fixtureCommand('timeout', 'printf "%s\n" B_DONE_TIME; sleep 8', 0.3),
    fixtureCommand('cancel', 'printf "%s%s\n" B_DONE_ CANCEL; sleep 20'));
  const raw = await probe(f, [...sessionFlags(f), ...themeFlags('pilcrow-dark'), ...withPrompt()],
    tap('Elapsed 1.') + 'puts "LIVE_END"\n' + tap('B_DONE_CANCEL') + 'send -- "\\033"\n' + tap('Cancelled'), {},
    { columns: columnsForPrompt(f.cwd) });
  assert.doesNotMatch(plain(raw.split('LIVE_END')[0]), /Took| · Succeeded/);
  const finalFrame = await probe(f, [...sessionFlags(f), ...themeFlags('pilcrow-dark')], tap('Command aborted'));
  for (const [before, outcome, limit] of [[/B_DONE_OK$/, 'Succeeded', 6], [/Command exited with code 7$/, 'Failed'],
    [/Command timed out after 0\.3 seconds$/, 'Timed out', 0.3], [/Command aborted$/, 'Cancelled']] as const) {
    footerAfter(finalFrame, before, outcome, limit);
    style(raw, outcome, outcome === 'Succeeded' ? c.success : c.error);
  }
  const completed = painted(finalFrame);
  assert.equal(completed.filter(line => timePattern.test(line)).length, 4);
  assert.equal(completed.filter(line => / · (?:Succeeded|Failed|Timed out|Cancelled)$/.test(line)).length, 4);
  fgBg(raw, 'Timeout 0.3s', c.muted, c.terminal);
  fgBg(raw, 'Took ', c.muted, c.terminal);
  fgBg(raw, promptPrefix + f.cwd + '$', c.prompt, c.terminal, true);
  assert.doesNotMatch(plain(raw), /\(timeout [\d.]+s\)|Took [\d.]+m?s\s+Took/);
  assert.match(wire(f, 'success') ?? '', /^Succeeded\nB_DONE_OK\n$/);
  assert.match(wire(f, 'timeout') ?? '', /B_DONE_TIME\s+Command timed out after 0\.3 seconds$/);
  const stored = await savedResults(f);
  assert.equal(stored.length, 4);
  assert.match(JSON.stringify(stored.at(-1)?.content), /B_DONE_CANCEL.*Command aborted/);
  const history = (await readFile(f.session, 'utf8')).split('\n').map(line => {
    if (!line) return line;
    const value = JSON.parse(line);
    if (value.message?.toolCallId === 'failure') delete value.message.durationMs;
    return JSON.stringify(value);
  }).join('\n');
  await writeFile(f.session, history);
  for (const name of ['pilcrow-dark', 'dark']) {
    const reopened = await probe(f, [...sessionFlags(f), ...themeFlags(name)], tap('Command aborted'));
    assert.match(plain(reopened), /Command timed out after 0\.3 seconds/);
    if (name === 'dark') assert.doesNotMatch(plain(reopened), / · (?:Failed|Cancelled)|Timeout 0\.3s/);
    else assert.match(plain(reopened), /Command exited with code 7[^\n]*\n[^\n]*\n[^\n]*\bFailed\b/);
  }
  assert.equal(f.requests.length, 4);
});


// Forward everything through the fixture, but split the first real SSE tool-call
// arguments across events. Delays belong solely to the provider, not the UI.
async function stagger(t: TestContext, f: Awaited<ReturnType<typeof fixture>>, segments: string[]) {
  const file = join(f.agentDir, 'models.json');
  const config = JSON.parse(await readFile(file, 'utf8'));
  const entry = config.providers.fixture;
  const upstream = entry.baseUrl;
  let first = true;
  const server = createServer(async (req, res) => {
    try {
      let body = '';
      for await (const chunk of req) body += chunk;
      const response = await fetch(upstream + '/chat/completions', { method: 'POST', body });
      const payload = await response.text();
      res.writeHead(response.status, { 'content-type': response.headers.get('content-type') ?? 'text/event-stream' });
      if (!first) { res.end(payload); return; }
      first = false;
      const [initial, ...rest] = payload.split('\n\n');
      const event = JSON.parse(initial.slice(6));
      const delta = event.choices[0].delta;
      assert.equal(segments.join(''), delta.tool_calls[0].function.arguments);
      res.flushHeaders();
      for (let i = 0; i < segments.length && !res.destroyed; i++) {
        const call = delta.tool_calls[0];
        event.choices[0].delta = i === 0 ? delta : { tool_calls: [{ index: 0, function: { arguments: segments[i] } }] };
        call.function.arguments = segments[i];
        res.write('data: ' + JSON.stringify(event) + '\n\n');
        if (i < segments.length - 1) await new Promise(resolve => setTimeout(resolve, 750));
      }
      if (!res.destroyed) res.end(rest.join('\n\n'));
    } catch (error) {
      if (!res.headersSent) res.writeHead(500);
      res.end(String(error));
    }
  });
  server.listen(0, '127.0.0.1');
  t.after(() => { server.closeAllConnections(); return new Promise<void>(resolve => server.close(() => resolve())); });
  await once(server, 'listening');
  entry.baseUrl = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/v1';
  await writeFile(file, JSON.stringify(config));
}
function streamParts(input: unknown, ...ends: string[]) {
  let json = JSON.stringify(input);
  return [...ends.map(end => {
    const index = json.indexOf(end);
    assert.notEqual(index, -1);
    const part = json.slice(0, index + end.length);
    json = json.slice(part.length);
    return part;
  }), json];
}

test('PH-32 shows a block caret only while Bash arguments stream', pty, async t => {
  for (const [name, abort] of [['pilcrow-dark', false], ['pilcrow-light', true], ['dark', false]] as const) {
    const f = await profile(t, { quietStartup: true });
    const args = { command: 'printf "%s%s\n" FIRST_BASH_SECOND_BASH _FINAL_BASH; sleep 1.4' };
    await stagger(t, f, streamParts(args, 'FIRST_BASH', 'SECOND_BASH'));
    f.script(toolCall('live', 'bash', args), answer());
    const bundledTheme = name !== 'dark';
    const phase = bundledTheme ? tap('FIRST_BASH') + tap('█') + 'puts "FIRST_FRAME"\n' : tap('FIRST_BASH') + 'puts "FIRST_FRAME"\n';
    const run = abort ? 'send -- "\\033"\n' + tap('Operation aborted')
      : tap('SECOND_BASH') + (bundledTheme ? tap('█') : '') + 'puts "SECOND_FRAME"\n' + tap(ready);
    const raw = await probe(f, [...sessionFlags(f), ...themeFlags(name), ...withPrompt()], phase + run);
    const [first, second, complete] = raw.split(/FIRST_FRAME|SECOND_FRAME/);
    assert.doesNotMatch(plain(first), /SECOND_BASH|FINAL_BASH/);
    if (bundledTheme) {
      assert.match(plain(first), /FIRST_BASH█/);
      const c = colors[name];
      fgBg(first, '█', c.prompt, c.terminal);
      if (!abort) {
        assert.match(plain(second), /FIRST_BASH_SECOND_BASH█/);
        assert.doesNotMatch(plain(second), /FINAL_BASH/);
      }
    } else noCaret(raw);
    noCaret(complete ?? second);
    if (!abort) {
      assert.match(plain(complete), /FIRST_BASH_SECOND_BASH_FINAL_BASH/);
      assert.equal(wire(f, 'live'), 'FIRST_BASH_SECOND_BASH_FINAL_BASH\n');
      const reopened = await probe(f, [...sessionFlags(f), ...themeFlags(name)], tap(ready));
      noCaret(reopened);
      assert.equal(f.requests.length, 2);
    } else {
      assert.equal(f.requests.length, 1);
      assert.equal((await savedResults(f)).length, 0);
    }
  }
});

test('PH-32 observes owned tool presentation without user content', pty, async t => {
  const calls = (): ReturnType<typeof toolCall | typeof answer>[] => [fixtureCommand('b', 'printf PH32_PRIVATE_OUTPUT'), answer()];
  for (const [name, branch, enabled] of [['pilcrow-dark', 'bundled', true], ['dark', 'native', true], ['pilcrow-light', 'bundled', false]] as const) {
    const f = await profile(t, { quietStartup: true });
    f.script(...calls());
    const raw = await probe(f, [...clean, ...themeFlags(name), ...withPrompt('PH32_PRIVATE_PROMPT')], tap(ready)
      + 'send -- "\\017"\ndrain 1\nsend -- "\\017"\n', { PILCROW_DIAGNOSTICS: enabled ? '1' : '0' });
    const records = events(raw, 'tool.presentation');
    if (!enabled) { assert.deepEqual(records, []); continue; }
    assert.equal(records.length, 4);
    const run = events(raw, 'provider.turn')[0]?.run_id;
    assert.ok(run);
    assert.equal(new Set(records.map(e => e.operation_id)).size, 1);
    for (const tool of ['bash']) {
      const row: Event[] = records.filter((e): boolean => e.tool === tool);
      assert.deepEqual(row.map(e => [e.signal, e.outcome, e.branch, e.run_id]),
        ['span', 'metric', 'metric', 'log'].map((signal): [string, string, string, string] => [signal, 'success', branch, run]));
      assert.equal(new Set(row.map(e => e.operation_id)).size, 1);
      assert.ok(typeof row[0].duration_ms === 'number' && row[0].duration_ms >= 0);
      assert.deepEqual([row[1].name, row[1].value, row[2].name, row[2].value, row[3].event],
        ['pilcrow_operations_total', 1, 'pilcrow_operation_duration_ms', row[0].duration_ms, 'operation_finished']);
    }
    assert.doesNotMatch(JSON.stringify(records), /PH32_PRIVATE|pilcrow-dark|pilcrow-light|\.pilcrow-test/);
  }
  const f = await profile(t);
  f.script(...calls());
  const run = await f.command([...f.modelArgs, '--no-session', '--mode', 'json', ...themeFlags('pilcrow-dark'), ...withPrompt()],
    { env: { PILCROW_DIAGNOSTICS: '1' } });
  assert.equal(run.code, 0, run.stderr);
  assert.match(run.stdout, /PH32_PRIVATE_OUTPUT/);
  assert.deepEqual(events(run.stderr, 'tool.presentation'), []);
});


test('PH-45 uses the selected glyph only in the bundled working row', pty, async t => {
  for (const [preset, glyph, indexed] of [['unicode', '▪', false], ['nerd', '', false], ['ascii', '#', true]] as const) {
    const f = await profile(t);
    const ext = await inspection(f);
    f.script(delayed('PRESET_GOLD_DONE'), delayed('PRESET_NATIVE_DONE'));
    const raw = await probe(f, [...clean, ...ext, ...withPrompt('Check bundled working row')], tap('PRESET_GOLD_DONE') + '\n' + [
      'puts "CUT_PRESET_NATIVE"', 'submit "/theme-probe-switch dark"', 'see "ACTIVE_switch_dark"',
      'submit "Check native working row"', 'see "PRESET_NATIVE_DONE"',
    ].join('\n') + '\n', { PILCROW_TUI_GLYPHS: preset, ...(indexed ? { COLORTERM: '' } : {}) });
    const [bundled, native] = raw.split('CUT_PRESET_NATIVE').map(plain);
    assert.ok(bundled!.includes(glyph.repeat(5) + ' Working'), preset);
    assert.match(native!, /Working/);
    assert.ok(!native!.includes(glyph.repeat(5) + ' Working'), preset);
    assert.ok(bundled!.includes(goldMark), 'the startup wordmark is unchanged');
  }
});

test('PH-45 defaults to Unicode and does not render headlessly', pty, async t => {
  for (const preset of [undefined, '', 'not-a-preset']) {
    const f = await profile(t);
    f.script(delayed('UNICODE_DEFAULT_DONE'));
    const raw = await probe(f, [...clean, ...withPrompt('Check Unicode default')], tap('UNICODE_DEFAULT_DONE'), { PILCROW_TUI_GLYPHS: preset });
    assert.match(plain(raw), /▪▪▪▪▪ Working/);
  }
  const f = await profile(t);
  f.script(text('HEADLESS_DONE'));
  const run = await f.run('Check headless.', [], { env: { PILCROW_TUI_GLYPHS: 'nerd' } });
  assert.equal(run.code, 0, run.stderr);
  assert.match(run.stdout, /HEADLESS_DONE/);
  assert.doesNotMatch(run.stdout + run.stderr, /|▪▪▪▪▪ Working/);
});
