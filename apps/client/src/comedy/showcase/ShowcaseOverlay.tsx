/**
 * A showcase's screen side: the HUD steps back for the scene, the
 * five answers come in from the right edge at the catch (the comedy layer's
 * own `ChoiceSheet`), and at the end the screen dips and the player is
 * handed back their raccoon where the thief ended, with the chips the
 * answer earned.
 */

import { useEffect, useState } from 'react';
import { KITCHEN_3AM_HANDBACK, type InteriorDef } from '@roomate/content';
import { useHudHidden } from '../../hud/hudHidden.ts';
import { useComedyView } from '../useComedyView.ts';
import { handbackPoint } from './ShowcaseStage.tsx';
import { useShowcase } from './useShowcase.ts';
import styles from './Showcase.module.css';

export function ShowcaseOverlay({ room }: { readonly room: InteriorDef }): React.JSX.Element {
  const run = useShowcase((s) => s.run);
  const phase = useShowcase((s) => s.phase);
  const [dipped, setDipped] = useState(false);

  /* The HUD steps back while the scene plays, and comes back as it was. */
  useEffect(() => {
    if (run === null) return;
    const before = useHudHidden.getState().hidden;
    useHudHidden.setState({ hidden: true });
    return () => {
      useHudHidden.setState({ hidden: before });
    };
  }, [run]);

  /* Frozen on the catch: the five answers. */
  useEffect(() => {
    if (run === null || phase !== 'choosing') return;
    useComedyView.getState().set({
      choice: {
        runId: run.runId,
        title: run.title,
        options: run.options,
        /* The first question of his life here has no clock on it. */
        ...(run.play.kind === 'breakfast' ? { patient: true } : {}),
      },
    });
  }, [run, phase]);

  /* The ending is over: dip, put the player back, rise. */
  useEffect(() => {
    if (phase !== 'handback') return;
    const half = (KITCHEN_3AM_HANDBACK * 1000) / 2;
    setDipped(true);
    const swap = window.setTimeout(() => {
      const show = useShowcase.getState();
      const at = handbackPoint(room);
      const chips = show.chips;
      show.close(at ?? [9.3, 2.4]);
      const view = useComedyView.getState();
      for (const { who, chip } of chips) view.addChip(who, chip);
      /* The flat is put back in the frame after this one: it rises on a whole room, not on the work. */
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setDipped(false);
        });
      });
    }, half);
    return () => {
      window.clearTimeout(swap);
    };
  }, [phase, room]);

  return (
    <>
      <div className={styles.bars} {...(run === null ? {} : { 'data-on': '' })} aria-hidden>
        <div className={`${styles.bar} ${styles.top}`} />
        <div className={`${styles.bar} ${styles.bottom}`} />
      </div>
      <div
        className={styles.dip}
        {...(dipped ? { 'data-on': '' } : {})}
        data-testid="showcase-dip"
        aria-hidden
      />
      {run === null ? null : <span data-testid="showcase-on" data-phase={phase} hidden />}
    </>
  );
}
