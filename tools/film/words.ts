/**
 * Everything written over a film, in the game's own type and colours, drawn
 * as clear pictures the join lays on top: a word can be changed without
 * filming anything again. No 3D is drawn here, so it needs no render lock.
 *
 * Captions stand well above the bottom edge: an eighth of the frame up in
 * the wide film, a quarter up in the upright one, where a phone's own
 * buttons lie over the picture. `high` puts one in the top third.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';
import { CHARACTERS } from '../../packages/content/src/index.ts';
import type { Title } from './edit.ts';
import { FPS, type Caption } from './shot.ts';
import type { Size } from './studio.ts';

const PUBLIC = resolve('apps/client/public');
const INK = '#0f1012';
const CREAM = '#f2f0eb';
const GOLD = '#f5b427';

const escaped = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A speaker as the roster has him: "The Boss" is "Boss", on his own colour. */
function speaker(who: string): { name: string; colour: string; ink: string } {
  const found = CHARACTERS.find((c) => c.id === who);
  if (found === undefined) throw new Error(`Nobody is called ${who}`);
  const n = Number.parseInt(found.accentColour.slice(1), 16);
  const light = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return {
    name: found.name.replace(/^The /, ''),
    colour: found.accentColour,
    ink: light > 120 ? INK : CREAM,
  };
}

/** One unit is a 720th of the wide film's height; the upright film's type is larger for a phone. */
function sheet(size: Size): string {
  const upright = size.height > size.width;
  const u = upright ? size.width / 480 : size.height / 720;
  const font = readFileSync(join(PUBLIC, 'fonts/mona-sans-latin.woff2')).toString('base64');
  return `
@font-face{font-family:'Mona Sans';font-weight:200 900;font-stretch:75% 125%;src:url(data:font/woff2;base64,${font}) format('woff2')}
*{margin:0;box-sizing:border-box}
html,body{width:100%;height:100%;background:transparent;overflow:hidden}
body{--u:${String(u)}px;font-family:'Mona Sans',sans-serif;color:${CREAM};-webkit-font-smoothing:antialiased}
.caption{position:absolute;left:50%;transform:translateX(-50%);${upright ? 'bottom:25%' : 'bottom:12.5%'};
  display:flex;align-items:center;gap:calc(var(--u)*11);width:max-content;max-width:${upright ? '84%' : '62%'};
  padding:calc(var(--u)*8) calc(var(--u)*17) calc(var(--u)*8) calc(var(--u)*9);border-radius:calc(var(--u)*14);background:rgb(15 16 18/78%)}
.caption.high{bottom:auto;top:${upright ? '16%' : '11%'}}
.caption.told{padding-left:calc(var(--u)*17)}
.who{flex:none;padding:calc(var(--u)*4) calc(var(--u)*10);border-radius:calc(var(--u)*8);font-weight:750;font-size:calc(var(--u)*17);line-height:1.2}
.said{font-weight:640;font-size:calc(var(--u)*27);line-height:1.22;text-wrap:balance}
.place{position:absolute;left:calc(var(--u)*${upright ? '24' : '44'});bottom:${upright ? '34%' : '28%'};max-width:${upright ? '88%' : '56%'};
  padding:calc(var(--u)*15) calc(var(--u)*24) calc(var(--u)*17) calc(var(--u)*20);border-radius:calc(var(--u)*16);background:rgb(15 16 18/78%)}
.place.high{bottom:auto;top:${upright ? '14%' : '9%'}}
.rule{display:block;width:calc(var(--u)*50);height:calc(var(--u)*4);margin-bottom:calc(var(--u)*10);border-radius:9px;background:${GOLD}}
.big{font-weight:780;font-size:calc(var(--u)*46);line-height:1.05;letter-spacing:-.01em}
.small{margin-top:calc(var(--u)*5);font-weight:600;font-size:calc(var(--u)*36);line-height:1.12;color:#d5d8df}
.name{display:flex;align-items:stretch;gap:calc(var(--u)*14)}
.bar{width:calc(var(--u)*7);border-radius:9px}
.line{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:0 9%}
.line.high{place-items:start center;top:${upright ? '15%' : '9%'}}
.line.low{place-items:end center;bottom:${upright ? '27%' : '13%'}}
.line p{font-weight:780;font-size:calc(var(--u)*${upright ? '50' : '64'});line-height:1.06;letter-spacing:-.02em;text-wrap:balance;text-shadow:0 calc(var(--u)*2) calc(var(--u)*5) rgb(0 0 0/45%),0 0 calc(var(--u)*34) rgb(0 0 0/70%)}
.card{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,#1b2142 0%,#0b0d1c 72%)}
.mark{position:absolute;left:50%;width:calc(var(--u)*${upright ? '356' : '440'});aspect-ratio:584/213.06;top:${upright ? '37%' : '31%'};transform:translateX(-50%)}
.mark img{display:block;width:100%}
.under{position:absolute;left:0;right:0;top:${upright ? '55%' : '62%'};text-align:center;font-weight:640;font-size:calc(var(--u)*${upright ? '24' : '30'});padding:0 8%;text-wrap:balance}
.under i{display:block;width:calc(var(--u)*96);height:calc(var(--u)*4);margin:calc(var(--u)*18) auto 0;border-radius:9px;background:${GOLD};transform-origin:50% 50%}
.crumb{position:absolute;left:0;top:0;width:calc(var(--u)*24);height:calc(var(--u)*19)}`;
}

