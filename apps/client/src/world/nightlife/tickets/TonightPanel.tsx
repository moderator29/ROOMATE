/**
 * "Tonight in Lampside": the box office, reached from the phone's Events.
 *
 * Every night still on tonight, then tomorrow's, each with its venue's
 * mark, the act, the time, the price and whether it is sold out or already
 * held; a row opens the night's sheet. Built on the v2 `Panel`, `Badge` and
 * `Button` until Lane 36's sheet parts land (they build to `tonight.ts`).
 */

import { useMemo, useState } from 'react';
import { Moon } from '../../../ui/icons/index.ts';
import { nightCopy } from '@roomate/content';
import { seedFromString } from '@roomate/sim';
import { Badge, Button, EmptyState, Panel, vars } from '../../../ui/index.ts';
import { useGameStore } from '../../../game/store.ts';
import { usePlayNet } from '../../../net/play/playStore.ts';
import { MarkSvg } from './MarkSvg.tsx';
import { NightSheet } from './NightSheet.tsx';
import { useTickets } from './ticketStore.ts';
import { tonightRows, type NightRow } from './tonight.ts';
import styles from './tonight.module.css';

/** The programme's seed: the flat's code online, as the server uses; the quarter's own alone. */
export function programmeSeed(flatCode: string | null): number {
  return seedFromString(flatCode ?? 'lampside');
}

export function TonightPanel(): React.JSX.Element {
  const clock = useGameStore((s) => s.clock);
  const flatCode = usePlayNet((s) => s.flatCode);
  const tickets = useTickets((s) => s.tickets);
  const seed = programmeSeed(flatCode);
  /* Rows change on the sim hour, not every frame. */
  const hour = Math.floor(clock.minuteOfDay / 60);
  const rows = useMemo(
    () => tonightRows({ day: clock.day, minuteOfDay: hour * 60 }, seed, tickets),
    [clock.day, hour, seed, tickets],
  );
  const [open, setOpen] = useState<NightRow | null>(null);

  return (
    <Panel title={nightCopy('tonight.title')} testId="tonight-panel">
      {rows.length === 0 ? (
        <EmptyState
          icon={<Moon size={40} strokeWidth={2} />}
          title={nightCopy('tonight.title')}
          line={nightCopy('tonight.empty')}
          testId="tonight-empty"
        />
      ) : (
        <ul className={styles.list}>
          {rows.map((row, index) => (
            <li
              key={row.event.id}
              className={styles.row}
              style={vars({ '--i': String(index) })}
              data-testid={`tonight-${row.event.id}`}
            >
              <span className={styles.mark} style={{ background: row.venue.palette.primary }}>
                <MarkSvg mark={row.venue.mark} palette={row.venue.palette} size={40} />
              </span>
              <span className={styles.facts}>
                <span className={styles.venue}>{row.venue.name}</span>
                <span className={styles.note}>
                  {row.act} · {row.time}
                </span>
                <span className={styles.tags}>
                  <Badge tone="quiet" label={nightCopy(`tonight.when.${row.when}`)}>
                    {nightCopy(`tonight.when.${row.when}`)}
                  </Badge>
                  <Badge tone="quiet" label={row.entry}>
                    {row.entry}
                  </Badge>
                  {row.held && (
                    <Badge tone="jade" label={nightCopy('tonight.held')}>
                      {nightCopy('tonight.held')}
                    </Badge>
                  )}
                  {row.soldOut && !row.held && (
                    <Badge tone="quiet" label={nightCopy('tonight.soldOut')}>
                      {nightCopy('tonight.soldOut')}
                    </Badge>
                  )}
                </span>
              </span>
              <Button
                size="s"
                variant="secondary"
                onClick={() => {
                  setOpen(row);
                }}
                testId={`tonight-open-${row.event.id}`}
              >
                {nightCopy('tonight.see')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {open !== null && (
        <NightSheet
          row={rows.find((row) => row.event.id === open.event.id) ?? open}
          seed={seed}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
    </Panel>
  );
}
