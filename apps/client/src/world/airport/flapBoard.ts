/**
 * A split-flap flight board painted on a canvas.
 *
 * Every character sits on its own flap. When a cell's text changes, its
 * flaps fall through a run of other letters, left to right, before settling
 * on the new one, the top half folding down over the bottom as each letter
 * passes. The board holds two pages of rows and turns between them on a
 * timer, every flap of the incoming page falling at once. Between changes
 * nothing is repainted but the clock in the heading and the blink of a
 * boarding row.
 *
 * Time here is the browser's (seconds since the board was made), because the
 * flaps are decoration: what the board says is fixed by the sim minute.
 */

import type { BoardColumn, BoardRow, RowTone } from './boardRows.ts';

export interface FlapPalette {
  readonly face: string;
  readonly flap: string;
  readonly flapEdge: string;
  readonly heading: string;
  readonly text: string;
  readonly dim: string;
  readonly mine: string;
  readonly tones: Readonly<Record<RowTone, string>>;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:';
/** Seconds a flap takes to pass one letter, and the most letters it runs through. */
const FLIP = 0.055;
const MAX_SPINS = 9;
/** Seconds between the start of one character's run and the next one's along a row. */
const STAGGER = 0.018;
/** Seconds a page stays up before the board turns to the next. */
export const PAGE_SECONDS = 9;

interface Cell {
  from: string;
  to: string;
  /** When it started changing. */
  since: number;
}

function hash(n: number): number {
  let h = (n ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export class FlapBoard {
  private readonly cells: Cell[][];
  private rows: readonly BoardRow[] = [];
  private page = 0;
  private pageSince = 0;
  private title = '';
  private clock = '';
  private settled = false;
  private readonly chars: number;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly columns: readonly BoardColumn[],
    private readonly visible: number,
    private readonly palette: FlapPalette,
  ) {
    this.chars = columns.reduce((sum, c) => sum + c.chars + 1, -1);
    this.cells = Array.from({ length: visible }, () =>
      columns.map(() => ({ from: '', to: '', since: -10 })),
    );
  }

  /** New rows from the board's rules; changed cells start flipping. */
  setRows(rows: readonly BoardRow[], title: string, clock: string, now: number): void {
    this.rows = rows;
    this.title = title;
    this.clock = clock;
    this.show(now);
  }

  private pages(): number {
    return Math.max(1, Math.ceil(this.rows.length / this.visible));
  }

  /** Put the current page's text into the cells. */
  private show(now: number): void {
    const start = (this.page % this.pages()) * this.visible;
    for (let r = 0; r < this.visible; r += 1) {
      const row = this.rows[start + r];
      this.columns.forEach((column, c) => {
        const cell = this.cells[r]?.[c];
        if (cell === undefined) return;
        const text = (row?.cells[c] ?? '').slice(0, column.chars).toUpperCase();
        if (text === cell.to) return;
        cell.from = this.textAt(cell, now);
        cell.to = text;
        cell.since = now + r * 0.07;
      });
    }
    this.settled = false;
  }

  /** What a cell reads at a moment, for a cell interrupted mid-run. */
  private textAt(cell: Cell, now: number): string {
    return now - cell.since > MAX_SPINS * FLIP + 40 * STAGGER ? cell.to : cell.from;
  }

  /** Paint the board; true when anything moved, so the texture needs uploading. */
  draw(now: number): boolean {
    if (this.pages() > 1 && now - this.pageSince > PAGE_SECONDS) {
      this.page += 1;
      this.pageSince = now;
      this.show(now);
    }
    const blinkOn = Math.floor(now / 0.8) % 2 === 0;
    const flipping = this.cells.some((row) =>
      row.some((cell) => now - cell.since < MAX_SPINS * FLIP + cell.to.length * STAGGER + 0.1),
    );
    const blinking = this.rows.some((row) => row.blink);
    if (this.settled && !flipping && !blinking) return false;
    this.paint(now, blinkOn);
    this.settled = !flipping;
    return true;
  }

  /** Repaint the heading's clock once a minute. */
  setClock(clock: string): void {
    if (clock === this.clock) return;
    this.clock = clock;
    this.settled = false;
  }

  private paint(now: number, blinkOn: boolean): void {
    const g = this.canvas.getContext('2d');
    if (g === null) return;
    const { width: w, height: h } = this.canvas;
    const P = this.palette;
    g.fillStyle = P.face;
    g.fillRect(0, 0, w, h);
    const pad = w * 0.018;
    const head = h * 0.17;
    const pitch = (h - head - pad) / this.visible;
    const cw = (w - pad * 2) / this.chars;
    const fh = pitch * 0.8;

    /* The heading: title, column names, the clock and the page dots. */
    g.textBaseline = 'middle';
    g.fillStyle = P.heading;
    g.font = `800 ${Math.round(head * 0.42)}px system-ui, sans-serif`;
    g.fillText(this.title, pad, head * 0.36);
    g.textAlign = 'right';
    g.fillText(this.clock, w - pad, head * 0.36);
    g.textAlign = 'left';
    g.fillStyle = P.dim;
    g.font = `700 ${Math.round(head * 0.2)}px system-ui, sans-serif`;
    let x = pad;
    for (const column of this.columns) {
      g.fillText(column.title.toUpperCase(), x, head * 0.82);
      x += (column.chars + 1) * cw;
    }
    const pages = this.pages();
    if (pages > 1) {
      for (let i = 0; i < pages; i += 1) {
        g.fillStyle = i === this.page % pages ? P.heading : P.flap;
        g.beginPath();
        g.arc(
          w - pad - (pages - 1 - i) * head * 0.16 - head * 0.05,
          head * 0.82,
          head * 0.045,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }

    const start = (this.page % pages) * this.visible;
    for (let r = 0; r < this.visible; r += 1) {
      const row = this.rows[start + r];
      const top = head + pitch * r + (pitch - fh) / 2;
      if (row?.mine === true) {
        g.fillStyle = P.mine;
        g.fillRect(pad * 0.4, top - pitch * 0.08, w - pad * 0.8, fh + pitch * 0.16);
      }
      let cx = pad;
      this.columns.forEach((column, c) => {
        const cell = this.cells[r]?.[c];
        const status = c === this.columns.length - 1;
        const colour =
          row === undefined
            ? P.text
            : status
              ? row.blink && !blinkOn
                ? P.dim
                : P.tones[row.tone]
              : row.tone === 'gone'
                ? P.dim
                : P.text;
        for (let i = 0; i < column.chars; i += 1) {
          this.flap(g, cell, i, r * 97 + c * 31 + i, now, cx + i * cw, top, cw * 0.92, fh, colour);
        }
        cx += (column.chars + 1) * cw;
      });
    }
  }

  /** One flap: the letter it shows now, folding if it is mid-run. */
  private flap(
    g: CanvasRenderingContext2D,
    cell: Cell | undefined,
    i: number,
    seed: number,
    now: number,
    x: number,
    y: number,
    w: number,
    h: number,
    colour: string,
  ): void {
    const P = this.palette;
    g.fillStyle = P.flap;
    g.fillRect(x, y, w, h);
    if (cell === undefined) return;
    const target = cell.to[i] ?? ' ';
    const spins = target === (cell.from[i] ?? ' ') ? 0 : 3 + (hash(seed) % (MAX_SPINS - 3));
    const t = now - cell.since - i * STAGGER;
    let letter = target;
    let fold = 0;
    if (t < 0) {
      letter = cell.from[i] ?? ' ';
    } else if (t < spins * FLIP) {
      const step = Math.floor(t / FLIP);
      letter = GLYPHS[(hash(seed + step * 7) + step) % GLYPHS.length] ?? ' ';
      fold = (t % FLIP) / FLIP;
    }
    if (letter !== ' ') {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.fillStyle = colour;
      g.font = `700 ${Math.round(h * 0.78)}px ui-monospace, monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      /* The top half folding down: squashed toward the hinge. */
      const squash = fold === 0 ? 1 : Math.abs(Math.cos(fold * Math.PI));
      g.translate(x + w / 2, y + h / 2);
      g.scale(1, Math.max(0.08, squash));
      g.fillText(letter, 0, h * 0.04);
      g.restore();
    }
    /* The hinge across the middle, and a darker lower edge. */
    g.fillStyle = P.flapEdge;
    g.fillRect(x, y + h / 2 - Math.max(1, h * 0.025), w, Math.max(1, h * 0.05));
  }
}
