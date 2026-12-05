import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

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

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173 },
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: { output: { manualChunks } },
  },
});
