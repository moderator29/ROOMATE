import { describe, expect, it } from 'vitest';
import { CloudSnow, Sun } from '../ui/icons/index.ts';
import { skyIcon } from './skyIcon.ts';

describe('skyIcon', () => {
  it('keeps the hour’s own icon on a bright day', () => {
    expect(skyIcon('afternoon', 'bright')).toBe(Sun);
  });

  it('shows the snow cloud while it snows, even on a day rolled bright', () => {
    expect(skyIcon('afternoon', 'bright', true)).toBe(CloudSnow);
    expect(skyIcon('night', 'overcast', true)).toBe(CloudSnow);
  });
});
