import { describe, expect, it } from 'vitest';
import { SEED_PLACES } from '../city/places.js';
import { WORKERS, WORKPLACES } from '../atwork/index.js';
import { ERRANDS, SHIFT_OUTINGS, WRITTEN_DAYS } from './errands.js';

const spoken: readonly (readonly [string, readonly string[]])[] = [
  ...ERRANDS.map(({ id, lines }) => [id, Object.values(lines) as string[]] as const),
  ...SHIFT_OUTINGS.map(
    ({ workplaceId, lines }) => [workplaceId, Object.values(lines) as string[]] as const,
  ),
  ...Object.values(WRITTEN_DAYS).flatMap(({ shiftBrings }) =>
    Object.entries(shiftBrings ?? {}).map(([who, { back }]) => [who, [back]] as const),
  ),
];

describe('the flatmates’ errands, as writing', () => {
  it('names no sum, keeps to twelve words and has no emoji', () => {
    for (const [id, lines] of spoken)
      for (const line of lines) {
        expect(line, id).not.toMatch(/\d|\{|\p{Sc}|\p{Extended_Pictographic}/u);
        expect(line.split(/\s+/).length, line).toBeLessThanOrEqual(12);
      }
  });

  it('only ever goes somewhere the player can go', () => {
    for (const { id, place } of ERRANDS)
      expect(SEED_PLACES.find((entry) => entry.id === place)?.status, id).toBe('open');
    for (const { workplaceId } of SHIFT_OUTINGS)
      expect(WORKPLACES.find((entry) => entry.id === workplaceId)?.built, workplaceId).toBe(true);
  });

  it('writes its days with errands that exist, and shifts somebody really has', () => {
    for (const day of Object.values(WRITTEN_DAYS))
      for (const { errand } of day.errands) expect(ERRANDS.map(({ id }) => id)).toContain(errand);
    for (const { who, workplaceId } of SHIFT_OUTINGS) {
      const rota = WORKERS.find((worker) => worker.castId === who)?.rota ?? [];
      expect(rota.map((shift) => shift.workplaceId)).toContain(workplaceId);
    }
  });
});
