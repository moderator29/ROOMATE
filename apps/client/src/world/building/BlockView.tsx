/**
 * Number 14, cut open: the building the player lives in, on one screen.
 *
 * The founder sent `docs/refs/city/04-dollshouse-block-many-floors.png` and
 * said to build it. It is a block of flats with every floor and every home
 * open to the front at once. ROOMATE is a block of flats, and until this
 * screen a player in 3B had no way of knowing there was a 3A, a 3C or
 * anybody in either of them.
 *
 * It is a view you open rather than a world you walk, and that is a
 * deliberate choice: the landings and the flat are already real places with
 * their own interiors, their own collision and their own portals. A second
 * walkable "whole building" would be a second copy of all of it, free to
 * drift, and six floors of furniture at once would spend the draw-call
 * budget twice. A view costs one canvas and reads the same data the floors
 * are built from, so it cannot lie about them.
 *
 * What is on it is real: the floors are the lift's own plate, the landings
 * are the landing interiors, Flat 3B is your flat's own contents — including
 * what you bought and put down — and a neighbour's window is lit when that
 * neighbour is in at this hour of the game's clock. `docs/FEEL.md` §10.
 */

import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Box3, Matrix4, NeutralToneMapping, OrthographicCamera, Vector3 } from 'three';
import { X } from '../../ui/icons/index.ts';
import {
  BLOCK_COPY,
  BLOCK_VIEW,
  LIGHTING,
  NEIGHBOURS,
  PALETTE,
  type InteriorObjectDef,
  type PortalDef,
} from '@roomate/content';
import { neighbourIsHome, type SimClock } from '@roomate/sim';
import { PauseWhenHidden } from '../../perf/PauseWhenHidden.tsx';
import { Button } from '../../kit/index.ts';
import { IconButton, cx, tap } from '../../ui/index.ts';
import { Scenery } from '../../scene/props/Prop.tsx';
import { placeParts } from '../../scene/props/shapes.tsx';
import { blockModel, type LevelBox } from './blockModel.ts';
import { wayToFloor } from './blockWay.ts';
import styles from './block.module.css';

export interface BlockViewProps {
  /** The game's clock: who is in. */
  readonly clock: SimClock;
  /** Where the player is standing, as a place id. */
  readonly here: string;
  /** What the player bought and put down in the flat. */
  readonly extras?: readonly InteriorObjectDef[];
  /** False when it was refused; `WayOut` then says why. */
  readonly onTake: (portal: PortalDef) => boolean;
  readonly onClose: () => void;
}

/** How much of the viewport the building fills, leaving room for the card. */
const FILL = 0.84;

/**
 * Frames the whole building, whatever the screen is, and keeps it there.
 *
 * The camera is orthographic, so framing is one number: the zoom at which
 * the building's own corners still fit. They are measured in camera space,
 * which is exact and costs eight transforms whenever the viewport changes.
 * The aim is set first and the matrices are brought up to date before
 * anything is measured — measured against a stale matrix, the building came
 * out a third of the size it should have been.
 *
 * The same component holds the very slow drift that stops a still screen
 * looking like a photograph, because a pan that moved the camera without
 * re-aiming it would walk the building out of its own frame.
 */
function Frame({ height }: { readonly height: number }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const home = useMemo(() => camera.position.clone(), [camera]);
  const aim = useMemo(() => new Vector3(0, height * 0.46, 0), [height]);

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    camera.position.copy(home);
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
    const bounds = new Box3(
      new Vector3(-BLOCK_VIEW.width / 2 - 0.6, -0.5, -BLOCK_VIEW.depth / 2 - 0.4),
      new Vector3(BLOCK_VIEW.width / 2 + 0.6, height, BLOCK_VIEW.depth / 2 + 0.4),
    );
    const view = new Matrix4().copy(camera.matrixWorldInverse);
    let wide = 0;
    let tall = 0;
    const corner = new Vector3();
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          corner.set(x, y, z).applyMatrix4(view);
          wide = Math.max(wide, Math.abs(corner.x));
          tall = Math.max(tall, Math.abs(corner.y));
        }
      }
    }
    camera.zoom = Math.min(size.width / (wide * 2), size.height / (tall * 2)) * FILL;
    camera.updateProjectionMatrix();
  }, [camera, size, height, home, aim]);

  useFrame(({ clock }) => {
    const sway = Math.sin(clock.elapsedTime * 0.14) * 0.6;
    camera.position.set(home.x + sway, home.y, home.z);
    camera.lookAt(aim);
  });

  return null;
}

