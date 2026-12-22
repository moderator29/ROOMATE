/** Names what the page's own code spent a stretch of time on, by a CPU profile. */

import type { Page } from '@playwright/test';

const TOP = 14;

/** Runs `work` under the browser's profiler and gives the costliest functions, longest first. */
export async function profiled(page: Page, work: () => Promise<void>): Promise<string[]> {
  const session = await page.context().newCDPSession(page);
  await session.send('Profiler.enable');
  await session.send('Profiler.setSamplingInterval', { interval: 5000 });
  await session.send('Profiler.start');
  await work();
  const { profile } = await session.send('Profiler.stop');
  await session.detach();
  const own = new Map<number, number>();
  profile.samples?.forEach((id, i) => {
    own.set(id, (own.get(id) ?? 0) + (profile.timeDeltas?.[i] ?? 0));
  });
  const byName = new Map<string, number>();
  for (const { id, callFrame } of profile.nodes) {
    const file = callFrame.url.split('/').pop()?.split('?')[0] ?? '';
    const name = `${callFrame.functionName || '(anonymous)'} ${file}:${String(callFrame.lineNumber + 1)}`;
    byName.set(name, (byName.get(name) ?? 0) + (own.get(id) ?? 0));
  }
  return [...byName]
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP)
    .map(([name, micros]) => `${(micros / 1e6).toFixed(1)}s ${name}`);
}
