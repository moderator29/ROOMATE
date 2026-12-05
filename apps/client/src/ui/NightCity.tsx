import { cx } from './cx.ts';
import styles from './NightCity.module.css';

/**
 * The night city behind the title, boot and error screens.
 *
 * Drawn in SVG from the interface palette rather than shipped as an image:
 * it costs no download, it scales to any phone, and it is our own art. The
 * skyline tiles across 1200 units so a desktop sees a city rather than two
 * enormous blocks, and it sits in a band along the bottom so a tall phone
 * keeps its sky.
 */

/** A deterministic pattern generator. The skyline must not flicker on rerender. */
function noise(seed: number, count: number): readonly number[] {
  const out: number[] = [];
  let state = seed;
  for (let i = 0; i < count; i += 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out.push(state / 2147483648);
  }
  return out;
}

interface Block {
  readonly x: number;
  readonly w: number;
  readonly h: number;
}

const FAR_SHAPE: readonly Block[] = [
  { x: 0, w: 46, h: 96 },
  { x: 48, w: 34, h: 140 },
  { x: 84, w: 52, h: 76 },
  { x: 138, w: 40, h: 124 },
  { x: 180, w: 60, h: 92 },
  { x: 242, w: 36, h: 150 },
  { x: 280, w: 48, h: 84 },
  { x: 330, w: 44, h: 116 },
];

const NEAR_SHAPE: readonly Block[] = [
  { x: 0, w: 74, h: 120 },
  { x: 76, w: 58, h: 168 },
  { x: 136, w: 86, h: 96 },
  { x: 224, w: 62, h: 142 },
  { x: 288, w: 78, h: 108 },
];

const TILES = 3;
const TILE_WIDTH = 400;

/** Three tiles of the same silhouette, each nudged, so no repeat is obvious. */
function tile(shape: readonly Block[], jitter: readonly number[]): readonly Block[] {
  const out: Block[] = [];
  for (let t = 0; t < TILES; t += 1) {
    for (const [i, block] of shape.entries()) {
      const wobble = (jitter[(t * shape.length + i) % jitter.length] ?? 0.5) - 0.5;
      out.push({
        x: block.x + t * TILE_WIDTH,
        w: block.w,
        h: Math.round(block.h * (1 + wobble * 0.32)),
      });
    }
  }
  return out;
}

const FAR = tile(FAR_SHAPE, noise(11, 64));
const NEAR = tile(NEAR_SHAPE, noise(29, 64));
const FAR_LIGHTS = noise(7, 240);
const NEAR_LIGHTS = noise(23, 240);

function Row({
  blocks,
  baseline,
  fill,
  lights,
  litChance,
}: {
  readonly blocks: readonly Block[];
  readonly baseline: number;
  readonly fill: string;
  readonly lights: readonly number[];
  readonly litChance: number;
}): React.JSX.Element {
  let light = 0;
  return (
    <g>
      {blocks.map((block) => {
        const top = baseline - block.h;
        const cols = Math.max(1, Math.floor(block.w / 16));
        const rows = Math.max(1, Math.floor(block.h / 20));
        const cells: React.JSX.Element[] = [];
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const roll = lights[light % lights.length] ?? 0;
            light += 1;
            if (roll > litChance) continue;
            cells.push(
              <rect
                key={`${r}-${c}`}
                x={block.x + 6 + c * 16}
                y={top + 11 + r * 20}
                width="6"
                height="9"
                rx="1.5"
                fill={roll > litChance * 0.55 ? '#f5b427' : '#ffd98a'}
                opacity={0.55 + roll * 0.45}
              />,
            );
          }
        }
        return (
          <g key={`${block.x}-${block.h}`}>
            <rect x={block.x} y={top} width={block.w} height={block.h + 12} rx="3" fill={fill} />
            {cells}
          </g>
        );
      })}
    </g>
  );
}

export interface NightCityProps {
  /**
   * `full` is the screen-sized sky with a moon and stars. `strip` is the
   * skyline alone, for a card that is only a band tall and would clip them.
   */
  readonly variant?: 'full' | 'strip';
}

export function NightCity({ variant = 'full' }: NightCityProps): React.JSX.Element {
  const full = variant === 'full';
  return (
    <div
      className={cx(styles.sky, !full && styles.strip)}
      aria-hidden="true"
      data-testid="night-city"
    >
      {full ? <div className={styles.haze} /> : null}

      {full ? (
        <svg
          className={styles.stars}
          viewBox="0 0 400 200"
          preserveAspectRatio="none"
          focusable="false"
        >
          <g fill="#fff6e4" opacity="0.55">
            <circle cx="128" cy="26" r="1.4" />
            <circle cx="196" cy="14" r="1.1" />
            <circle cx="268" cy="36" r="1.6" />
            <circle cx="330" cy="18" r="1.2" />
            <circle cx="366" cy="52" r="1.4" />
            <circle cx="92" cy="72" r="1.1" />
            <circle cx="232" cy="88" r="1.2" />
            <circle cx="54" cy="118" r="1.1" />
          </g>
        </svg>
      ) : null}

      {full ? (
        <svg className={styles.moon} viewBox="0 0 44 44" focusable="false">
          <circle cx="22" cy="22" r="19" fill="#fff6e4" opacity="0.95" />
          <circle cx="15" cy="17" r="4" fill="#e6d8c0" opacity="0.75" />
          <circle cx="28" cy="27" r="2.6" fill="#e6d8c0" opacity="0.75" />
          <circle cx="26" cy="13" r="1.8" fill="#e6d8c0" opacity="0.6" />
        </svg>
      ) : null}

      <svg
        className={styles.art}
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <Row blocks={FAR} baseline={206} fill="#2a2058" lights={FAR_LIGHTS} litChance={0.34} />
        <Row blocks={NEAR} baseline={252} fill="#1b1540" lights={NEAR_LIGHTS} litChance={0.42} />
        <rect x="0" y="250" width="1200" height="14" fill="#120e26" />
      </svg>

      <div className={styles.glow} />
    </div>
  );
}
