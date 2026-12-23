import { beforeEach, describe, expect, it } from 'vitest';
import { useGiftPress, type GiftPress } from './giftPress.ts';

/** `transferRequestIdSchema` on the server's side of the wire. */
const REQUEST_ID = /^[A-Za-z0-9-]{6,40}$/;

let sent: GiftPress[] = [];
const room = (press: GiftPress): void => {
  sent.push(press);
};

beforeEach(() => {
  sent = [];
  useGiftPress.setState({ waiting: null, sender: null });
});

describe('a gift, pressed once', () => {
  it('carries an id the server will take', () => {
    useGiftPress.getState().setSender(room);
    useGiftPress.getState().press('sess-bo', 'brew');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: 'sess-bo', giftId: 'brew' });
    expect(sent[0]?.requestId).toMatch(REQUEST_ID);
  });

  it('sends the same id when the answer is lost and the press is tried again', () => {
    useGiftPress.getState().setSender(room);
    const id = useGiftPress.getState().press('sess-bo', 'brew');
    useGiftPress.getState().retry();
    expect(sent.map((press) => press.requestId)).toEqual([id, id]);
  });

  it('sends the same id by itself once it is back, in a new room too', () => {
    useGiftPress.getState().setSender(room);
    const id = useGiftPress.getState().press('sess-bo', 'brew');
    useGiftPress.getState().setSender(null);
    const elsewhere: GiftPress[] = [];
    useGiftPress.getState().setSender((press) => {
      elsewhere.push(press);
    });
    expect(elsewhere).toEqual([{ to: 'sess-bo', giftId: 'brew', requestId: id }]);
    expect(sent).toHaveLength(1);
  });

  it('is one at a time, and a new press after the answer is a new id', () => {
    useGiftPress.getState().setSender(room);
    const first = useGiftPress.getState().press('sess-bo', 'brew');
    expect(useGiftPress.getState().press('sess-bo', 'brew')).toBeNull();
    useGiftPress.getState().answered();
    const second = useGiftPress.getState().press('sess-bo', 'brew');
    expect(second).not.toBeNull();
    expect(second).not.toBe(first);
    expect(sent.map((press) => press.requestId)).toEqual([first, second]);
  });

  it('sends nothing after it is answered, however often the line comes and goes', () => {
    useGiftPress.getState().setSender(room);
    useGiftPress.getState().press('sess-bo', 'brew');
    useGiftPress.getState().answered();
    useGiftPress.getState().setSender(null);
    useGiftPress.getState().setSender(room);
    expect(sent).toHaveLength(1);
  });

  it('goes nowhere with no room to give it in', () => {
    expect(useGiftPress.getState().press('sess-bo', 'brew')).toBeNull();
    expect(useGiftPress.getState().waiting).toBeNull();
  });
});
