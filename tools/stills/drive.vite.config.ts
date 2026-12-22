/** The client built once in development mode, so `drive-strip` shoots a page that cannot change under it. */
import base from '../../apps/client/vite.config.ts';

const out = process.env['DRIVE_DIST'] ?? '/tmp/roomate-drive-dist';

export default {
  ...base,
  root: new URL('../../apps/client', import.meta.url).pathname,
  build: {
    ...base.build,
    copyPublicDir: false,
    outDir: out,
    emptyOutDir: true,
    minify: false,
    sourcemap: false,
    reportCompressedSize: false,
  },
};
