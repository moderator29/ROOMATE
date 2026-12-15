/**
 * Players: a search by name or handle (logged by the server), a player's
 * public card, their ledger for a role that may read the economy, and
 * "Give a role" for a role that manages staff.
 */

import { useState } from 'react';
import { Search, UserRound } from '../../ui/icons/index.ts';
import { SUPPORT_LIMITS, formatCoinsFull, t } from '@roomate/content';
import { Button, EmptyState, Field, Panel } from '../../ui/index.ts';
import type { Result } from '../../lib/economy.ts';
import { fetchPlayerLedger, findPlayers, type FoundPlayer, type StaffMe } from '../../lib/staff.ts';
import { onDay, when } from '../../support/when.ts';
import { GrantRole } from './GrantRole.tsx';
import { LoadView } from './LoadView.tsx';
import { useLoad, type Load } from './useLoad.ts';
import styles from './admin.module.css';

function nameOf(player: FoundPlayer): string {
  if (player.displayName !== '') return player.displayName;
  return player.handle ?? t('admin.staff.unnamed');
}

export function PlayersTab({ me }: { readonly me: StaffMe }): React.JSX.Element {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Load<readonly FoundPlayer[]> | null>(null);
  const [picked, setPicked] = useState<FoundPlayer | null>(null);
  const ready = query.trim().length >= SUPPORT_LIMITS.queryMin;

  const search = (): void => {
    if (!ready) return;
    setResults({ status: 'loading' });
    setPicked(null);
    void findPlayers(query).then((found: Result<readonly FoundPlayer[]>) => {
      setResults(
        found.ok
          ? { status: 'ready', value: found.value, refreshing: false }
          : { status: 'failed', refusal: found.refusal },
      );
    });
  };

  return (
    <div className={styles.columns} data-testid="admin-players">
      <Panel title={t('admin.players.label')}>
        <form
          className={styles.searchRow}
          onSubmit={(event) => {
            event.preventDefault();
            search();
          }}
        >
          <Field
            label={t('admin.players.label')}
            value={query}
            onChange={setQuery}
            placeholder={t('admin.players.placeholder')}
            hint={t('admin.players.hint')}
            maxLength={SUPPORT_LIMITS.queryMax}
            testId="admin-players-query"
          />
          <Button
            type="submit"
            variant="secondary"
            icon={<Search size={18} strokeWidth={2.4} />}
            disabled={!ready}
            testId="admin-players-search"
          >
            {t('admin.players.search')}
          </Button>
        </form>
        {results === null ? null : (
          <LoadView load={results} reload={search}>
            {(players) =>
              players.length === 0 ? (
                <p className={styles.meta} data-testid="admin-players-none">
                  {t('admin.players.none')}
                </p>
              ) : (
                <ul className={styles.list}>
                  {players.map((player) => (
                    <li key={player.id}>
                      <button
                        type="button"
                        className={styles.rowButton}
                        aria-pressed={picked?.id === player.id}
                        onClick={() => {
                          setPicked(player);
                        }}
                        data-testid={`admin-player-${player.id}`}
                      >
                        <span className={styles.rowMain}>
                          <span className={styles.rowTitle}>{nameOf(player)}</span>
                          <span className={styles.rowMeta}>
                            {player.handle === null ? '' : `@${player.handle} · `}
                            {t('admin.players.joined', { date: onDay(player.createdAt) })}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )
            }
          </LoadView>
        )}
      </Panel>

      {picked === null ? (
        <EmptyState
          icon={<UserRound size={40} strokeWidth={2} />}
          title={t('admin.players.label')}
          line={t('admin.players.hint')}
        />
      ) : (
        <Panel title={nameOf(picked)} testId="admin-player-card">
          <p className={styles.meta}>
            {picked.handle === null ? '' : `@${picked.handle} · `}
            {t('admin.players.joined', { date: onDay(picked.createdAt) })}
          </p>
          {me.can['staff.manage'] ? (
            <GrantRole me={me} userId={picked.id} name={nameOf(picked)} />
          ) : null}
          {me.can['economy.read'] ? <PlayerLedger playerId={picked.id} /> : null}
        </Panel>
      )}
    </div>
  );
}

function PlayerLedger({ playerId }: { readonly playerId: string }): React.JSX.Element {
  const { load, reload } = useLoad(() => fetchPlayerLedger(playerId), `ledger:${playerId}`);
  return (
    <section className={styles.section}>
      <h3 className={styles.subhead}>{t('admin.players.ledger')}</h3>
      <LoadView load={load} reload={reload}>
        {(moves) =>
          moves.length === 0 ? (
            <p className={styles.meta}>{t('admin.players.ledger.none')}</p>
          ) : (
            <ul className={styles.list} data-testid="admin-player-ledger">
              {moves.map((move) => (
                <li key={move.id} className={styles.line}>
                  <span>{move.reason}</span>
                  <span className={styles.meta}>{when(move.at)}</span>
                  <span className={styles.amount}>
                    {move.amountMinor > 0 ? '+' : ''}
                    {formatCoinsFull(move.amountMinor)}
                  </span>
                </li>
              ))}
            </ul>
          )
        }
      </LoadView>
    </section>
  );
}
