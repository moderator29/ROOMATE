/**
 * His name on the wall, in the place the last tenant left. It goes up as he
 * is named, on the nail that was already there, and it swings when it is
 * touched: once for each change.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MathUtils, SRGBColorSpace, type Group } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { useCalm } from './calm.ts';
import { setMaterial } from './moveInMaterial.ts';
import { signText } from './signLines.ts';

const { sign } = STAGE_HOME;
const [WIDE, TALL, DEEP] = sign.size;
/** The paper's canvas, in pixels a metre. */
const FINE = 900;

function draw(paper: CanvasTexture, says: string): void {
  const canvas = paper.image;
  const pen = canvas.getContext('2d');
  if (pen === null) return;
  const { width, height } = canvas;
  pen.fillStyle = sign.paper;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = sign.ink;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  const face = `'Mona Sans', system-ui, sans-serif`;
  pen.font = `650 ${String(Math.round(height * 0.17))}px ${face}`;
  pen.fillText(sign.says, width / 2, height * 0.24);
  /* The typeface's narrow cut, where the browser can set it: larger letters in the same width. */
  const set = (px: number, narrow: boolean): void => {
    if ('fontStretch' in pen) pen.fontStretch = narrow ? 'condensed' : 'normal';
    pen.font = `800 ${String(px)}px ${face}`;
  };
  const narrow = says.length > 9;
  set(100, narrow);
  const { lines, size } = signText(
    says,
    width / height,
    (line) => pen.measureText(line).width / 100,
  );
  set(Math.round(size * height), narrow);
  lines.forEach((line, row) => {
    pen.fillText(line, width / 2, height * (0.63 + (row - (lines.length - 1) / 2) * size * 0.98));
  });
  if ('fontStretch' in pen) pen.fontStretch = 'normal';
  paper.needsUpdate = true;
}

export function MoveInSign({ says }: { readonly says: string }): React.JSX.Element {
  const calm = useCalm();
  const hung = useRef<Group>(null);
  const motion = useRef({ up: says === '' ? 0 : 1, tilt: 0, speed: 0 });
  const paper = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(WIDE * FINE);
    canvas.height = Math.round(TALL * FINE);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  const materials = useMemo(
    () => ({
      frame: setMaterial({ colour: sign.frame }),
      paper: setMaterial({ surface: 'mapped', map: paper }),
      cord: setMaterial({ colour: sign.ink }),
    }),
    [paper],
  );
  useEffect(
    () => () => {
      paper.dispose();
    },
    [paper],
  );
  useEffect(() => {
    if (says === '') return;
    draw(paper, says);
    void document.fonts.ready.then(() => {
      draw(paper, says);
    });
    /* A knock each time it is changed, one way and then the other. */
    motion.current.speed += (motion.current.tilt > 0 ? -1 : 1) * sign.swing.knock;
  }, [paper, says]);

  useFrame((_, delta) => {
    const it = hung.current;
    if (it === null) return;
    const now = motion.current;
    const step = Math.min(delta, 1 / 30);
    const want = says === '' ? 0 : 1;
    now.up = calm ? want : MathUtils.damp(now.up, want, 16, step);
    now.speed += (-now.tilt * sign.swing.stiffness - now.speed * sign.swing.damping) * step;
    now.tilt += now.speed * step;
    it.visible = now.up > 0.02;
    it.scale.setScalar(0.6 + 0.4 * now.up);
    it.rotation.z = calm ? 0 : now.tilt * 0.12;
  });

  const middle = -sign.drop - TALL / 2;
  return (
    <group ref={hung} position={sign.nail}>
      <mesh position={[0, middle, 0]} material={materials.frame} receiveShadow>
        <boxGeometry args={[WIDE + 0.05, TALL + 0.05, DEEP]} />
      </mesh>
      <mesh position={[0, middle, DEEP / 2 + 0.002]} material={materials.paper}>
        <planeGeometry args={[WIDE, TALL]} />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <mesh
          key={side}
          position={[side * WIDE * 0.16, -sign.drop / 2 + 0.012, 0]}
          rotation={[0, 0, side * 1.25]}
          material={materials.cord}
        >
          <cylinderGeometry args={[0.003, 0.003, WIDE * 0.34, 6]} />
        </mesh>
      ))}
    </group>
  );
}