/** The light: flat, even and from the front, the way a model is photographed. */
function Lights(): React.JSX.Element {
  return (
    <>
      <hemisphereLight args={[PALETTE.wallUpper, PALETTE.floorWood, 1.5]} />
      <directionalLight position={[8, 14, 10]} intensity={1.1} color={PALETTE.trimWhite} />
      <directionalLight position={[-9, 6, 6]} intensity={0.35} color={PALETTE.wallGreen} />
    </>
  );
}

/** An invisible slab over each floor, so a floor can be tapped. */
function FloorTargets({
  levels,
  onPick,
}: {
  readonly levels: readonly LevelBox[];
  readonly onPick: (level: number) => void;
}): React.JSX.Element {
  return (
    <>
      {levels.map((level) => (
        <mesh
          key={level.level.level}
          position={[0, level.y + 1, 0]}
          onClick={(event) => {
            event.stopPropagation();
            tap();
            onPick(level.level.level);
          }}
        >
          <boxGeometry args={[11, 2.1, 4.4]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

export function BlockView({
  clock,
  here,
  extras,
  onTake,
  onClose,
}: BlockViewProps): React.JSX.Element {
  /* The block is built again when somebody comes or goes, not when the clock ticks. */
  const inNow = NEIGHBOURS.filter((neighbour) => neighbourIsHome(neighbour, clock))
    .map(({ place }) => place)
    .join(' ');
  const model = useMemo(
    () =>
      blockModel({
        inNow: new Set(inNow.split(' ')),
        here,
        ...(extras === undefined ? {} : { extras }),
      }),
    [inNow, here, extras],
  );
  const structure = useMemo(() => placeParts(model.parts, new Matrix4()), [model.parts]);

  /** The floor the card is showing. The player's own floor, until they tap. */
  const yours = useMemo(
    () =>
      model.levels.find(
        (level) => level.level.landing === here || level.units.some((unit) => unit.place === here),
      )?.level.level ?? 0,
    [model.levels, here],
  );
  const [picked, setPicked] = useState(yours);
  useEffect(() => {
    setPicked(yours);
  }, [yours]);

  const shown = model.levels.find((level) => level.level.level === picked) ?? model.levels[0];

  const way = shown === undefined ? null : wayToFloor(here, shown.level.landing);

  return (
    <div className={styles.view} data-testid="block-view">
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>{BLOCK_COPY.title}</h2>
          <p className={styles.subtitle}>{BLOCK_COPY.subtitle}</p>
        </div>
        <IconButton
          label={BLOCK_COPY.close}
          onClick={onClose}
          testId="block-close"
          icon={<X size={22} strokeWidth={2.6} aria-hidden />}
        />
      </header>

      <div className={styles.stage}>
        <Canvas
          dpr={[1, 2]}
          orthographic
          camera={{ position: [12, model.height * 0.5, 13], zoom: 40, near: -80, far: 160 }}
          gl={{
            antialias: true,
            toneMapping: NeutralToneMapping,
            toneMappingExposure: LIGHTING.exposure,
          }}
        >
          <PauseWhenHidden />
          <Frame height={model.height} />
          <Lights />
          <Scenery objects={[]} structure={structure} />
          <FloorTargets levels={model.levels} onPick={setPicked} />
        </Canvas>
      </div>

      {shown === undefined ? null : (
        <section className={styles.card} data-testid="block-card">
          <div className={styles.cardHead}>
            <span className={styles.plate}>{shown.level.plate}</span>
            <h3 className={styles.floor}>{shown.level.name}</h3>
            {shown.level.level === yours ? (
              <span className={styles.here}>{BLOCK_COPY.youAreHere}</span>
            ) : null}
          </div>
          {shown.level.shutLine === undefined ? null : (
            <p className={styles.shut}>{shown.level.shutLine}</p>
          )}
          <ul className={styles.homes}>
            {shown.units.map((unit) => (
              <li key={unit.place} className={styles.home}>
                <span className={styles.doorPlate}>{unit.plate}</span>
                <span className={styles.who}>
                  <span className={styles.name}>{unit.unit.name}</span>
                  <span className={styles.line}>{unit.unit.line}</span>
                </span>
                <span
                  className={cx(
                    styles.state,
                    unit.home === true ? styles.inside : undefined,
                    unit.unit.yours ? styles.mine : undefined,
                  )}
                >
                  {unit.unit.yours ? BLOCK_COPY.yours : unit.home ? BLOCK_COPY.in : BLOCK_COPY.out}
                </span>
              </li>
            ))}
          </ul>
          {way === null ? null : (
            <Button
              variant="primary"
              block
              onClick={() => {
                onClose();
                onTake(way.portal);
              }}
              testId="block-go"
            >
              {way.direct ? BLOCK_COPY.go : BLOCK_COPY.goByLift}
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
