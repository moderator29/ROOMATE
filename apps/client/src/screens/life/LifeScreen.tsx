/**
 * Life: what the week is doing to you, and who is helping.
 *
 * One screen with three faces, because a phone has room for one thing at a
 * time: what is catching up with you and what is on tonight when nothing is
 * happening; the Spell itself while one is running; and how it ended.
 *
 * Nothing here decides anything. Whether a night out is affordable, whether
 * an action is allowed, when a stage turns and what an ending leaves behind
 * all come back from `packages/sim/src/life`.
 *
 * A sim day is thirty-six real minutes and the clock only moves in the
 * flat, so `?clock=day:hour:minute` seeds it the way the work and recap
 * screens already do, and `?life=ill` starts an illness without waiting for
 * a week of bad decisions. Both are development only.
 */

import { useEffect, useState } from 'react';
import { NEED_KEYS, spellById, tl, type CharacterId } from '@roomate/content';
import { clockPhase, createNeeds, illnessRisk } from '@roomate/sim';
import { playMoment } from '../../audio/index.ts';
import { Button, Screen } from '../../ui/index.ts';
import { Figure } from '../lifekit/Figure.tsx';
import { LifeLayout } from '../lifekit/LifeLayout.tsx';
import { LifeSection } from '../lifekit/LifeSection.tsx';
import { HandHeart } from '../lifekit/icons.ts';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { useRouter } from '../../state/router.ts';
import { SubHeader } from '../SubHeader.tsx';
import { Coins } from '../parts/Coins.tsx';
import { NightPanel } from './NightPanel.tsx';
import { SpellCard } from './SpellCard.tsx';
import { WellPanel } from './WellPanel.tsx';
import { cleanlinessNow, fullName, useCarers, useLife, useLifeInStep } from './lifeStore.ts';
import type { SpellRefusalId } from '@roomate/sim';
import { useSavedDay } from '../lifekit/useSavedDay.ts';
import styles from './life.module.css';

const ICON = 18;

/**
 * The sentence behind each refusal. The sim gives the reason, not the words.
 *
 * `no-money` says two different things depending on what was being bought:
 * a night out that cannot be afforded is a different sentence from a remedy
 * in the middle of an illness, where there is no night to talk about.
 */
function refusalLine(reason: SpellRefusalId, buying: 'night' | 'action'): string {
  switch (reason) {
    case 'no-money':
      return buying === 'night' ? tl('life.no.money') : tl('life.no.coins');
    case 'busy':
      return tl('life.no.busy');
    case 'wrong-stage':
      return tl('life.no.stage');
    case 'already-done':
      return tl('life.no.done');
    case 'not-yours':
      return tl('life.no.who');
    case 'not-drawn':
    case 'finished':
    case 'unknown':
      return tl('life.failed');
  }
}

/** The development stand-ins for a clock that only moves inside the flat. */
function useLifeHarness(): void {
  const fallIll = useLife((s) => s.fallIll);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const query = new URLSearchParams(window.location.search);

    const clock = query.get('clock');
    if (clock !== null) {
      const [day, hour, minute] = clock.split(':').map((part) => Number.parseInt(part, 10));
      if (
        day !== undefined &&
        hour !== undefined &&
        Number.isFinite(day) &&
        Number.isFinite(hour)
      ) {
        const next = {
          day,
          minuteOfDay: hour * 60 + (minute !== undefined && Number.isFinite(minute) ? minute : 0),
        };
        useGameStore.getState().patch({ clock: next, phase: clockPhase(next) });
      }
    }

    // A raccoon who has been living badly, for photographing the warning.
    if (query.get('life') === 'risk') {
      useGameStore.getState().patch({ needs: createNeeds({ hunger: 2, hygiene: 4, energy: 8 }) });
    }

    if (query.get('life') === 'ill') fallIll();
  }, [fallIll]);
}

