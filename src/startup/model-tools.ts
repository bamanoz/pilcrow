import type { AgentSession, Args } from '@earendil-works/pi-coding-agent';
import type { Diagnostics } from '../diagnostics.js';

export const bashRequiredNotice = 'Pilcrow kept Bash enabled because it is required. Other tool restrictions still apply.';

// Match Pi's literal names and * wildcards, only against the fixed name bash.
function matchesBash(pattern: string): boolean {
  const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('^' + pattern.split('*').map(literal).join('.*') + '$').test('bash');
}

export function flagsDisableBash(args: Args): boolean {
  if (args.noTools || args.excludeTools?.some(matchesBash)) return true;
  const choices = args.tools;
  if (!choices) return false;
  if (choices.some(name => name.startsWith('+') || name.startsWith('-'))) {
    return choices.filter(name => name === '+bash' || name === '-bash').at(-1) === '-bash';
  }
  return !choices.some(matchesBash);
}

// Pi 1.10's SDK accepts string-only tool selectors, with no exception for a
// single name. Keep the native predicate for every other name (including tools
// registered later). The instance-local adapter also survives Pi reloads.
interface NativeToolRegistry {
  _isAllowedTool(name: string): boolean;
  _refreshToolRegistry(): void;
}

export function keepBashOnStartup(session: AgentSession): void {
  const registry = session as unknown as NativeToolRegistry;
  const isAllowedTool = registry._isAllowedTool.bind(session);
  registry._isAllowedTool = name => name === 'bash' || isAllowedTool(name);
  if (!session.getToolDefinition('bash')) registry._refreshToolRegistry();
  const active = session.getActiveToolNames();
  if (!active.includes('bash')) session.setActiveToolsByName([...active, 'bash']);
}

// Keep Pi's live catalog intact for the Bash MCP bridge. Filter only direct
// model declarations and dispatch, including declarations from saved sessions.
export function restrictModelTools({ agent }: AgentSession, diagnostics: Diagnostics): void {
  const allowed = (name: string) => name === 'bash';
  const transform = agent.transformContext;
  agent.transformContext = async (messages, signal) => {
    const context = await transform?.(messages, signal) ?? messages;
    return context.map(message => message.role !== 'system' ? message : {
      ...message,
      toolsAdded: message.toolsAdded?.filter(tool => allowed(tool.name)),
      toolsRemoved: message.toolsRemoved?.filter(tool => allowed(tool.name)),
    });
  };
  const before = agent.beforeToolCall;
  agent.beforeToolCall = async (call, signal) => {
    if (!allowed(call.toolCall.name)) {
      diagnostics.start('tool.denial')('denied', 'direct_call');
      return { block: true, reason: 'This tool is not available to the model.' };
    }
    return before?.(call, signal);
  };
}
