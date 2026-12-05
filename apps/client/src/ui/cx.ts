/**
 * Join class names, dropping anything falsy.
 *
 * CSS-module lookups are typed as possibly undefined under
 * `noUncheckedIndexedAccess`, so every dynamic class goes through here rather
 * than through a template string that would print "undefined".
 */
export function cx(...parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter((p): p is string => typeof p === 'string' && p.length > 0).join(' ');
}
