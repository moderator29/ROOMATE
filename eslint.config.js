// @ts-check
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'tools/meshy/downloads/**',
      '.claude/**',
      /*
       * Throwaway verification scripts. They have to sit inside the repo so
       * that `@playwright/test` resolves from here, and they are gitignored,
       * but eslint still walks them and has no tsconfig project for them.
       */
      '**/*.tmp.*',
      /* Plain JavaScript over the client's Vite config, which only the client's own project can type. */
      'tools/stills/drive.vite.config.mjs',
      'apps/client/public/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          // Root config files sit outside every package's tsconfig.
          allowDefaultProject: [
            'eslint.config.js',
            'vitest.config.ts',
            'playwright.config.ts',
            'apps/client/vite.config.ts',
          ],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },
  // The sim and the world must stay deterministic: a district is generated
  // from a seed and every device has to grow the same one.
  {
    files: ['packages/sim/**/*.ts', 'packages/world/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded RNG from core/rng.' },
        { object: 'Date', property: 'now', message: 'Use the sim clock, not wall-clock time.' },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'setTimeout', message: 'The sim advances only through tick().' },
        { name: 'setInterval', message: 'The sim advances only through tick().' },
        { name: 'performance', message: 'The sim advances only through tick().' },
      ],
    },
  },
  // Build and tooling config files sit outside the packages' tsconfigs, so
  // type-aware rules have no program for them. Lint them syntactically.
  {
    files: ['eslint.config.js', '*.config.ts', 'apps/*/*.config.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  // Tools and tests are allowed to log and to use the real clock.
  {
    files: ['tools/**/*.ts', 'tests/**/*.ts', '**/*.test.ts', '**/*.spec.ts', '*.config.ts'],
    rules: {
      'no-console': 'off',
    },
  },
  prettier,
);
