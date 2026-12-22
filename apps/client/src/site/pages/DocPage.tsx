/**
 * A reading page: How to Play, the FAQ, the Collections, the Community
 * Rules, the Privacy Policy and the Terms of Service share one layout. A
 * title as wide as the screen on the light of its own hour, a question box
 * that answers as you type, contents that follow you down the page (a strip
 * that opens on a phone), and the text itself, set to be read.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import {
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Coins,
  Gamepad2,
  House,
} from '../../ui/icons/site.ts';
import { DOC_TEXT, DOCS, type DocSection } from '../copy/docs.ts';
import { COLLECTION_IDS, COLLECTIONS_PAGE, COLLECTIONS_TEXT } from '../copy/collections.ts';
import { FAQ } from '../copy/faq.ts';
import { HELP } from '../copy/help.ts';
import { Footer } from '../landing/Footer.tsx';
import { Nav } from '../landing/Nav.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink } from '../SiteLink.tsx';
import type { SitePage } from '../siteRoute.ts';
import { CollectionsBody } from './CollectionsBody.tsx';
import { DocBody } from './DocBody.tsx';
import { FaqBody } from './FaqBody.tsx';
import { takeArrival, jumpTo } from './arrival.ts';
import { AskBox } from './AskBox.tsx';
import { FAQ_PAGE, PAGE_HOUR, RELATED } from './pageMeta.ts';
import sections from '../sections/sections.module.css';
import styles from './docPage.module.css';

const QUICK_ICONS = { house: House, coins: Coins, pad: Gamepad2, help: CircleHelp } as const;

export interface DocPageProps {
  readonly page: SitePage;
}

interface Head {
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
  if (page === 'collections') {
    return {
      ...COLLECTIONS_PAGE,
      draft: false,
      toc: COLLECTION_IDS.map((id) => ({ id, title: COLLECTIONS_TEXT.sections[id].title })),
    };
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

/** A link such as `/collections#places` opens the page at that section. */
function useArrival(): void {
  const first = useRef(true);
  useEffect(() => {
    if (!first.current) return;
    first.current = false;
    const target = takeArrival();
    /* A single question of the FAQ is a place to arrive at too. */
    if (target !== '' && document.getElementById(target) !== null)
      window.requestAnimationFrame(() => {
        jumpTo(target);
      });
  }, []);
}

export function DocPage({ page }: DocPageProps): React.JSX.Element {
  const head = useMemo(() => headFor(page), [page]);
  const ids = useMemo(() => head.toc.map((t) => t.id), [head]);
  const current = useReading(ids);
  useArrival();
  const [open, setOpen] = useState(false);
  const pages = useRef<HTMLElement>(null);
  /* On a phone the row runs off the side: start it with this page in view. */
  useEffect(() => {
    const row = pages.current;
    const here = row?.querySelector('[aria-current]');
    if (row !== null && here instanceof HTMLElement)
      row.scrollLeft = here.offsetLeft - row.clientWidth / 3;
  }, [page]);
  return (
    <>
      <Nav current={page} />
      <main id="main" tabIndex={-1} className={styles.page} data-testid={`site-page-${page}`}>
        <header className={cx(styles.top, sections[PAGE_HOUR[page]])}>
          <nav ref={pages} className={styles.pages} aria-label={HELP.sections}>
            {RELATED.map((link) => (
              <SiteLink
                key={link.page}
                href={`/${link.page}`}
                ariaCurrent={link.page === page ? 'page' : undefined}
              >
                {link.label}
              </SiteLink>
            ))}
          </nav>
          <h1>{head.title}</h1>
          <div className={styles.under}>
            <div>
              <p className={styles.intro}>{head.intro}</p>
              <p className={styles.updated}>
                {DOC_TEXT.updated} <time dateTime={head.updatedIso}>{head.updated}</time>
              </p>
            </div>
            <AskBox page={page} />
          </div>
          {page === 'guide' ? (
            <div className={styles.quick}>
              <h2>{HELP.start}</h2>
              <ul>
                {HELP.quick.map((one) => {
                  const Icon = QUICK_ICONS[one.icon];
                  return (
                    <li key={one.to}>
                      <button
                        type="button"
                        className={styles.quickKey}
                        onClick={() => {
                          jumpTo(one.to);
                        }}
                      >
                        <Icon size={28} />
                        {one.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </header>

        <div className={styles.layout}>
          <nav className={styles.toc} aria-label={DOC_TEXT.contents}>
            <button
              type="button"
              className={styles.tocKey}
              aria-expanded={open}
              onClick={() => {
                setOpen(!open);
              }}
            >
              {head.toc.find((item) => item.id === current)?.title ?? DOC_TEXT.contents}
              <ChevronDown size={20} />
            </button>
            <ol className={cx(open && styles.tocOpen)}>
              {head.toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={cx(current === item.id && styles.tocOn)}
                    aria-current={current === item.id ? 'location' : undefined}
                    onClick={(event) => {
                      /* No hash in the address: on this site a hash means the game. */
                      event.preventDefault();
                      setOpen(false);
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
            {page === 'faq' ? (
              <FaqBody />
            ) : page === 'collections' ? (
              <CollectionsBody />
            ) : (
              <DocBody page={page} doc={DOCS[page]} />
            )}

            <footer className={styles.next}>
              <h2>{DOC_TEXT.related}</h2>
              <div className={styles.nextLinks}>
                {RELATED.filter((link) => link.page !== page).map((link) => (
                  <SiteLink key={link.page} href={`/${link.page}`}>
                    {link.label}
                    <ChevronRight size={22} />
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
