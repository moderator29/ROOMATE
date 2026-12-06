import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const src = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    // Point the workspace packages at their source, so a test never runs
    // against a stale dist build.
    alias: {
      '@roomate/shared': src('./packages/shared/src/index.ts'),
      '@roomate/content': src('./packages/content/src/index.ts'),
      '@roomate/sim': src('./packages/sim/src/index.ts'),
      '@roomate/world': src('./packages/world/src/index.ts'),
    },
  },
  test: {
    include: ['packages/**/*.test.ts', 'apps/**/*.test.ts', 'tools/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: false,
  },
});
