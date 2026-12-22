/** The client built once in development mode, so `drive-strip` shoots a page that cannot change under it. */
import { env } from 'node:process';
import base from '../../apps/client/vite.config.ts';

/* Plain JavaScript on purpose: as TypeScript it pulls the client's Vite config into the tools project, which cannot type it. */
export default {
  ...base,
  root: new URL('../../apps/client', import.meta.url).pathname,
  build: {
    ...base.build,
    copyPublicDir: false,
    outDir: env['DRIVE_DIST'] ?? '/tmp/roomate-drive-dist',
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    reportCompressedSize: false,
  },
};
