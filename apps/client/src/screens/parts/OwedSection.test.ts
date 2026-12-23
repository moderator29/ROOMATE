/** What the Jar shows as owed: the Mend's bill, alone or beside other players' requests. */

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MEND_COPY, coins } from '@roomate/content';
import { OwedSection, type OwedSectionProps } from './OwedSection.tsx';

const quiet = (): void => undefined;
const draw = (over: Partial<OwedSectionProps>): string =>
  renderToStaticMarkup(
    createElement(OwedSection, {
      requests: null,
      mendMinor: 0,
      busyId: null,
      refusals: {},
      onPay: quiet,
      onDecline: quiet,
      ...over,
    }),
  );

describe('what he owes', () => {
  it('shows the Mend, the amount and where to pay when it is the only thing owed', () => {
    const html = draw({ mendMinor: coins(152) });
    expect(html).toContain('jar-owed');
    expect(html).toContain(MEND_COPY.deskTitle);
    expect(html).toContain('152');
    expect(html).toContain(MEND_COPY.payAtDesk);
    expect(html).not.toContain('<button');
  });

  it('is gone once it is paid', () => {
    expect(draw({})).toBe('');
    expect(draw({ requests: [] })).not.toContain('jar-mend-bill');
  });
});
