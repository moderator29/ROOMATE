/** Reading the intake's command line: positionals, `--name value` and bare `--flag`. */

export interface Parsed {
  readonly positional: readonly string[];
  readonly values: ReadonlyMap<string, string>;
  readonly flags: ReadonlySet<string>;
}

/** Options that take no value. Everything else after `--` takes the next word. */
const BARE = new Set(['hero', 'no-ktx2', 'no-clips', 'dry-run', 'no-log', 'help']);

export function parseArgs(argv: readonly string[]): Parsed {
  const positional: string[] = [];
  const values = new Map<string, string>();
  const flags = new Set<string>();
  for (let index = 0; index < argv.length; index += 1) {
    const word = argv[index] ?? '';
    if (!word.startsWith('--')) {
      positional.push(word);
      continue;
    }
    const name = word.slice(2);
    if (BARE.has(name)) {
      flags.add(name);
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`--${name} needs a value.`);
    values.set(name, value);
    index += 1;
  }
  return { positional, values, flags };
}
