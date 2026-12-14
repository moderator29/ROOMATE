import { beforeEach, describe, expect, it } from 'vitest';
import { NOTICE_LIMIT, useNotices } from './notices.ts';

beforeEach(() => {
  useNotices.getState().reset();
});

describe('the notice history', () => {
  it('keeps the newest first and counts what was not seen', () => {
    useNotices.getState().add('message', 'Bo: hi', 1);
    useNotices.getState().add('streak', 'Rest day used.', 2);
    const { items, unseen } = useNotices.getState();
    expect(items.map((item) => item.text)).toEqual(['Rest day used.', 'Bo: hi']);
    expect(unseen).toBe(2);
    useNotices.getState().markSeen();
    expect(useNotices.getState().unseen).toBe(0);
  });

  it('keeps only the newest few', () => {
    for (let at = 0; at < NOTICE_LIMIT + 5; at += 1) {
      useNotices.getState().add('message', String(at), at);
    }
    const { items } = useNotices.getState();
    expect(items).toHaveLength(NOTICE_LIMIT);
    expect(items[0]?.text).toBe(String(NOTICE_LIMIT + 4));
  });
});
