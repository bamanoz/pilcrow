type WriteCallback = (error: Error | null | undefined) => void;

// Pi 1.9 emits the heading and command in one write. Adapt only that frame;
// keep Pi's profile flags and session selector unchanged.
const quitHint = /^((?:\x1b\[[\d;]*m)*To resume this session:(?:\x1b\[[\d;]*m)*\r?\n)pi( --[^\r\n]*)(\r?\n|$)/;

// The root CLI help is a single Pi-generated block, including extension flags.
const helpTitle = /^((?:\x1b\[[\d;]*m)*)pi((?:\x1b\[[\d;]*m)*) - AI coding assistant with read, bash, edit, write tools/;

const builtInTools = /^((?:\x1b\[[\d;]*m)*Built-in Tool Names:(?:\x1b\[[\d;]*m)*)(\r?\n)(?: {2}[\w-]+ +-[^\r\n]*\r?\n)+/m;
const stockToolExamples = /^ {2}# Read-only mode \(no file modifications possible\)\r?\n {2}pc --tools read,grep,find,ls[^\r\n]*\r?\n\r?\n {2}# Add codemode to the default tools\r?\n {2}pc --tools \+codemode/m;

const stockExcludeHelp = /^ {2}--exclude-tools, -xt <tools>[^\r\n]*\r?\n {33}Applies to all tools, MCP tools included/m;
const stockMcpExample = /^ {2}# Codemode with only the tools of one MCP server\r?\n {2}pc --tools [^\r\n]*/m;
const stockExcludeExample = /^ {2}# Disable one tool while keeping the rest available\r?\n {2}pc --exclude-tools ask_question/m;

export function installCliCommandHints({ help = false, exclusions = [] }: { help?: boolean; exclusions?: readonly string[] } = {}): () => void {
  const stdout = process.stdout;
  if (!help && !stdout.isTTY) return () => {};
  const write = stdout.write;
  const log = console.log;
  // Match Pi’s POSIX shell quoting for the printed command.
  const suffix = exclusions.length ? ` --exclude-tools '${exclusions.join(',').replaceAll("'", "'\\''")}'` : '';
  if (help) console.log = function (...args: unknown[]) {
    if (args.length === 1 && typeof args[0] === 'string' && helpTitle.test(args[0])) stdout.write(args[0] + '\n');
    else Reflect.apply(log, console, args);
  };
  stdout.write = function (chunk: string | Uint8Array, encodingOrCallback?: BufferEncoding | WriteCallback, callback?: WriteCallback): boolean {
    let output = chunk;
    if (typeof chunk === 'string') {
      if (help && helpTitle.test(chunk)) {
        output = chunk.replace(helpTitle, '$1pc$2 - Pilcrow, a Pi profile with Bash')
          .replace(/^ {2}pi(?= |$)/gm, '  pc')
          .replace(/^(  pc mcp <command>[^\n]*\n)/m, '$1  pc tool <command>            List, describe or call configured tools from model Bash\n')
          .replace(builtInTools, (_block, heading: string, newline: string) => [
            heading,
            '  bash       - Run commands in a persistent Bash shell',
            '',
          ].join(newline))
          .replace(/^  --no-tools, -nt[^\n]*/m, '  --no-tools, -nt                Keep only the required Bash tool')
          .replace(stockToolExamples, '  # Disable extra tools without disabling Bash\n  pc --no-tools')
          .replace(stockExcludeHelp, [
            '  --exclude-tools, -xt <tools>   Exclude comma-separated names or * patterns for this run; repeat to add',
            '                                 Takes precedence over --tools for all tools except required Bash',
          ].join('\n'))
          .replace(stockMcpExample, '  # Select Bash as the direct model tool\n  pc --tools bash')
          .replace(stockExcludeExample, "  # Keep Bash; exclude a configured tool and one server’s MCP tools\n  pc --exclude-tools jig -xt 'mcp__github__*'");
      } else if (stdout.isTTY) {
        output = chunk.replace(quitHint, (_frame, heading, command, newline) => `${heading}pc${command}${suffix}${newline}`);
      }
    }
    return typeof encodingOrCallback === 'string'
      ? write.call(stdout, output, encodingOrCallback, callback)
      : Reflect.apply(write, stdout, [output, encodingOrCallback]);
  };
  return () => { stdout.write = write; if (help) console.log = log; };
}
