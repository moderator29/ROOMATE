import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

it('hands the gold key over with its mark and word showing from the first frame', () => {
  const css = readFileSync(fileURLToPath(new URL('./hud.module.css', import.meta.url)), 'utf8');
  const moving = /@keyframes offerIn \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  expect(moving).toContain('transform');
  expect(moving).not.toMatch(/opacity|visibility|scale\(0\)/);
});