function captionHtml(caption: Caption): string {
  const high = caption.high === true ? ' high' : '';
  const text = `<span class="said">${escaped(caption.text)}</span>`;
  if (caption.who === undefined) return `<div class="caption told${high}">${text}</div>`;
  const { name, colour, ink } = speaker(caption.who);
  return `<div class="caption${high}"><span class="who" style="background:${colour};color:${ink}">${escaped(name)}</span>${text}</div>`;
}

function titleHtml(title: Title): string {
  const small = title.under === undefined ? '' : `<p class="small">${escaped(title.under)}</p>`;
  const big = `<p class="big">${escaped(title.text)}</p>`;
  if (title.kind === 'line')
    return `<div class="line ${title.at ?? ''}"><p>${escaped(title.text)}</p></div>`;
  const high = title.at === 'high' ? ' high' : '';
  if (title.kind === 'place')
    return `<div class="place${high}"><span class="rule"></span>${big}${small}</div>`;
  const colour = title.who === undefined ? GOLD : speaker(title.who).colour;
  return `<div class="place name${high}"><span class="bar" style="background:${colour}"></span><div>${big}${small}</div></div>`;
}

const clamp = (k: number): number => Math.min(1, Math.max(0, k));
const ease = (k: number): number => 1 - (1 - clamp(k)) ** 3;

export class Words {
  private readonly browser: Browser;
  private readonly size: Size;

  private constructor(browser: Browser, size: Size) {
    this.browser = browser;
    this.size = size;
  }

  static async open(size: Size): Promise<Words> {
    return new Words(
      await chromium.launch({
        executablePath: '/opt/pw-browsers/chromium',
        args: ['--no-sandbox', '--force-color-profile=srgb'],
      }),
      size,
    );
  }

  async close(): Promise<void> {
    await this.browser.close();
  }

  private async page(): Promise<Page> {
    const page = await this.browser.newPage({ viewport: this.size });
    /* tsx names functions with a helper the page does not have: give it one. */
    await page.addInitScript({ content: 'globalThis.__name = (f) => f;' });
    await page.goto('about:blank');
    return page;
  }

  /** Each caption or title as a clear picture the size of the frame. */
  async draw(list: readonly (Caption | Title)[], folder: string): Promise<string[]> {
    const page = await this.page();
    await page.setContent(`<style>${sheet(this.size)}</style><div id="on"></div>`);
    const files: string[] = [];
    for (const [i, one] of list.entries()) {
      const html = 'kind' in one ? titleHtml(one) : captionHtml(one);
      await page.evaluate(async (inner) => {
        const on = document.getElementById('on');
        if (on !== null) on.innerHTML = inner;
        await document.fonts.ready;
        /* A box around wrapped words keeps the full width: draw it in to the longest line. */
        const said = document.querySelector<HTMLElement>('.said');
        if (said === null) return;
        const words = document.createRange();
        words.selectNodeContents(said);
        const lines = Array.from(words.getClientRects(), (line) => line.width);
        said.style.width = `${String(Math.ceil(Math.max(...lines)) + 1)}px`;
      }, html);
      const file = join(folder, `word-${String(i).padStart(3, '0')}.png`);
      writeFileSync(file, await page.screenshot({ omitBackground: true }));
      files.push(file);
    }
    await page.close();
    return files;
  }

