import { describe, expect, it } from 'vitest';
import { DAY_GRADES } from '@roomate/content';
import { gradeSound } from './dayGrade.ts';

describe('gradeSound', () => {
  it('never plays the cheerful sound over a day that went badly', () => {
    expect(gradeSound('C').id).toBe('daySoft');
    expect(gradeSound('D').id).toBe('daySoft');
    expect(gradeSound('D').rate).toBeLessThan(gradeSound('C').rate);
  });

  it('lifts with the grade on a day that went well', () => {
    expect(gradeSound('S').id).toBe('dayGood');
    expect(gradeSound('S').rate).toBeGreaterThan(gradeSound('A').rate);
    expect(gradeSound('A').rate).toBeGreaterThan(gradeSound('B').rate);
  });

  it('has a sound for every grade the day can get', () => {
    for (const band of DAY_GRADES) {
      expect(['dayGood', 'daySoft']).toContain(gradeSound(band.grade).id);
    }
  });
});
