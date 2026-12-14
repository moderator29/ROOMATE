import { describe, expect, it } from 'vitest';
import { t } from '@roomate/content';
import { staffRefusal } from './staff.ts';

describe('staffRefusal', () => {
  it('names each refusal the staff functions raise', () => {
    expect(staffRefusal({ code: '42501', message: 'not allowed' }).message).toBe(
      t('admin.error.denied'),
    );
    expect(staffRefusal({ code: 'P0001', message: 'last super admin' }).message).toBe(
      t('admin.error.last'),
    );
    expect(staffRefusal({ code: '22023', message: 'nothing to change' }).message).toBe(
      t('admin.error.nothing'),
    );
    expect(staffRefusal({ code: '22023', message: 'reason length' }).message).toBe(
      t('admin.error.invalid'),
    );
    expect(staffRefusal({ code: 'P0002', message: 'no such ticket' }).message).toBe(
      t('admin.error.missing'),
    );
  });

  it('offers a retry only where trying again could work', () => {
    expect(staffRefusal({ code: '42501' }).retryable).toBe(false);
    expect(staffRefusal({ message: 'NetworkError when attempting to fetch' }).retryable).toBe(true);
    expect(staffRefusal({ code: 'XX000' })).toEqual({
      message: t('admin.error.generic'),
      retryable: true,
    });
  });
});
