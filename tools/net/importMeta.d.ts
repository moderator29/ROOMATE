/** What Vite puts on `import.meta` in the client's code, for the tests here that import it. */
interface ImportMetaEnv {
  readonly DEV: boolean;
  readonly [name: string]: unknown;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
