/**
 * The purse's routes on a free port and nothing else, for tests that ask
 * them over real HTTP. Not part of the build's behaviour.
 */

import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { purseRoutes } from './routes.js';
import type { Purse } from './service.js';

export interface PurseServer {
  readonly url: string;
  readonly stop: () => Promise<void>;
}

export async function servePurse(purse: Purse): Promise<PurseServer> {
  const app = express();
  app.use(express.json());
  app.use(purseRoutes({ purse, whoIs: () => Promise.resolve(null), writeAllowed: () => true }));
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return {
    url: `http://localhost:${String((server.address() as AddressInfo).port)}`,
    stop: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
