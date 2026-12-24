/**
 * How the game's script is cut into files.
 *
 * Left to the bundler, each small file two screens share becomes a request of
 * its own: opening the flat asked for 201 scripts before he could move, most
 * of them under 5 KB. All in one file, a change of one line would send
 * everybody everything again, and a page that wants one button would load the
 * whole game. So the cut follows two things, both worked out from the imports.
 *
 * Who needs a file first (`LAYERS`): the home page, what is further down it,
 * the guide, the account card, the title, the flat. What only other places
 * need is left to the bundler.
 *
 * And what a change to it sends again. A script names the scripts it imports,
 * and those names carry their contents, so a changed file changes every file
 * above it. Within a layer:
 *
 * - `kit`: libraries. They know nothing of the game and rarely change.
 * - `own`: the game's own files. The flat's are many, so they come in bands,
 *   `own-1` the most used. A file has fewer users than whatever it imports,
 *   so a band only looks down.
 * - `top`: what loads other screens later, and all that leads to it. Such a
 *   file names everything it may load, so almost every change reaches it.
 */

/** A file as the bundler knows it: what it imports outright, and what only later. */
interface Known {
  readonly importedIds: readonly string[];
  readonly dynamicallyImportedIds: readonly string[];
}
export interface Graph {
  readonly getModuleInfo: (id: string) => Known | null;
}

const source = (path: string): RegExp => new RegExp(`[/\\\\]client[/\\\\]src[/\\\\]${path}$`);

/** Where each layer's imports start, in the order they load. */
const LAYERS: readonly (readonly [string, readonly RegExp[]])[] = [
  ['first', [source('main\\.tsx')]],
  ['below', [source('site[/\\\\]sections[/\\\\]Below\\.tsx')]],
  ['guide', [source('site[/\\\\]pages[/\\\\]DocPage\\.tsx')]],
  [
    'account',
    [source('site[/\\\\]account[/\\\\]AccountEntry\\.tsx'), source('admin[/\\\\]main\\.tsx')],
  ],
  ['title', [source('app[/\\\\]App\\.tsx')]],
  ['play', [source('screens[/\\\\]FlatScreen\\.tsx')]],
];

/**
 * The fewest users that put one of the flat's files in each band, from the
 * bottom one. Fixed numbers, not equal shares, so that a new file moves few
 * others.
 */
const BANDS = [40, 12, 4, 0] as const;

/** The workspace packages come through one door each, which imports them whole: `rules` cuts those. */
export const isWorkspace = (id: string): boolean =>
  /[/\\]packages[/\\](content|shared|sim|world)[/\\]/.test(id);

const isLibrary = (id: string): boolean => /[/\\]node_modules[/\\]/.test(id);

/** Everything reached from `from`, itself included, by going to `next` of each. */
function reached(
  from: Iterable<string>,
  next: (id: string) => readonly string[],
): ReadonlySet<string> {
  const seen = new Set(from);
  for (const id of seen) for (const one of next(id)) seen.add(one);
  return seen;
}

/** Names the chunk a file goes in, or null to leave it. `ids` is every file of the build. */
export function layersOf(ids: readonly string[], graph: Graph): (id: string) => string | null {
  const importsOf = (id: string): readonly string[] =>
    isWorkspace(id) ? [] : (graph.getModuleInfo(id)?.importedIds ?? []);
  const users = new Map<string, string[]>();
  for (const id of ids) {
    for (const used of importsOf(id)) users.set(used, [...(users.get(used) ?? []), id]);
  }
  const usersOf = (id: string): readonly string[] => users.get(id) ?? [];

  const layers = LAYERS.map(([name, starts]) => {
    const found = starts.map((start) => {
      const id = ids.find((one) => start.test(one));
      if (id === undefined) {
        throw new Error(`No file of the build matches ${String(start)}: say where it went.`);
      }
      return id;
    });
    return { name, files: reached(found, importsOf) };
  });
  const loaders = ids.filter(
    (id) => !isWorkspace(id) && (graph.getModuleInfo(id)?.dynamicallyImportedIds.length ?? 0) > 0,
  );
  const top = reached(loaders, usersOf);

  const partOf = (id: string, layer: string): string => {
    if (isLibrary(id)) return 'kit';
    if (top.has(id)) return 'top';
    if (layer !== 'play') return 'own';
    const count = reached([id], usersOf).size - 1;
    return `own-${String(BANDS.findIndex((fewest) => count >= fewest) + 1)}`;
  };

  return (id) => {
    if (isWorkspace(id)) return null;
    const layer = layers.find(({ files }) => files.has(id));
    return layer === undefined ? null : `${layer.name}-${partOf(id, layer.name)}`;
  };
}
