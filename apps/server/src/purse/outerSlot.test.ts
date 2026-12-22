/**
 * A jacket over a shirt: the `outer` slot, claimed, worn, saved and read back.
 *
 * The catalogue has no `outer` slot yet; the lane that owns it adds one with
 * the first jacket that fits. So this file runs the real purse, routes and
 * file store against the catalogue as it will be: the same data, with one
 * more slot and the denim jacket in it.
 */

import { createServer, type Server } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import type * as Content from '@roomate/content';
import { PURSE } from '@roomate/content';
import {
  PURSE_ROUTES,
  purseGuestSchema,
  purseViewSchema,
  purseWornAnswerSchema,
} from '@roomate/shared';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { purseRoutes } from './routes.js';
import { Purse } from './service.js';
import { FilePurseStore } from './store.js';

const JACKET = 'denim-jacket';
const SHIRT = 'print-shirt';

vi.mock('@roomate/content', async (original) => {
  const content = await original<typeof Content>();
  const slots: readonly string[] = content.WEAR_SLOTS;
  return {
    ...content,
    WEAR_SLOTS: slots.includes('outer') ? slots : [...slots, 'outer'],
    slotFor: (itemId: string): string | undefined =>
      itemId === JACKET ? 'outer' : content.slotFor(itemId),
  };
});

let dir = '';
let server: Server;
let url = '';
let auth = '';

/** A server over the same files: calling it again is a restart. */
async function start(): Promise<void> {
  const app = express();
  app.use(express.json());
  app.use(
    purseRoutes({
      purse: new Purse(new FilePurseStore(dir), STARTER_PURSE_RULES, Date.now, { claimOpen: true }),
      whoIs: () => Promise.resolve(null),
      writeAllowed: () => true,
    }),
  );
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${String((server.address() as AddressInfo).port)}`;
}

const stop = (): Promise<void> => new Promise((resolve) => server.close(() => resolve()));

async function call(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${url}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: auth },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  expect(response.status).toBe(200);
  return response.json();
}

const wornNow = async () => purseViewSchema.parse(await call('GET', PURSE_ROUTES.view)).worn;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'roomate-outer-'));
  await start();
  const made = await fetch(`${url}${PURSE_ROUTES.guest}`, { method: 'POST' });
  const guest = purseGuestSchema.parse(await made.json());
  auth = `Guest ${guest.playerId}.${guest.secret}`;
});

afterEach(async () => {
  await stop();
  await rm(dir, { recursive: true, force: true });
});

describe('a jacket worn over a shirt', () => {
  it('is claimed from an old save with both on, and is still both after a restart', async () => {
    await call('POST', PURSE_ROUTES.claimLocal, {
      intentId: 'claim-outer-1',
      statedMinor: PURSE.start,
      owned: [
        { itemId: SHIRT, count: 1, worn: true },
        { itemId: JACKET, count: 1, worn: true },
      ],
    });
    expect(await wornNow()).toEqual({ body: SHIRT, outer: JACKET });
    await stop();
    await start();
    expect(await wornNow()).toEqual({ body: SHIRT, outer: JACKET });
  });

  it('goes on without taking the shirt off, and comes off by its own slot', async () => {
    await call('POST', PURSE_ROUTES.claimLocal, {
      intentId: 'claim-outer-2',
      statedMinor: PURSE.start,
      owned: [
        { itemId: SHIRT, count: 1, worn: true },
        { itemId: JACKET, count: 1 },
      ],
    });
    const on = await call('POST', PURSE_ROUTES.wear, { intentId: 'outer-on-1', itemId: JACKET });
    expect(purseWornAnswerSchema.parse(on)).toEqual({
      ok: true,
      worn: { body: SHIRT, outer: JACKET },
    });
    const off = await call('POST', PURSE_ROUTES.takeOff, {
      intentId: 'outer-off-1',
      slot: 'outer',
    });
    expect(purseWornAnswerSchema.parse(off)).toEqual({ ok: true, worn: { body: SHIRT } });
    await stop();
    await start();
    expect(await wornNow()).toEqual({ body: SHIRT });
  });
});