  /**
   * The one end card of all three films, frame by frame: the name settles,
   * the line and its gold rule come up under it, and, when somebody is still
   * eating, a crumb drops in, bounces once on the name and stays there.
   */
  async endCard(
    end: { readonly seconds: number; readonly line: string; readonly crumb?: number },
    folder: string,
  ): Promise<number> {
    const page = await this.page();
    const mark = readFileSync(join(PUBLIC, 'brand/wordmark.svg')).toString('base64');
    await page.setContent(
      `<style>${sheet(this.size)}</style><div class="card"><div class="mark"><img src="data:image/svg+xml;base64,${mark}">` +
        '<svg class="crumb" viewBox="-1 -1 28 22"><path d="M2 13L4.500 6.500 9 5.200 12 1.500 17.500 2.800 20 5.800 24.500 8 23.500 14 19.500 15.800 16 19 9.500 17.200 4.500 18Z" stroke-linejoin="round" fill="#c98440" stroke="#100c22" stroke-width="2"/><path d="M5 10.500L6.200 7.800 10 6.700 12.800 3.700 16.500 4.700 19 7.500 13 8.200 9.500 10.200Z" fill="#edc08a"/><path d="M6 14.500l2.500-1 1.500 1.700-2.700 1zM14 11.500l1.600.4-.5 1.500-1.700-.4zM19 14l2.400-1.200.6 1.600-2 1.300z" fill="#93592a"/></svg></div>' +
        `<div class="under"><span>${escaped(end.line)}</span><i></i></div></div>`,
    );
    await page.evaluate(async () => {
      await Promise.all(Array.from(document.images).map((i) => i.decode()));
      await document.fonts.ready;
    });
    const count = Math.round(end.seconds * FPS);
    let last: Buffer | null = null;
    let was = '';
    for (let i = 0; i < count; i += 1) {
      const t = i / FPS;
      const settle = ease((t - 0.1) / 0.8);
      const line = ease((t - 0.75) / 0.6);
      const rule = ease((t - 1.15) / 0.7);
      const crumb = end.crumb === undefined ? null : crumbAt(t - end.crumb);
      const now = JSON.stringify([settle, line, rule, crumb]);
      if (now !== was || last === null) {
        was = now;
        await page.evaluate(
          ([s, l, r, c]) => {
            const at = (q: string): HTMLElement | null => document.querySelector<HTMLElement>(q);
            const image = at('.mark img');
            if (image !== null) {
              image.style.opacity = String(s);
              image.style.transform = `scale(${String(1.05 - 0.05 * s)})`;
            }
            const text = at('.under span');
            if (text !== null) text.style.opacity = String(l);
            const under = at('.under i');
            if (under !== null) under.style.transform = `scaleX(${String(r)})`;
            const bit = at('.crumb');
            if (bit !== null) {
              bit.style.display = c === null ? 'none' : 'block';
              const box = bit.parentElement;
              if (box !== null && c !== null) {
                const { width, height } = box.getBoundingClientRect();
                bit.style.transform = `translate(${String(c.x * width)}px,${String(c.y * height)}px) rotate(${String(c.turn)}deg)`;
              }
            }
          },
          [settle, line, rule, crumb] as const,
        );
        last = await page.screenshot();
      }
      writeFileSync(join(folder, `end-${String(i).padStart(5, '0')}.png`), last);
    }
    await page.close();
    return count;
  }
}

/** The dip in the M, shares of the wordmark: where the crumb comes to rest. */
const REST = { x: 0.482, y: 0.4 } as const;

/** The crumb `t` seconds after it lands (before that it is falling), shares of the wordmark. */
export function crumbAt(t: number): { x: number; y: number; turn: number } | null {
  /** Seconds it falls, and its bounce. */
  const fall = 0.42;
  const hop = 0.24;
  if (t < -fall) return null;
  if (t < 0) {
    const k = (t + fall) / fall;
    return { x: REST.x - 0.012 * (1 - k), y: REST.y - 2.1 * (1 - k * k), turn: -170 + 150 * k };
  }
  if (t < hop) {
    const k = t / hop;
    return { x: REST.x, y: REST.y - 0.13 * 4 * k * (1 - k), turn: -20 + 32 * k };
  }
  return { x: REST.x, y: REST.y, turn: 12 };
}
