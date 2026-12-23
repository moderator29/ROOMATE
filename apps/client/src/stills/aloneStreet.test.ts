import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const source = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

/* Bags glided along the pavement by themselves: only the bodies were taken away (23 December). */
it('takes a street crowd away with everything it carries', () => {
  const crowd = source('../world/life/Crowd.tsx');
  const group = crowd.slice(crowd.indexOf('<group name="crowd">'));
  expect(group).toContain('hands.batch.mesh');
  expect(group.slice(0, group.indexOf('</group>'))).toContain('hands.batch.mesh');
  expect(source('./StillStage.tsx')).toContain("node.name === 'crowd'");
});
