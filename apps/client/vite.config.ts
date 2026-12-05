import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/**
 * Keep the heavy libraries out of the entry chunk so the first paint is small.
 * Vite 8 runs Rolldown, which accepts `manualChunks` only as a function.
 */
function manualChunks(id: string): string | undefined {
  if (!id.includes('node_modules')) return undefined;
  if (/node_modules[/\\](three|three-stdlib)[/\\]/.test(id)) return 'three';
  if (/node_modules[/\\](react|react-dom|scheduler)[/\\]/.test(id)) return 'react';
  return undefined;
}

/**
 * Resolve the workspace packages to their source, not their built `dist`.
 * Without this a change in `packages/content` only reaches the app after a
 * rebuild, so the dev server and the production build can disagree about the
 * tuning numbers. vitest.config.ts does the same for the same reason.
 */
const workspaceSource = Object.fromEntries(
  ['shared', 'content', 'sim'].map((name) => [
    `@roomate/${name}`,
    fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url)),
  ]),
);

/**
 * Two pages: the game shell at `/`, and the network layer's own harness at
 * `/net.html`, which is what the two-browser end-to-end test drives.
 */
const input = {
  main: fileURLToPath(new URL('./index.html', import.meta.url)),
  net: fileURLToPath(new URL('./net.html', import.meta.url)),
};

export default defineConfig({
  plugins: [react()],
  resolve: { alias: workspaceSource },
  server: { host: true, port: 5173 },
  build: {
    target: 'es2022',
    /*
     * Maps are built but not shipped.
     *
     * `true` emitted 8 MB of source maps into a 12 MB build and served them
     * publicly, so anyone with the link could read the whole codebase, and
     * every deploy carried three times the bytes it needed. `hidden` keeps
     * the maps on disk for stack traces and an error reporter to upload,
     * and leaves the `//# sourceMappingURL` comment out of the bundle, so a
     * browser never asks for one.
     */
    sourcemap: 'hidden',
    rollupOptions: { input, output: { manualChunks } },
  },
});
