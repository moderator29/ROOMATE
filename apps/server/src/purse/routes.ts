/**
 * The purse over HTTP.
 *
 * Routes rather than room messages because a purse outlives a room: the
 * player is often in no room at all, changes rooms constantly, and may land
 * on a different server process each time. A request with an id is also the
 * simplest thing there is to answer twice the same way.
 *
 * Every route but the guest mint needs to know who is asking, and takes
 * that from the `Authorization` header and nowhere else: never from the
 * body, so a request cannot name whose purse it moves.
 */

import { createHash } from 'node:crypto';
import express from 'express';
import { PURSE_SERVER } from '@roomate/content';
import {
  PURSE_ROUTES,
  SPIN_ROUTES,
  spinRevealSchema,
  purseClaimLocalSchema,
  purseIntentSchema,
  purseTakeOffSchema,
  purseWearSchema,
} from '@roomate/shared';
import { PurseBusy, accountPlayerId, type Purse } from './service.js';

export interface PurseRouteDeps {
  readonly purse: Purse;
  /** Ask the auth server whose access token this is: a profile id, or null. */
  readonly whoIs: (accessToken: string) => Promise<string | null>;
  /** Whether a page at this origin may write. The same rule as `POST /rooms`. */
  readonly writeAllowed: (origin: string | undefined) => boolean;
  readonly now?: () => number;
  /** Guest purses one address may open in an hour. A seam for tests that open many. */
  readonly guestsPerAddressPerHour?: number;
}

interface Window {
  start: number;
  count: number;
}

/** A counter per key per window, swept so it cannot grow for ever. */
class Windows {
  readonly #windows = new Map<string, Window>();
  readonly #ms: number;
  readonly #max: number;

  constructor(ms: number, max: number) {
    this.#ms = ms;
    this.#max = max;
  }

