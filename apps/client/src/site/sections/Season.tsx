/**
 * The seasonal band: what the city is wearing now (`copy/season.ts`), with
 * snow drifting through it in winter. One switch changes the campaign.
 */

import { Snowflake, Sparkles, ChevronRight } from '../../ui/icons/site.ts';
import { ACTIVE_SEASON, CAMPAIGNS } from '../copy/season.ts';
import { SiteLink } from '../SiteLink.tsx';
import styles from './season.module.css';

const FLAKES = 18;

export function Season(): React.JSX.Element {
  const season = CAMPAIGNS[ACTIVE_SEASON];
  const Glyph = season.id === 'winter' ? Snowflake : Sparkles;
  return (
    <section className={styles.band} aria-labelledby="season-title" data-season={season.id}>
      {season.id === 'winter' ? (
        <span className={styles.snow} aria-hidden="true">
          {Array.from({ length: FLAKES }, (_, i) => (
            <span key={i} className={styles.flake} style={{ '--n': i } as React.CSSProperties} />
          ))}
        </span>
      ) : null}
      <div className={styles.inner}>
        <span className={styles.glyph} aria-hidden="true">
          <Glyph size={22} />
        </span>
        <div className={styles.words}>
          <p className={styles.kicker}>{season.kicker}</p>
          <h2 id="season-title" className={styles.title}>
            {season.title}
          </h2>
          <p className={styles.line}>{season.line}</p>
        </div>
        <SiteLink href={season.href} className={styles.action}>
          {season.action}
          <ChevronRight size={16} />
        </SiteLink>
      </div>
    </section>
  );
}
