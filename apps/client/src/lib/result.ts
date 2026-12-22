import type { Refusal } from './messages.ts';

/** Either the thing asked for, or one line saying why not. */
export type Result<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly refusal: Refusal };
