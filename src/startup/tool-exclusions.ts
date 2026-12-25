import { parseArgs } from '@earendil-works/pi-coding-agent';

// Pi retains recognized session flags as typed, even when excludeTools itself
// keeps only the last occurrence. Walk that stream, not raw argv: a prompt or
// another option's argument can itself have the text "--exclude-tools".
const otherResumeFlagsWithValues = new Set([
  '--tools', '-t', '--extension', '-e', '--skill', '--prompt-template', '--theme',
  '--system-prompt', '--append-system-prompt', '--models',
]);

export function readToolExclusions(argv: string[]): string[] {
  const { resumeFlags } = parseArgs(argv);
  const exclusions = new Set<string>();
  for (let i = 0; i < resumeFlags.length; i++) {
    const flag = resumeFlags[i];
    if (otherResumeFlagsWithValues.has(flag)) { i++; continue; }
    if (flag !== '--exclude-tools' && flag !== '-xt') continue;
    const value = resumeFlags[++i]?.trim();
    const patterns = value?.split(',').map(pattern => pattern.trim()).filter(Boolean);
    if (!patterns?.length || value?.startsWith('-')) {
      throw new Error(`${flag} requires a comma-separated list of tool names or * patterns`);
    }
    for (const pattern of patterns) exclusions.add(pattern);
  }
  return [...exclusions];
}
