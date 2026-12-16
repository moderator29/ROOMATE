import { describe, expect, it } from 'vitest';
import { isTyping } from './typing.ts';

describe('isTyping', () => {
  it('claims the keys inside a text field, an area, a picker and editable text', () => {
    expect(isTyping({ tagName: 'INPUT' })).toBe(true);
    expect(isTyping({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTyping({ tagName: 'select' })).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  });

  it('leaves the keys to the game everywhere else', () => {
    expect(isTyping({ tagName: 'BUTTON', isContentEditable: false })).toBe(false);
    expect(isTyping({ tagName: 'BODY' })).toBe(false);
    expect(isTyping({})).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});