export function LifeScreen(): React.JSX.Element {
  useSavedDay();
  useLifeHarness();
  useLifeInStep();

  const back = useRouter((s) => s.back);
  const clock = useGameStore((s) => s.clock);
  const needs = useGameStore((s) => s.needs);
  const purseMinor = useProfile((s) => s.coinsMinor);

  const spell = useLife((s) => s.spell);
  const ending = useLife((s) => s.ending);
  const guests = useLife((s) => s.guests);
  const setGuests = useLife((s) => s.setGuests);
  const goOut = useLife((s) => s.goOut);
  const act = useLife((s) => s.act);
  const clearEnding = useLife((s) => s.clearEnding);

  const patch = useGameStore((s) => s.patch);

  /*
   * The flat's meters are all zero until the flat has run, which is the
   * store's opening value and not a starving raccoon. Read as risk it would
   * tell a player who has just arrived that they are about to go down with
   * something, under a panel saying nothing is wrong with them. The needs
   * model's own opening figures are written in once instead, the way the
   * Larder already does it.
   */
  useEffect(() => {
    /*
     * Read live rather than from the render that scheduled this: two
     * effects in one commit both see the needs as they were before either
     * ran, and this one would then write the opening figures over whatever
     * the other had just put there.
     */
    const live = useGameStore.getState().needs;
    if (NEED_KEYS.every((key) => live[key] === 0)) patch({ needs: createNeeds() });
  }, [needs, patch]);

  const carers = useCarers();
  const [carer, setCarer] = useState<CharacterId>(carers[0] ?? 'boss');
  const [refusal, setRefusal] = useState<string | null>(null);

  const def = spell === null ? undefined : spellById(spell.defId);
  const { risk, causes } = illnessRisk(needs, cleanlinessNow());

  const endingDef = ending === null ? undefined : spellById(ending.defId);

  return (
    <Screen
      wide
      header={
        <SubHeader
          title={tl('life.title')}
          /* Called, not handed over: passed straight to the button, the
             click event arrived as the fallback route and the address bar
             read `#[object Object]`. */
          onBack={() => {
            back();
          }}
        />
      }
      testId="life-screen"
    >
      <LifeLayout
        summary={
          <>
            <Figure
              label={tl('life.summary.label')}
              value={
                <span className={styles.state}>
                  {spell === null ? tl('life.well.title') : tl('life.summary.ill')}
                </span>
              }
              notes={spell === null ? [tl('life.well.line')] : []}
              testId="life-summary"
            />
            <WellPanel risk={risk} causes={causes} />
          </>
        }
      >
        {ending !== null && endingDef !== undefined ? (
          <LifeSection title={tl('life.ending.heading')} testId="life-ending">
            <h2 className={styles.name}>{ending.outcome.name}</h2>
            <p className={styles.line}>{ending.outcome.line}</p>
            {ending.coveredMinor <= 0 ? null : (
              <p className={styles.quiet} data-testid="life-ending-covered">
                <HandHeart size={ICON} />
                {tl('life.ending.covered')}
                <Coins amountMinor={ending.coveredMinor} size="small" exact />
              </p>
            )}
            {Object.keys(ending.outcome.bondByWho).length === 0 ? null : (
              <p className={styles.quiet} data-testid="life-ending-stuck">
                <HandHeart size={ICON} />
                {tl('life.ending.stuck', {
                  names: Object.keys(ending.outcome.bondByWho).map(fullName).join(' · '),
                })}
              </p>
            )}
            <Button
              block
              onClick={() => {
                clearEnding();
              }}
              testId="life-ending-done"
            >
              {tl('life.ending.done')}
            </Button>
          </LifeSection>
        ) : null}

        {spell !== null && def !== undefined ? (
          <SpellCard
            def={def}
            carers={carers}
            spell={spell}
            clock={clock}
            carer={carer}
            onCarer={setCarer}
            onAct={(actionId, by) => {
              const done = act(actionId, by);
              setRefusal(done.ok ? null : refusalLine(done.reason, 'action'));
            }}
            refusal={refusal}
          />
        ) : (
          <>
            <NightPanel
              carers={carers}
              guests={guests}
              onGuests={setGuests}
              purseMinor={purseMinor}
              refusal={refusal}
              onGo={() => {
                const done = goOut();
                /* The till, because the round was really bought: the panel
                   above has already shown every line of what it cost. */
                if (done.ok) playMoment('round-bought');
                setRefusal(done.ok ? null : refusalLine(done.reason, 'night'));
              }}
            />
          </>
        )}
      </LifeLayout>
    </Screen>
  );
}
