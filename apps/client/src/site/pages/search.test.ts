import { describe, expect, it } from 'vitest';
import { findAnswers } from './search.ts';

describe('the quick answer', () => {
  it('finds a section by its title before a mention in the text', () => {
    expect(findAnswers('rent')[0]).toMatchObject({ page: 'guide', id: 'money' });
    expect(findAnswers('how do I move')[0]).toMatchObject({ page: 'faq', id: 'controls' });
  });

  it('matches the start of a word, and every word asked', () => {
    expect(findAnswers('passw').some((a) => a.id === 'lost')).toBe(true);
    expect(findAnswers('rent zebra')).toEqual([]);
  });

  it('says nothing for nothing', () => {
    expect(findAnswers('')).toEqual([]);
    expect(findAnswers('how do i')).toEqual([]);
  });

  it('never answers with an empty line', () => {
    for (const word of ['controls', 'friends', 'account', 'chat', 'coins'])
      for (const answer of findAnswers(word)) expect(answer.line).not.toBe('');
  });
});