  allow(key: string, now: number): boolean {
    if (this.#windows.size > 50_000) {
      for (const [k, w] of this.#windows) if (now - w.start > this.#ms) this.#windows.delete(k);
    }
    const window = this.#windows.get(key);
    if (window === undefined || now - window.start > this.#ms) {
      this.#windows.set(key, { start: now, count: 1 });
      return true;
    }
    window.count += 1;
    return window.count <= this.#max;
  }
}

/** How long an access token's owner is remembered, so each press is not a call to the auth server. */
const TOKEN_MEMORY_MS = 60_000;

const GUEST_HEADER = /^Guest (g_[A-Za-z0-9_-]{8,64})\.([A-Za-z0-9_-]{20,128})$/;
const BEARER_HEADER = /^Bearer ([A-Za-z0-9_\-.]{20,4096})$/;

export function purseRoutes(deps: PurseRouteDeps): express.Router {
  const now = deps.now ?? Date.now;
  const router = express.Router();
  const mints = new Windows(
    3_600_000,
    deps.guestsPerAddressPerHour ?? PURSE_SERVER.guestsPerAddressPerHour,
  );
  const requests = new Windows(10_000, PURSE_SERVER.requestsPerTenSeconds);
  const tokens = new Map<string, { playerId: string; until: number }>();

  async function playerOf(header: string | undefined): Promise<string | null> {
    if (header === undefined) return null;
    const guest = GUEST_HEADER.exec(header);
    if (guest !== null) {
      const [, playerId = '', secret = ''] = guest;
      return (await deps.purse.isGuest(playerId, secret)) ? playerId : null;
    }
    const bearer = BEARER_HEADER.exec(header);
    if (bearer === null) return null;
    const token = bearer[1] ?? '';
    // Keyed by a hash, so a token is never held in this map as itself.
    const key = createHash('sha256').update(token).digest('hex');
    const known = tokens.get(key);
    if (known !== undefined && known.until > now()) return known.playerId;
    const profile = await deps.whoIs(token);
    if (profile === null) return null;
    if (tokens.size > 20_000) tokens.clear();
    const playerId = accountPlayerId(profile);
    tokens.set(key, { playerId, until: now() + TOKEN_MEMORY_MS });
    return playerId;
  }

  /** Run a handler for a known player, turning every failure into a plain status. */
  function forPlayer(
    handle: (
      playerId: string,
      body: unknown,
      query: Readonly<Record<string, unknown>>,
    ) => Promise<unknown>,
  ): express.RequestHandler {
    return (req, res) => {
      void (async () => {
        if (req.method !== 'GET' && !deps.writeAllowed(req.headers.origin)) {
          res.status(403).json({ error: 'This page may not use the purse on this server.' });
          return;
        }
        const playerId = await playerOf(req.headers.authorization);
        if (playerId === null) {
          res.status(401).json({ error: 'Sign in, or start as a guest, to use the purse.' });
          return;
        }
        if (!requests.allow(playerId, now())) {
          res.status(429).json({ error: 'Too many purse requests. Try again in a moment.' });
          return;
        }
        res.json(await handle(playerId, req.body as unknown, req.query));
      })().catch((error: unknown) => {
        if (error instanceof BadBody) {
          res.status(400).json({ error: 'That purse request did not look right.' });
          return;
        }
        // Nothing was written. The same intent id is safe to send again.
        if (!(error instanceof PurseBusy)) console.error('Purse request failed:', error);
        res.status(503).json({ error: 'The purse did not answer. Try again.' });
      });
    };
  }

  router.post(PURSE_ROUTES.guest, (req, res) => {
    if (!deps.writeAllowed(req.headers.origin)) {
      res.status(403).json({ error: 'This page may not use the purse on this server.' });
      return;
    }
    if (!mints.allow(req.ip ?? 'unknown', now())) {
      res.status(429).json({ error: 'Too many new purses from here. Try again later.' });
      return;
    }
    deps.purse
      .openGuest()
      .then((guest) => res.json(guest))
      .catch(() => res.status(503).json({ error: 'The purse did not answer. Try again.' }));
  });

  router.get(
    PURSE_ROUTES.view,
    forPlayer((playerId, _body, query) => {
      // `before` pages back through the ledger: skip that many of the newest.
      const before = Number(query['before'] ?? 0);
      const limit = Number(query['limit'] ?? Number.NaN);
      if (!Number.isInteger(before) || before < 0 || before > 1_000_000) throw new BadBody();
      return deps.purse.view(
        playerId,
        before,
        Number.isInteger(limit) && limit > 0 ? limit : undefined,
      );
    }),
  );

  router.get(
    PURSE_ROUTES.workLeft,
    forPlayer((playerId) => deps.purse.workLeft(playerId)),
  );

  router.post(
    PURSE_ROUTES.minute,
    forPlayer((playerId) => deps.purse.minute(playerId)),
  );

  router.post(
    PURSE_ROUTES.intents,
    forPlayer((playerId, body) => {
      const parsed = purseIntentSchema.safeParse(body);
      if (!parsed.success) throw new BadBody();
      return deps.purse.intent(playerId, parsed.data);
    }),
  );

  router.post(
    PURSE_ROUTES.claimLocal,
    forPlayer((playerId, body) => {
      const parsed = purseClaimLocalSchema.safeParse(body);
      if (!parsed.success) throw new BadBody();
      return deps.purse.claimLocal(playerId, parsed.data);
    }),
  );

  router.post(
    PURSE_ROUTES.wear,
    forPlayer((playerId, body) => {
      const parsed = purseWearSchema.safeParse(body);
      if (!parsed.success) throw new BadBody();
      return deps.purse.wear(playerId, parsed.data.itemId);
    }),
  );

  router.post(
    PURSE_ROUTES.takeOff,
    forPlayer((playerId, body) => {
      const parsed = purseTakeOffSchema.safeParse(body);
      if (!parsed.success) throw new BadBody();
      return deps.purse.takeOff(playerId, parsed.data.slot);
    }),
  );

  router.get(
    SPIN_ROUTES.state,
    forPlayer((playerId) => deps.purse.spinState(playerId)),
  );

  router.post(
    SPIN_ROUTES.begin,
    forPlayer((playerId) => deps.purse.spinBegin(playerId)),
  );

  router.post(
    SPIN_ROUTES.reveal,
    forPlayer((playerId, body) => {
      const parsed = spinRevealSchema.safeParse(body);
      if (!parsed.success) throw new BadBody();
      return deps.purse.spinReveal(playerId, parsed.data.clientSeed);
    }),
  );

  return router;
}

class BadBody extends Error {}
