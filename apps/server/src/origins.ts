/**
 * Which web pages may talk to this server.
 *
 * Two lists from the environment:
 *
 * - `ALLOWED_ORIGINS`: exact origins, comma separated. The production
 *   domain goes here, e.g. `https://roomate.vercel.app`.
 * - `ALLOWED_ORIGIN_PATTERNS`: origins with one `*`, for preview
 *   deployments, whose hostnames change with every push. For Vercel:
 *   `https://roomate-*-yourteam.vercel.app`. **Previews only.** A pattern is
 *   never used in production: a hostname is not something a pattern can
 *   prove the ownership of, and on a host where names are first-come a
 *   stranger's project can be named into the shape of one. In production
 *   this server answers the exact origins and nothing else, and its
 *   start-up log says it has set any pattern aside (audit 2026-12-09,
 *   finding 14). `docs/DEPLOY.md` says the same to whoever deploys it.
 *
 * A pattern is checked hard before it is used, because a loose one is an
 * open door. An earlier version of this server matched
 * `roomate-<anything>.vercel.app` and it was taken out: vercel.app names are
 * first-come, so anybody could create a project called `roomate-xyz` and
 * pass. The rules below close that particular hole by insisting the pattern
 * pins both ends of the name — Vercel ends every preview hostname with the
 * team's own slug, so `roomate-*-yourteam` is only matched by hostnames
 * that also end in the team's name. What a pattern can never prove is who
 * owns a hostname, which is why a pattern is a preview tool only and the
 * production domain belongs in the exact list. `docs/DEPLOY.md` carries the
 * same warning for whoever pastes one in.
 *
 * The rules, each one refusing a pattern that breaks it:
 * 1. `https://` only. A preview is never served over plain http.
 * 2. Exactly one `*`, in the first label of the hostname.
 * 3. That label keeps at least three fixed characters before the `*` and
 *    at least three after it, so it cannot collapse to `*.vercel.app`.
 * 4. At least two whole labels after it (`vercel.app`), so the wildcard can
 *    never sit in the registrable domain itself.
 * 5. No port, no path, nothing but letters, digits, hyphens and dots.
 *
 * The `*` itself matches letters, digits and hyphens only: never a dot, so
 * it cannot stretch across labels into somebody else's domain.
 */

/** Hosts a developer's own machine answers to, allowed outside production. */
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** A fixed part of a pattern: lower-case host characters only. */
const HOST_PART = /^[a-z0-9.-]*$/;

/** Fewest fixed characters on each side of the `*` in its label. */
const MIN_FIXED = 3;

export interface OriginRules {
  readonly exact: readonly string[];
  readonly patterns: readonly RegExp[];
  /** Patterns that were refused, with the rule they broke, for the start-up log. */
  readonly refused: readonly { readonly pattern: string; readonly reason: string }[];
  readonly production: boolean;
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
}

/** Split a comma-separated environment value into trimmed, non-empty parts. */
export function listOf(value: string | undefined): readonly string[] {
  return (value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Turn one pattern into a matcher, or say which rule it broke.
 *
 * Exported for the tests, which feed it every loose pattern somebody might
 * reasonably paste and check each is refused.
 */
export function compilePattern(pattern: string): RegExp | string {
  const raw = pattern.trim().toLowerCase().replace(/\/+$/, '');
  if (!raw.startsWith('https://')) return 'must start with https://';
  const host = raw.slice('https://'.length);
  if ((host.match(/\*/g) ?? []).length !== 1) return 'must have exactly one *';
  const labels = host.split('.');
  const first = labels[0] ?? '';
  if (!first.includes('*')) return 'the * must be in the first part of the name';
  const rest = labels.slice(1);
  if (rest.length < 2 || rest.some((label) => label.length === 0)) {
    return 'needs at least two whole parts after the *, like vercel.app';
  }
  const [before = '', after = ''] = first.split('*');
  if (before.length < MIN_FIXED || after.length < MIN_FIXED) {
    return `needs at least ${String(MIN_FIXED)} fixed characters each side of the *`;
  }
  const fixed = [before, after, ...rest];
  if (!fixed.every((part) => HOST_PART.test(part))) {
    return 'only letters, digits, hyphens and dots; no port or path';
  }
  const room = 63 - before.length - after.length;
  if (room < 1) return 'the first part of the name is too long';
  const tail = rest.map(escape).join('\\.');
  return new RegExp(
    `^https://${escape(before)}[a-z0-9-]{1,${String(room)}}${escape(after)}\\.${tail}$`,
  );
}

/** Read the rules out of an environment. */
export function originRules(env: Readonly<Record<string, string | undefined>>): OriginRules {
  const exact = listOf(env['ALLOWED_ORIGINS']).map((origin) => origin.replace(/\/+$/, ''));
  const patterns: RegExp[] = [];
  const refused: { pattern: string; reason: string }[] = [];
  const production = env['NODE_ENV'] === 'production';
  for (const pattern of listOf(env['ALLOWED_ORIGIN_PATTERNS'])) {
    const compiled = compilePattern(pattern);
    if (typeof compiled === 'string') {
      refused.push({ pattern, reason: compiled });
    } else if (production) {
      /*
       * Well formed, and still not used. A pattern is for previews, whose
       * hostnames change with every push; nothing it matches can be proved
       * to be ours, and on a first-come host a stranger can take a name
       * that fits it. Said out loud in the start-up log rather than
       * silently dropped, so whoever deployed it knows to add the exact
       * origin (finding 14).
       */
      refused.push({
        pattern,
        reason: 'preview patterns are not used in production: list the exact origin instead',
      });
    } else {
      patterns.push(compiled);
    }
  }
  return { exact, patterns, refused, production };
}

/** May a page served from this origin talk to the server? */
export function originAllowed(rules: OriginRules, origin: string): boolean {
  if (rules.exact.includes(origin)) return true;
  if (rules.exact.includes('*')) return true;
  if (rules.patterns.some((pattern) => pattern.test(origin))) return true;
  return !rules.production && LOCAL.test(origin);
}

/**
 * May this request change something? A request with no `Origin` at all —
 * curl, a native client, the tests — is refused in production and allowed
 * in development.
 */
export function writeAllowed(rules: OriginRules, origin: string | undefined): boolean {
  return typeof origin === 'string' ? originAllowed(rules, origin) : !rules.production;
}
