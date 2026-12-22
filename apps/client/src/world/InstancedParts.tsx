/**
 * One `InstancedMesh` per batch, which is one draw call per shape-and-material.
 *
 * This is the whole performance argument of the district made concrete: a
 * street of a hundred buildings is three draw calls, and adding buildings
 * costs matrix entries rather than draw calls. The matrices are written once
 * when the instance list changes — never per frame — because the streaming
 * plan only changes when a block changes level of detail.
 *
 * The `glow` batch is the exception, and only in one direction: it is not
 * drawn at all while the lamps are off, and its opacity is the dusk's own
 * strength, so a window does not snap on at 18:42.
 *
 * It is also the one batch whose colours are written more than once. Each
 * lit pane keeps its own hours — `paneGlow` in `packages/world` turns the
 * pane's `glowPhase` and the hour into a brightness — so the instance
 * colours are rewritten when the hour moves on by a quarter of one, which
 * is about twenty real seconds. That is what stops four in the morning
 * looking like nine at night.
 */

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Euler, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { groupBy, paneGlow, type KitInstance } from '@roomate/world';
import { LAMPS, NIGHT_WINDOWS } from '@roomate/content';
import { stillCaster } from '../render/stillCasters.ts';
import { batchOf, geometryForBatch, materialForBatch, type Batch } from './districtMaterials.ts';

/** The batches with a body to them, which throw a shadow on the street. */
const CASTS: ReadonlySet<Batch> = new Set<Batch>(['chunk', 'roof', 'blob', 'box']);

/** Which `InstancedMesh` an instance belongs in: its shape and its material. */
export const batchKeyOf = (instance: KitInstance): string => batchOf(instance.part);

/**
 * A list of kit boxes, drawn in as few meshes as it can be: one per batch.
 *
 * Every caller that draws kit instances goes through this, so nobody has to
 * remember which parts share a material, and a stall, its awning and the
 * keeper standing behind it cost two draw calls between them rather than
 * five.
 */
export function InstancedKit({
  instances,
  night = 0,
  hour = 0,
}: {
  readonly instances: readonly KitInstance[];
  readonly night?: number;
  readonly hour?: number;
}): React.JSX.Element {
  const groups = useMemo(() => groupBy(instances, batchKeyOf), [instances]);
  return (
    <>
      {[...groups.entries()].map(([batch, list]) => (
        <InstancedParts
          key={batch}
          batch={batch as Batch}
          instances={list}
          night={night}
          hour={hour}
        />
      ))}
    </>
  );
}

interface InstancedPartsProps {
  readonly batch: Batch;
  readonly instances: readonly KitInstance[];
  /** 0 by day, 1 once the lamps are up. Only the `glow` batch reads it. */
  readonly night?: number;
  /** The sim hour, 0 to 24. Decides which panes are still up. */
  readonly hour?: number;
}

export function InstancedParts({
  batch,
  instances,
  night = 0,
  hour = 0,
}: InstancedPartsProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  const hold = useCallback((mesh: InstancedMesh | null) => {
    ref.current = mesh;
    const release = stillCaster(mesh);
    return () => {
      ref.current = null;
      release?.();
    };
  }, []);
  const geometry = useMemo(() => geometryForBatch(batch), [batch]);
  const material = useMemo(() => materialForBatch(batch), [batch]);
  if (batch === 'glow') material.opacity = Math.min(1, night);
  /*
   * Nothing is lit while the sun is up, so the glow batch costs nothing —
   * and because it is unmounted by day, the effect below has to list it.
   * Without `drawn` in the dependencies the mesh came back at dusk without
   * its matrices ever being written again, which is 1,255 unit cubes
   * stacked on the origin and not one lit window anywhere on the street.
   */
  const drawn = instances.length > 0 && (batch !== 'glow' || night > 0.01);
  /* A quarter of a sim hour, which is about twenty seconds of real time:
     fine enough that a window dimming is a fade, coarse enough that the
     colours are written three or four times an hour rather than per frame. */
  const evening = batch === 'glow' ? Math.round(hour * 4) / 4 : 0;

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null || !drawn) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    // Y first, then the tilt about the box's own X: an awning leans over the
    // pavement rather than swinging round the building.
    const euler = new Euler(0, 0, 0, 'YXZ');
    const colour = new Color();

    instances.forEach((instance, index) => {
      euler.set(instance.tiltX, instance.rotationY, 0);
      rotation.setFromEuler(euler);
      position.set(instance.x, instance.y, instance.z);
      scale.set(instance.sx, instance.sy, instance.sz);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
      colour.set(instance.colour);
      /*
       * Whoever is behind this pane keeps their own hours. A streetlamp's
       * bulb carries no phase and so burns all night, which is what a
       * streetlamp does.
       */
      if (instance.glowPhase !== undefined) {
        colour.multiplyScalar(
          paneGlow(instance.glowPhase, evening, {
            lampsOn: LAMPS.onHour,
            sleepFrom: NIGHT_WINDOWS.sleepFrom,
            sleepTo: NIGHT_WINDOWS.sleepTo,
            fade: NIGHT_WINDOWS.fadeHours,
          }),
        );
      }
      mesh.setColorAt(index, colour);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [instances, drawn, evening]);

  if (!drawn) return null;

  return (
    <instancedMesh
      ref={hold}
      // The count is fixed at construction, so a changed count is a new mesh.
      key={`${batch}-${instances.length}`}
      args={[geometry, material, instances.length]}
      /*
       * Lit panes last. Both glass and glow are transparent, three sorts
       * transparents by the centre of their bounding sphere, and the two
       * meshes here span the same district — so without this the glass
       * pane drew *over* the lit one at 85% opacity and every window in
       * the city stayed grey at midnight.
       */
      renderOrder={batch === 'glow' ? 2 : 0}
      /* The sun's shadow: bodies cast it, the ground and the paint catch
         it, and light and glass do neither. */
      castShadow={CASTS.has(batch)}
      receiveShadow={batch !== 'glow' && batch !== 'glass'}
      frustumCulled
    />
  );
}
