/**
 * The phone's controls make no sound.
 *
 * A message landing may buzz (`playEvent('message-arrives')`), and only from
 * the hook that watches real arrivals. No screen, button or sheet in the
 * phone may play a sound: a press answers with a haptic only.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SOUNDING = /\bplay(Sound|Event)\s*\(/;

describe('phone sounds', () => {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const files = readdirSync(here).filter(
    (file) => /\.tsx?$/.test(file) && !file.endsWith('.test.ts'),
  );

  it('plays a sound only where a message really arrives', () => {
    const sounding = files.filter((file) => SOUNDING.test(readFileSync(join(here, file), 'utf8')));
    expect(sounding).toEqual(['useArrivalNotice.ts']);
  });

  it('names the arrival as an event, never a raw sound', () => {
    const source = readFileSync(join(here, 'useArrivalNotice.ts'), 'utf8');
    expect(source).toContain("playEvent('message-arrives')");
    expect(source).not.toMatch(/playSound\s*\(/);
  });
});
