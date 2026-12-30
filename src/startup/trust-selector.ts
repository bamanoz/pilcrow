import { DynamicBorder, keyText, type Theme } from '@earendil-works/pi-coding-agent';
import { Container, getKeybindings, Spacer, Text } from '@earendil-works/pi-tui';

// Pi's extension selector takes its colors from the global theme registry,
// which does not yet contain the bundled themes. Keep this palette local.
export function trustSelector(theme: Theme, title: string, options: string[], finish: (value?: string) => void) {
  const view = new Container();
  const list = new Container();
  const border = () => new DynamicBorder(line => theme.fg('border', line));
  const hint = (key: string, label: string) => theme.fg('dim', key) + theme.fg('muted', ` ${label}`);
  view.addChild(border());
  view.addChild(new Spacer(1));
  view.addChild(new Text(theme.fg('accent', theme.bold(title)), 1, 0));
  view.addChild(new Spacer(1));
  view.addChild(list);
  view.addChild(new Spacer(1));
  view.addChild(new Text([
    hint('↑↓', 'navigate'), hint(keyText('tui.select.confirm'), 'select'), hint(keyText('tui.select.cancel'), 'cancel'),
  ].join('  '), 1, 0));
  view.addChild(new Spacer(1));
  view.addChild(border());

  // The built-in prompt has at most five choices. Match the native selector's
  // clamped navigation: moving above Trust must never wrap to a different decision.
  let selected = 0;
  function update() {
    list.clear();
    options.forEach((label, index) => {
      const row = index === selected ? theme.fg('accent', '→ ') + theme.fg('accent', label) : '  ' + theme.fg('text', label);
      list.addChild(new Text(row, 1, 0));
    });
  }
  update();
  return Object.assign(view, {
    handleInput(data: string) {
      const kb = getKeybindings();
      if (kb.matches(data, 'app.tools.expand')) return;
      if (kb.matches(data, 'tui.select.up') || data === 'k') selected = Math.max(0, selected - 1);
      else if (kb.matches(data, 'tui.select.down') || data === 'j') selected = Math.min(options.length - 1, selected + 1);
      else if (kb.matches(data, 'tui.select.confirm') || data === '\n') return finish(options[selected]);
      else if (kb.matches(data, 'tui.select.cancel')) return finish();
      else return;
      update();
    },
  });
}
