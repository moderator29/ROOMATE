import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharedAs } from './src/site/copy/share.ts';
import { SITE_PAGES } from './src/site/siteRoute.ts';
import { WORKTREE_META, worktreeId } from '../../tools/dev/worktree.ts';

/**
 * Keep the heavy libraries out of the entry chunk so the first paint is small.
 * Vite 8 runs Rolldown, which accepts `manualChunks` only as a function.
 */
function manualChunks(id: string): string | undefined {
  /*
   * The workspace packages in chunks of their own. Left to the bundler,
   * they were folded into whichever game chunk used them first, and the
   * title screen, which needs a few of their numbers, imported those game
   * chunks whole: 944 KB of script before the first screen, against a
   * 450 KB budget (`docs/perf/BUDGETS.md`).
   */
  if (/[/\\]packages[/\\](content|shared)[/\\]/.test(id)) return 'content';
  if (/[/\\]packages[/\\](sim|world)[/\\]/.test(id)) return 'sim';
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
  ['shared', 'content', 'sim', 'world'].map((name) => [
    `@roomate/${name}`,
    fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url)),
  ]),
);

/**
 * The game shell at `/`, the staff page at `/admin.html`, and the network
 * layer's own harness at
 * `/net.html`, which is what the two-browser end-to-end test drives.
 *
 * The harness is a developer tool — its own header calls it a stand-in for
 * the start screen — and it was being published with the game, so anyone
 * with the URL could open an unfinished page on the live site. It is left
 * out when `ROOMATE_HARNESS=off`, which `build:web` sets and which is the
 * command Vercel runs. A plain `pnpm build` still includes it, so the
 * end-to-end suite can drive a production build locally.
 */
const withHarness = process.env['ROOMATE_HARNESS'] !== 'off';

/*
 * The staff page is its own entry, so the game's bundle carries none of it
 * (`src/admin/main.tsx`). It ships with every build: staff use it on the
 * live site, and the database refuses whatever a role may not do.
 */
const input = {
  main: fileURLToPath(new URL('./index.html', import.meta.url)),
  admin: fileURLToPath(new URL('./admin.html', import.meta.url)),
  ...(withHarness ? { net: fileURLToPath(new URL('./net.html', import.meta.url)) } : {}),
};

/**
 * Make the share card's image absolute when we know where the game lives.
 *
 * `og:image` is `/share/home.jpg` in the page, and a relative URL there is a gamble:
 * some scrapers resolve it against the page and some — Facebook's among them
 * — want an absolute one and show nothing without it. The first time anybody
 * pastes the game into a chat is not when we want to find that out.
 *
 * So: with `VITE_SITE_URL` set at build time, the image becomes absolute and
 * the page gains an `og:url`. Without it nothing changes, because a half-made
 * absolute URL built from a guessed domain would be worse than the relative
 * one. The variable is in `.env.example`, empty, for whoever deploys.
 */
function absoluteShareCard(): Plugin {
  return {
    name: 'roomate-absolute-share-card',
    transformIndexHtml: {
      order: 'post',
      handler(html: string): string {
        const site = process.env['VITE_SITE_URL']?.trim().replace(/\/$/, '');
        if (!site) return html;
        return html
          .replace('content="/share/', `content="${site}/share/`)
          .replace(
            '<meta property="og:type" content="website" />',
            `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${site}/" />`,
          );
      },
    },
  };
}

/**
 * A page of HTML for each public address, so a pasted link unfolds as that
 * page (`src/site/copy/share.ts`). It is the finished `index.html` with its
 * own title, line and picture; `vercel.json` serves `/guide` from
 * `guide.html`, and the app inside reads the address as it always did.
 */
function sharePages(): Plugin {
  return {
    name: 'roomate-share-pages',
    apply: 'build',
    writeBundle({ dir }) {
      if (dir === undefined) return;
      const html = readFileSync(join(dir, 'index.html'), 'utf8');
      for (const page of SITE_PAGES) writeFileSync(join(dir, `${page}.html`), sharedAs(html, page));
    },
  };
}

/**
 * The Asset Gallery's data, for the dev server only.
 *
 * `/assets.html` is a developer tool: the page where third-party candidates
 * are inspected before the main coordinator approves them. Its register and
 * the candidate files live in `assets/gallery/` at the repository root, not
 * in `public/`, precisely so that none of it can reach a player. This serves
 * that one folder under `/__gallery/` while `vite dev` runs. `apply: 'serve'`
 * keeps it out of every build, and `assets.html` is not in `input` below, so
 * a production build has neither the page nor a byte of its data.
 */
const GALLERY_ROOT = resolve(fileURLToPath(new URL('../../assets/gallery', import.meta.url)));
const GALLERY_TYPES: Readonly<Record<string, string>> = {
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8',
};

function assetGalleryData(): Plugin {
  return {
    name: 'roomate-asset-gallery-data',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__gallery', (request, response) => {
        const path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/');
        const file = resolve(GALLERY_ROOT, `.${path}`);
        const inside = file.startsWith(GALLERY_ROOT + sep);
        if (!inside || !existsSync(file) || !statSync(file).isFile()) {
          // A candidate file that has not been fetched must read as missing,
          // not fall through to the app shell with a 200.
          response.statusCode = 404;
          response.end('not found');
          return;
        }
        response.setHeader(
          'Content-Type',
          GALLERY_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
        );
        response.setHeader('Cache-Control', 'no-cache');
        createReadStream(file).pipe(response);
      });
    },
  };
}

/**
 * Which build this is, for a help ticket: the short commit a Vercel deploy
 * was built from, or `local`. Read by `support/context.ts`.
 */
const buildId = (process.env['VERCEL_GIT_COMMIT_SHA'] ?? '').slice(0, 7) || 'local';

/**
 * Names the checkout this page was served or built from, so an end-to-end
 * run can refuse another worktree's server (`tests/e2e/worktree-guard.ts`).
 * A hash of the path, never the path itself.
 */
function worktreeMeta(): Plugin {
  const id = worktreeId();
  return {
    name: 'roomate-worktree-meta',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { name: WORKTREE_META, content: id }, injectTo: 'head' },
    ],
  };
}

export default defineConfig({
  plugins: [react(), absoluteShareCard(), sharePages(), assetGalleryData(), worktreeMeta()],
  define: { 'import.meta.env.VITE_BUILD_ID': JSON.stringify(buildId) },
  /*
   * The repository keeps one `.env`, at its root, and `.env.example` beside
   * it. Vite looks in the app folder by default, so every `VITE_` variable
   * in that file — the game server's URL, the Supabase project and its
   * publishable key — was missing from a local dev build, and the account
   * screens correctly reported that accounts were not set up. A deploy sets
   * them in its own environment, so this only ever showed up locally, which
   * is the worst place for it: the thing you cannot test is the thing you
   * ship broken.
   */
  envDir: fileURLToPath(new URL('../../', import.meta.url)),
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
