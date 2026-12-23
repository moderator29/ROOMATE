/**
 * The list of what Play downloads as code, written into the build as
 * `/game-code.json` (`vite.config.ts`) and read by the landing
 * (`gameAhead.ts`). The names change with every build, so only the build can
 * say them.
 */

export const GAME_CODE_LIST = '/game-code.json';

/** What the game's loader imports as somebody presses Play (`gameLoader.tsx`). */
export const PRESSED_PLAY: readonly string[] = [
  '/src/app/App.tsx',
  '/src/app/AppBoundary.tsx',
  '/src/platform/unlockAudioOnFirstTap.ts',
  '/src/net/config.ts',
  '/src/app/askAhead.ts',
  '/src/screens/FlatScreen.tsx',
];

/** The little of a finished bundle this needs. */
export interface BuiltChunk {
  readonly fileName: string;
  /** The module a dynamic import of this chunk is for. */
  readonly facadeModuleId: string | null;
  readonly moduleIds: readonly string[];
  readonly imports: readonly string[];
  readonly css: readonly string[];
}

/** Every file those modules need before they can run, the chunks' styles with them. */
export function gameCode(chunks: readonly BuiltChunk[], roots = PRESSED_PLAY): string[] {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const files = new Set<string>();
  const take = (chunk: BuiltChunk): void => {
    if (files.has(chunk.fileName)) return;
    files.add(chunk.fileName);
    for (const style of chunk.css) files.add(style);
    for (const name of chunk.imports) {
      const next = byName.get(name);
      if (next !== undefined) take(next);
    }
  };
  for (const root of roots) {
    const chunk =
      chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith(root) === true) ??
      chunks.find(({ moduleIds }) => moduleIds.some((id) => id.endsWith(root)));
    if (chunk === undefined) throw new Error(`No chunk of the build holds ${root}`);
    take(chunk);
  }
  return [...files].map((name) => `/${name}`);
}
