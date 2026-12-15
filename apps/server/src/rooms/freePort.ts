import { createServer } from 'node:net';

/**
 * Asks the operating system for a free TCP port, for tests that start a real
 * game server. Random ports from fixed ranges collided when test files ran in
 * parallel (EADDRINUSE in CI, 15 December 2026).
 */
export async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, () => {
      const address = probe.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      probe.close(() => {
        if (port === 0) reject(new Error('No free port was offered.'));
        else resolve(port);
      });
    });
  });
}
