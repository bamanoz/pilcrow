import { bashRequiredNotice, flagsDisableBash, keepBashOnStartup, restrictModelTools } from './model-tools.js';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  createAgentSessionFromServices, createAgentSessionServices, createMcpExtension, createToolSearchExtension,
  resolveCliModel, resolveModelScopeWithDiagnostics,
  type AgentSessionRuntimeDiagnostic, type Args, type CreateAgentSessionRuntimeFactory, type ExtensionCommandContext,
  type SettingsManager,
} from '@earendil-works/pi-coding-agent';
import { TranscriptSession } from '../transcript/session.js';
import { createDiagnostics, type Diagnostics } from '../diagnostics.js';
import { profileExtension } from '../profile/extension.js';
import { TranscriptCoordinator } from '../transcript/coordinator.js';
import { reapAbandonedTranscripts } from '../transcript/ownership.js';
import type { workingMode } from './mode.js';
import { configureNetwork } from './network.js';
import type { StartupProjectTrust } from './project-trust.js';
import { startupPath } from './session-selection.js';
import type { AttachedSupervisor } from './supervisor.js';
import { startupUI } from './ui.js';
import { terminalThemePolicy } from './pilcrow-theme.js';

const isRegistrySource = /^(?:npm:|git:|github:|https?:|ssh:|builtin:)/;

// Keep restart eligibility beside the session that supplies the saved path,
// rather than mixing it into construction of Pi's resource loader options.
function restartCommand(supervisor: AttachedSupervisor, parsed: Args, startupCwd: string) {
  return async (ctx: ExtensionCommandContext) => {
    const file = ctx.sessionManager.getSessionFile();
    if (!ctx.isIdle() || ctx.hasPendingMessages() || parsed.apiKey || parsed.unknownFlags.size ||
      !file || !existsSync(file) || (ctx.cwd !== startupCwd && (parsed.resumeFlags.length > 0 || !parsed.sessionDir)) ||
      !await supervisor.restart({ file, cwd: ctx.cwd }, () => ctx.shutdown())) {
      ctx.ui.notify('Cannot safely restart this session. Use the exit resume command instead.', 'warning');
    }
  };
}

