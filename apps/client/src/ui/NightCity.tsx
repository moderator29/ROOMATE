import { cx } from './cx.ts';
import styles from './NightCity.module.css';

/**
 * The backdrop behind the title, boot and error screens, and the city band
 * inside a card.
 *
 * The full-screen variant used to be a cartoon skyline, which made the
 * first screen of the game look like a menu illustration for a different
 * game. It is now a view of the real flat: the actual apartment geometry
 * and materials, shot in the early evening with the
 * lamps and the television on, softened and warmed so the wordmark and the
 * buttons read over it.
 *
 * It is a baked still, not a live scene, and deliberately so: the title
 * already runs a WebGL canvas for the raccoon standing in front of it, and
 * a second canvas behind him would mean a second context, a second scene
 * and the whole apartment's draw calls on the first screen a phone ever
 * paints. The still is 24 KB and costs nothing to show. Rebake it with
 * `?room&hours=19&distance=17&focus=5.2,3.4` whenever the flat changes.
 *
 * The card-sized `strip` is still the drawn skyline: it is a band behind a
 * panel or along the foot of a screen, where a photograph of a room would be
 * mud. It is a band and not a fill, however tall its container: stretched to
 * a whole phone screen the silhouette zooms until two windows fill the view
 * and the skyline stops reading as buildings at all.
 *
 * Both variants finish with a scrim. Text sits on this thing on three
 * screens, and a skyline with lit windows is exactly the kind of busy
 * backdrop that eats a line of copy.
 */

/** The baked view of the flat. Shot from the real scene; see above. */
const FLAT_VIEW = '/assets/backdrops/flat-evening.webp';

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
  rim,
  lights,
  litChance,
}: {
  readonly blocks: readonly Block[];
  readonly baseline: number;
  /** The silhouette. Always darker than the sky behind it, or it disappears. */
  readonly fill: string;
  /** A one-pixel roofline catching the sky, which is what gives it an edge. */
  readonly rim: string;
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
                opacity={0.45 + roll * 0.4}
              />,
            );
          }
        }
        return (
          <g key={`${block.x}-${block.h}`}>
            <rect x={block.x} y={top} width={block.w} height={block.h + 12} rx="3" fill={fill} />
            <rect x={block.x} y={top} width={block.w} height="2" rx="1" fill={rim} />
            {cells}
          </g>
        );
      })}
    </g>
  );
}

export interface NightCityProps {
  /**
   * `full` is the screen-sized view of the flat. `strip` is the drawn
   * skyline alone, for a card that is only a band tall.
   */
  readonly variant?: 'full' | 'strip';
}

export function NightCity({ variant = 'full' }: NightCityProps): React.JSX.Element {
  if (variant === 'full') {
    return (
      <div className={styles.sky} aria-hidden="true" data-testid="night-city">
        <img className={styles.view} src={FLAT_VIEW} alt="" decoding="async" />
        <div className={styles.warmth} />
        <div className={styles.glow} />
      </div>
    );
  }
  return (
    <div className={cx(styles.sky, styles.strip)} aria-hidden="true" data-testid="night-city">
      <svg
        className={styles.art}
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <defs>
          {/*
            A warm horizon behind the skyline. Without it the far row sits a
            shade off the page's own night violet, the silhouettes vanish and
            all that is left is a scatter of loose gold windows.
          */}
          <linearGradient id="roomate-horizon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a2058" stopOpacity="0" />
            <stop offset="62%" stopColor="#5b3f7e" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#c8830d" stopOpacity="0.42" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="1200" height="260" fill="url(#roomate-horizon)" />
        <Row
          blocks={FAR}
          baseline={206}
          fill="#201845"
          rim="#4e3e86"
          lights={FAR_LIGHTS}
          litChance={0.34}
        />
        <Row
          blocks={NEAR}
          baseline={252}
          fill="#120e26"
          rim="#33265e"
          lights={NEAR_LIGHTS}
          litChance={0.42}
        />
        <rect x="0" y="250" width="1200" height="14" fill="#0d0a1c" />
      </svg>

      <div className={styles.glow} />
      <div className={styles.scrim} />
    </div>
  );
}
