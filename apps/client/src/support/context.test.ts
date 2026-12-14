import { describe, expect, it } from 'vitest';
import { contextFrom, deviceClass } from './context.ts';

describe('deviceClass', () => {
  it('calls both landscape phones phones', () => {
    expect(deviceClass(844, 390, true)).toBe('phone');
    expect(deviceClass(780, 360, true)).toBe('phone');
  });

  it('calls a touch tablet a tablet and a mouse desktop a desktop', () => {
    expect(deviceClass(1180, 820, true)).toBe('tablet');
    expect(deviceClass(1440, 900, false)).toBe('desktop');
    expect(deviceClass(1180, 820, false)).toBe('desktop');
  });
});

describe('contextFrom', () => {
  it('carries exactly the five fields the player is shown', () => {
    const context = contextFrom({
      build: 'a1b2c3d',
      width: 844.4,
      height: 390,
      coarse: true,
      place: 'flat',
      lastAction: 'Wash up',
    });
    expect(context).toEqual({
      version: 'a1b2c3d',
      device: 'phone',
      screen: '844x390',
      place: 'flat',
      lastAction: 'Wash up',
    });
  });
});
