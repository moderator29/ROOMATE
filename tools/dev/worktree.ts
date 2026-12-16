/**
 * Which checkout this is, for end-to-end runs on a machine shared by many
 * worktrees.
 *
 * Several lanes run the game on one machine, each from its own worktree.
 * Playwright used to start or reuse a dev server on 5173, so a lane whose own
 * server was not up yet silently tested another worktree's build. Each
 * checkout now gets its own id (from its real path) and its own dev-server
 * port (from that id), and the client names the id in its page, so a run can
 * refuse a server that belongs to someone else.
 */

import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The repository root this file lives in. */
const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** A short id for this checkout: the same every run, different in every worktree. */
export function worktreeId(root: string = ROOT): string {
  return createHash('sha1').update(realpathSync(root)).digest('hex').slice(0, 12);
}

/** The lowest and the number of dev-server ports handed out, clear of 5173 and the usual hand-picked ones. */
const PORT_BASE = 20_000;
const PORT_SPAN = 10_000;

/** This checkout's end-to-end dev-server port: `E2E_PORT` if set, otherwise one derived from its id. */
export function worktreePort(root: string = ROOT): number {
  const named = Number(process.env['E2E_PORT'] ?? '');
  if (Number.isInteger(named) && named > 0) return named;
  return PORT_BASE + (parseInt(worktreeId(root).slice(0, 8), 16) % PORT_SPAN);
}

/** The meta tag the client's page carries, so a run can tell whose build it is talking to. */
export const WORKTREE_META = 'roomate-worktree';

/** The id a served page names, or undefined if it names none (an older build). */
export function servedWorktree(html: string): string | undefined {
  const match = new RegExp(`<meta name="${WORKTREE_META}" content="([0-9a-f]+)"`).exec(html);
  return match?.[1];
}
