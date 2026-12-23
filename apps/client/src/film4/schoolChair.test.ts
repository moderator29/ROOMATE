/** The film's chair is the chair at the long table, part for part. */

import { expect, it } from 'vitest';
import { LOFT_3B } from '@roomate/content';
import { oddChair } from '../scene/props/kinds/loft/corners.ts';
import { SCHOOL_CHAIR } from './schoolChair.ts';

it('is built part for part like the one at the long table', () => {
  const there = LOFT_3B.objects.find(({ kit }) => kit === SCHOOL_CHAIR.kit);
  if (there === undefined) throw new Error('the loft has lost its school chair');
  expect(oddChair(SCHOOL_CHAIR)).toEqual(oddChair(there));
});
