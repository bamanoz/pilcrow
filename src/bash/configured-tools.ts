import type { ExtensionAPI, ToolInfo } from '@earendil-works/pi-coding-agent';

export const configuredToolHelp = '  pc tool list                  List configured tools\n' +
  '  pc tool describe <name>       Show a tool input schema\n' +
  '  pc tool call <name> <json>    Call a tool with a JSON object\n' +
  'These commands require an active Pilcrow Bash tool invocation.\n';

export function configuredTools(pi: ExtensionAPI, callable: readonly string[]): ToolInfo[] {
  const names = new Set(callable);
  return pi.getAllTools().filter(tool => names.has(tool.name) && tool.name !== 'bash' && tool.name !== 'codemode' &&
    !tool.sourceInfo.path.startsWith('builtin:') && !tool.sourceInfo.path.startsWith('<') &&
    (tool.sourceInfo.scope === 'user' || tool.sourceInfo.scope === 'project') &&
    (tool.exposure === 'direct' || tool.exposure === 'codemode' || tool.exposure === 'deferred'))
    .sort((a, b) => a.name < b.name ? -1 : a.name === b.name ? 0 : 1);
}

export function describeConfiguredTool({ name, description }: ToolInfo) {
  return { name, description: description.split(/[\r\n]/, 1)[0]!.replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, 120) };
}

export function configuredToolHint(pi: ExtensionAPI, callable: readonly string[]): string | undefined {
  if (!callable.includes('bash') || !configuredTools(pi, callable).some(tool => tool.exposure !== 'deferred')) return;
  return 'Configured tools from Bash: pc tool list lists tools; pc tool describe <name> shows a schema; ' +
    "pc tool call <name> '<JSON>' invokes one.";
}
