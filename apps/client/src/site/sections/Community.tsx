/**
 * Together: the social side as it is today (households, friends, chat,
 * saves that follow you), with the way to an account and the rules. No
 * counts, no quotes, no channels that do not exist.
 */

import { ChevronRight, House, MessageCircle, UserPlus, Users } from '../../ui/icons/site.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { COMMUNITY } from '../copy/sections.ts';
import { SiteLink } from '../SiteLink.tsx';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './community.module.css';

const GLYPHS = { household: House, friends: MessageCircle, saves: Users } as const;

export function Community(): React.JSX.Element {
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);
  return (
    <section id="s-community" className={shared.section} aria-labelledby="community-title">
      <div className={shared.inner}>
        <div className={styles.card}>
          <SectionHead
            id="community-title"
            number={COMMUNITY.number}
            kicker={COMMUNITY.kicker}
            title={COMMUNITY.title}
            lede={COMMUNITY.lede}
            align="centre"
          />
          <Reveal as="ul" className={styles.points}>
            {COMMUNITY.points.map((point, index) => {
              const Glyph = GLYPHS[point.id];
              return (
                <li
                  key={point.id}
                  className={styles.point}
                  style={{ '--i': index } as React.CSSProperties}
                >
                  <span className={styles.glyph} aria-hidden="true">
                    <Glyph size={20} />
                  </span>
                  <h3 className={styles.title}>{point.title}</h3>
                  <p className={styles.body}>{point.body}</p>
                </li>
              );
            })}
          </Reveal>
          <div className={styles.actions}>
            {signedIn ? null : (
              <button
                type="button"
                className={styles.invite}
                onClick={() => {
                  openCard('signup');
                }}
                data-testid="site-community-create"
              >
                <UserPlus size={18} />
                {COMMUNITY.invite}
              </button>
            )}
            <SiteLink href="/rules" className={shared.ghostKey}>
              {COMMUNITY.rules}
              <ChevronRight size={16} />
            </SiteLink>
          </div>
        </div>
      </div>
    </section>
  );
}
