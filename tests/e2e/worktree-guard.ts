/**
 * Playwright's global setup: refuse a server built from another worktree.
 *
 * The dev server this config starts is on this checkout's own port
 * (`tools/dev/worktree.ts`), but `E2E_BASE_URL` can still point anywhere.
 * A page that names a different worktree is a stranger's build, and every
 * result from it would be about their code, so the run stops before the
 * first test. `E2E_ANY_BUILD=1` lets a run test such a server on purpose.
 */

import type { FullConfig } from '@playwright/test';
import { servedWorktree, worktreeId } from '../../tools/dev/worktree.ts';

export default async function worktreeGuard(config: FullConfig): Promise<void> {
  if (process.env['E2E_ANY_BUILD'] === '1') return;
  const base = config.projects[0]?.use.baseURL;
  if (base === undefined) return;
  const html = await (await fetch(base)).text();
  const served = servedWorktree(html);
  const ours = worktreeId();
  if (served !== undefined && served !== ours)
    throw new Error(
      `${base} serves worktree ${served}, not this one (${ours}). Start this worktree's own server, unset E2E_BASE_URL, or set E2E_ANY_BUILD=1 to test it anyway.`,
    );
}