// Pi calls this for initial startup and subsequent session replacements.
// A fresh transcript coordinator and trust decision belong to each target.
export function sessionRuntimeFactory({ cwd, agentDir, parsed, mode, global, ui, trust, supervisor, cleanupDiagnostics, interactiveDiagnostics }: {
  cwd: string;
  agentDir: string;
  parsed: Args;
  mode: ReturnType<typeof workingMode>;
  global: SettingsManager;
  ui: ReturnType<typeof startupUI>;
  trust: StartupProjectTrust;
  supervisor?: AttachedSupervisor;
  cleanupDiagnostics: Diagnostics;
  interactiveDiagnostics?: Diagnostics;
}): CreateAgentSessionRuntimeFactory {
  let reportedBashOverride = false;
  const restart = supervisor && restartCommand(supervisor, parsed, cwd);
  const paths = (list: string[] | undefined) => list?.map(value => isRegistrySource.test(value.trim()) ? value : startupPath(cwd, value));
  return async target => {
    const context = target.projectTrustContext ?? (target.sessionStartEvent && mode === 'tui'
      ? startupUI(global, 'print', agentDir).trustContext(target.cwd) : ui.trustContext(target.cwd));
    const secured = trust.forDirectory(context);
    const policy = mode === 'tui' ? terminalThemePolicy(secured.settingsManager, parsed.noThemes) : undefined;
    const themeResolution = policy && !target.sessionStartEvent ? interactiveDiagnostics?.start('startup.theme') : undefined;
    const file = target.sessionManager.getSessionFile();
    if (file) reapAbandonedTranscripts(dirname(file), 'stage', cleanupDiagnostics);
    const tx = new TranscriptCoordinator(new TranscriptSession(target.sessionManager), createDiagnostics(), mode === 'tui');
    let stockBash = true;
    let session: Awaited<ReturnType<typeof createAgentSessionFromServices>>['session'] | undefined;
    const services = await createAgentSessionServices({
      cwd: target.cwd, agentDir, ...secured,
      modelRuntimeSignal: AbortSignal.timeout(15_000),
      extensionFlagValues: parsed.unknownFlags,
      resourceLoaderOptions: {
        additionalExtensionPaths: paths(parsed.extensions),
        additionalSkillPaths: paths(parsed.skills),
        additionalThemePaths: paths(parsed.themes),
        disabledBuiltinExtensions: parsed.noMcp ? ['mcp'] : undefined,
        noSkills: parsed.noSkills,
        noThemes: parsed.noThemes,
        themesOverride: policy?.themesOverride,
        noContextFiles: parsed.noContextFiles,
        noPromptTemplates: true,
        packageCommandOutput: 'capture',
        extensionsOverride: result => {
          const profile = result.extensions.find(extension => extension.path === '<inline:pilcrow>');
          const replacement = result.extensions.find(extension => extension !== profile && extension.tools.has('bash'));
          stockBash = !replacement;
          if (profile && replacement) {
            profile.tools.delete('bash');
            // Registering a replacement must not itself turn Bash back on.
            const tool = replacement.tools.get('bash')!;
            tool.definition = { ...tool.definition, defaultActive: false };
            return { ...result, errors: result.errors.filter(error => error.path !== profile.path ||
              error.error !== `Tool "bash" conflicts with ${replacement.path}`) };
          }
          return result;
        },
        extensionFactories: [
          { name: 'tool-search', builtin: true, factory: createToolSearchExtension(), replaceable: true },
          { name: 'mcp', builtin: true, factory: createMcpExtension(), replaceable: true },
          { name: 'pilcrow', hidden: true, factory: pi => profileExtension(pi, {
            transcript: tx, usesStockBash: () => stockBash, callableTools: () => session?.getCallableToolNames() ?? [], interactive: mode === 'tui', supervisor, restart, diagnostics: interactiveDiagnostics,
          }) },
        ],
      },
    });
    if (policy && themeResolution) {
      const branch = policy.selection(parsed.useTheme);
      themeResolution(branch === 'disabled' ? 'denied' : branch === 'unavailable' ? 'error' : 'success',
        policy.failed ? 'runtime_failure' : undefined, branch);
    }
    const { settingsManager, modelRuntime, resourceLoader } = services;
    configureNetwork(settingsManager);
    const diagnostics: AgentSessionRuntimeDiagnostic[] = [
      ...services.diagnostics,
      ...settingsManager.drainErrors().map(({ error }) => ({ type: 'warning' as const, message: error.message })),
      ...resourceLoader.getExtensions().errors.map(({ path, error }) => ({ type: 'error' as const, message: `Failed to load extension "${path}": ${error}` })),
      ...(resourceLoader.getExtensions().warnings ?? []).map(({ path, warning }) => ({ type: 'warning' as const, message: `Extension package "${path}": ${warning}` })),
    ];
    const patterns = parsed.models ?? settingsManager.getEnabledModels();
    const scope = patterns?.length ? await resolveModelScopeWithDiagnostics(patterns, modelRuntime, {
      signal: AbortSignal.timeout(15_000),
    }) : { scopedModels: [], diagnostics: [] };
    diagnostics.push(...scope.diagnostics);
    const resolved = parsed.model ? resolveCliModel({ modelRuntime, cliProvider: parsed.provider,
      cliModel: parsed.model, cliThinking: parsed.thinking, inlineApiKey: Boolean(parsed.apiKey) }) : undefined;
    if (resolved?.warning) diagnostics.push({ type: 'warning', message: resolved.warning });
    if (resolved?.error) diagnostics.push({ type: 'error', message: resolved.error });
    const preferred = !target.sessionManager.buildSessionContext().messages.length
      ? scope.scopedModels.find(({ model }) => model.provider === settingsManager.getDefaultProvider() && model.id === settingsManager.getDefaultModel()) ?? scope.scopedModels[0]
      : undefined;
    const model = resolved?.model ?? preferred?.model;
    if (parsed.apiKey) {
      if (!model) diagnostics.push({ type: 'error', message: '--api-key requires --model or --models' });
      else await modelRuntime.setRuntimeApiKey(model.provider, parsed.apiKey);
    }
    const created = await createAgentSessionFromServices({ services, sessionManager: tx.session.manager, sessionStartEvent: target.sessionStartEvent,
      model, thinkingLevel: parsed.thinking ?? resolved?.thinkingLevel ?? preferred?.thinkingLevel,
      scopedModels: scope.scopedModels, tools: parsed.noTools ? undefined : parsed.tools, excludeTools: parsed.excludeTools, noTools: parsed.noTools ? 'all' : undefined });
    if (created.session.model && (parsed.thinking || resolved?.thinkingLevel)) created.session.setThinkingLevel(created.session.thinkingLevel);
    if (created.modelFallbackMessage && created.session.model) diagnostics.push({ type: 'warning', message: created.modelFallbackMessage });
    keepBashOnStartup(created.session);
    restrictModelTools(created.session, createDiagnostics());
    if (!reportedBashOverride && flagsDisableBash(parsed)) {
      reportedBashOverride = true;
      diagnostics.push({ type: 'warning', message: bashRequiredNotice });
    }
    session = created.session;
    tx.attach(session);
    return { ...created, services, diagnostics };
  };
}
