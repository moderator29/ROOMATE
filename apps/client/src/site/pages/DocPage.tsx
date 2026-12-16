/**
 * A reading page: How to Play, the FAQ, the Community Rules, the Privacy
 * Policy and the Terms of Service share one layout. A scene header from
 * the game with the title and the last-updated line, a contents rail that
 * follows you down the page, the sections, and the way on.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { ArrowRight } from '../../ui/icons/site.ts';
import { Crown } from '../brand/Crown.tsx';
import { DOC_TEXT, DOCS, type DocSection } from '../copy/docs.ts';
import { FAQ } from '../copy/faq.ts';
import { Footer } from '../landing/Footer.tsx';
import { Nav } from '../landing/Nav.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import type { SitePage } from '../siteRoute.ts';
import { DocBody } from './DocBody.tsx';
import { FaqBody } from './FaqBody.tsx';
import { FAQ_PAGE, RELATED } from './pageMeta.ts';
import styles from './docPage.module.css';

export interface DocPageProps {
  readonly page: SitePage;
}

interface Head {
  readonly kicker: string;
  readonly title: string;
  readonly intro: string;
  readonly updated: string;
  readonly updatedIso: string;
  readonly draft: boolean;
  readonly toc: readonly { readonly id: string; readonly title: string }[];
}

function headFor(page: SitePage): Head {
  if (page === 'faq') {
    return { ...FAQ_PAGE, draft: false, toc: FAQ.map((g) => ({ id: g.id, title: g.title })) };
  }
  const doc = DOCS[page];
  return { ...doc, toc: doc.sections.map((s: DocSection) => ({ id: s.id, title: s.title })) };
}

/** Which section is under the reader's eye, for the contents rail. */
function useReading(ids: readonly string[]): string | undefined {
  const [current, setCurrent] = useState<string | undefined>(ids[0]);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting);
        const top = seen.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top !== undefined) setCurrent(top.target.id);
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    for (const id of ids) {
      const node = document.getElementById(id);
      if (node !== null) watch.observe(node);
    }
    return () => {
      watch.disconnect();
    };
  }, [ids]);
  return current;
}

function jumpTo(id: string): void {
  const node = document.getElementById(id);
  if (node === null) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  node.focus({ preventScroll: true });
}

export function DocPage({ page }: DocPageProps): React.JSX.Element {
  const head = headFor(page);
  const current = useReading(head.toc.map((t) => t.id));
  return (
    <>
      <Nav current={page} />
      <main id="main" tabIndex={-1} className={styles.page} data-testid={`site-page-${page}`}>
        <header className={styles.scene}>
          <img className={styles.sceneImage} src="/media/hero-still.webp" alt="" />
          <span className={styles.sceneShade} aria-hidden="true" />
          <Crown size={180} className={styles.watermark} />
          <div className={styles.sceneWords}>
            <p className={styles.kicker}>{head.kicker}</p>
            <h1 className={styles.title}>{head.title}</h1>
            <p className={styles.intro}>{head.intro}</p>
            <p className={styles.updated}>
              {DOC_TEXT.updated} <time dateTime={head.updatedIso}>{head.updated}</time>
            </p>
          </div>
        </header>

        <div className={styles.layout}>
          <nav className={styles.toc} aria-label={DOC_TEXT.contents}>
            <p className={styles.tocTitle}>{DOC_TEXT.contents}</p>
            <ol className={styles.tocList}>
              {head.toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={cx(styles.tocLink, current === item.id && styles.tocOn)}
                    aria-current={current === item.id ? 'location' : undefined}
                    onClick={(event) => {
                      /* No hash in the address: on this site a hash means the game. */
                      event.preventDefault();
                      jumpTo(item.id);
                    }}
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className={styles.body}>
            {head.draft ? (
              <aside className={styles.draft}>
                <strong>{DOC_TEXT.draftTitle}</strong>
                <p>{DOC_TEXT.draftLine}</p>
              </aside>
            ) : null}
            {page === 'faq' ? <FaqBody /> : <DocBody doc={DOCS[page]} />}

            <footer className={styles.next}>
              <p className={styles.nextTitle}>{DOC_TEXT.related}</p>
              <div className={styles.nextLinks}>
                {RELATED.filter((link) => link.page !== page).map((link) => (
                  <SiteLink key={link.page} href={`/${link.page}`} className={styles.nextLink}>
                    {link.label}
                    <ArrowRight size={16} />
                  </SiteLink>
                ))}
              </div>
              <PlayKey label={DOC_TEXT.play} size="compact" testId={`site-page-play-${page}`} />
            </footer>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
