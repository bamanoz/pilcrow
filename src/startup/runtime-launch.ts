declare const PILCROW_COMPILED_VERSION: string | undefined;

export const compiledVersion = typeof PILCROW_COMPILED_VERSION === 'string' ? PILCROW_COMPILED_VERSION : undefined;
export const supervisorMarker = '__pilcrow_supervised_v1';

export function runtimeArgs(entry: string, args: string[]): string[] {
  if (compiledVersion === undefined) return ['--no-env-file', entry, ...args];
  return args;
}
