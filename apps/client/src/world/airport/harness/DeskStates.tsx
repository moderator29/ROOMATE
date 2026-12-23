/**
 * The check-in desk's sheet in one state, over the harness's hall, at a
 * fixed sim minute: `?desk=empty` (01:00, nothing checking in) or
 * `?desk=failed` (the Jar's refusal kept on the sheet with its retry). The
 * running game shows the flight list, fare, seat map and pass; these two
 * are hard to reach on purpose, so they are proved here. Developer tool.
 */

import { AIRPORT_FLIGHT_COPY } from '@roomate/content';
import { Sheet } from '../../../ui/index.ts';
import { BookingBody } from '../desk/BookingBody.tsx';

export type DeskState = 'empty' | 'failed';

/** 01:00 has nothing checking in; 13:00 has the afternoon flights. */
const NOW: Readonly<Record<DeskState, number>> = { empty: 60, failed: 13 * 60 };

export function DeskStates({ state }: { readonly state: DeskState }): React.JSX.Element {
  return (
    <Sheet open title={AIRPORT_FLIGHT_COPY.deskTitle} onClose={() => undefined} testId="air-desk">
      <BookingBody
        now={NOW[state]}
        ticket={null}
        missed={null}
        onMove={() => ({ ok: false, line: AIRPORT_FLIGHT_COPY.moveRefusal['not-missed'] })}
        coinsMinor={130_000}
        onBuy={() => ({ ok: false, line: AIRPORT_FLIGHT_COPY.refusal['seat-taken'] })}
        onDropBag={() => undefined}
      />
    </Sheet>
  );
}
