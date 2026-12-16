/**
 * Six ways to spend a day: the game's pillars as a grid of cards, each with
 * its own glyph. On a mouse a soft light follows the pointer across the
 * card under it.
 */

import type { PointerEvent } from 'react';
import { Briefcase, Compass, House, Laugh, Shirt, Users } from '../../ui/icons/site.ts';
import { PILLARS } from '../copy/sections.ts';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import { StatusBadge } from './StatusBadge.tsx';
import shared from './sections.module.css';
import styles from './pillars.module.css';

const GLYPHS = {
  live: House,
  explore: Compass,
  build: Briefcase,
  express: Shirt,
  connect: Users,
  unexpected: Laugh,
} as const;

function follow(event: PointerEvent<HTMLLIElement>): void {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--x', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--y', `${event.clientY - box.top}px`);
}

export function Pillars(): React.JSX.Element {
  return (
    <section id="s-pillars" className={shared.section} aria-labelledby="pillars-title">
      <div className={shared.inner}>
        <SectionHead
          id="pillars-title"
          number={PILLARS.number}
          kicker={PILLARS.kicker}
          title={PILLARS.title}
          align="centre"
        />
        <Reveal as="ul" className={styles.grid}>
          {PILLARS.items.map((item, index) => {
            const Glyph = GLYPHS[item.id as keyof typeof GLYPHS];
            return (
              <li
                key={item.id}
                className={styles.card}
                onPointerMove={follow}
                style={{ '--i': index } as React.CSSProperties}
              >
                <span className={styles.glyph} aria-hidden="true">
                  <Glyph size={22} />
                </span>
                <h3 className={styles.title}>{item.title}</h3>
                <p className={styles.body}>{item.body}</p>
                <StatusBadge status={item.status} className={styles.badge} />
              </li>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
