import type { AgentSession } from '@earendil-works/pi-coding-agent';
import type { Diagnostics } from '../diagnostics.js';

// Keep Pi's live catalog intact for the Bash MCP bridge. Filter only direct
// model declarations and dispatch, including declarations from saved sessions.
export function restrictModelTools({ agent }: AgentSession, diagnostics: Diagnostics, disabled: boolean): void {
  const allowed = (name: string) => !disabled && name === 'bash';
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
