import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { BED_NODES, MESH_PARTS, REST, meshPart } from '@roomate/content';
import { bedIdOf, bedMounted, leaveCover, takeCover, type LeftCover } from './sleptIn.ts';

/** A bed's model as it is mounted: a root named for the bed, a made duvet inside it. */
function bed(id: string): { root: Group; duvet: Mesh } {
  const root = new Group();
  root.name = id;
  const duvet = new Mesh(new BoxGeometry(1, 0.1, 2), new MeshStandardMaterial());
  duvet.name = BED_NODES.duvet;
  root.add(duvet);
  return { root, duvet };
}

function cover(): LeftCover {
  const grid = { half: 0.5, zFoot: 1, zTop: -0.5, nx: 3, nz: 3, mattressY: 0, hang: 0 };
  return {
    mesh: new Mesh(new BoxGeometry(1, 0.05, 1), new MeshStandardMaterial()),
    up: 0.2,
    grid: { ...grid, raw: new Float32Array(9) },
    shaped: {
      positions: new Float32Array(0),
      colours: new Float32Array(0),
      index: new Uint32Array(0),
      origin: { y: 0, z: 0 },
    },
  };
}

describe('a bed that was slept in', () => {
  it('is still slept in when its model is mounted again', () => {
    const first = bed('bed-test-a');
    const gone = bedMounted('bed-test-a', first.root);
    expect(bedIdOf(first.duvet)).toBe('bed-test-a');
    const left = cover();
    leaveCover('bed-test-a', left);
    expect(left.mesh.parent).toBe(first.root);
    /* The model goes (a new detail level, the room left) and comes back as new objects. */
    gone();
    expect(left.mesh.parent).toBeNull();
    const second = bed('bed-test-a');
    bedMounted('bed-test-a', second.root);
    expect(left.mesh.parent).toBe(second.root);
    expect(second.duvet.visible).toBe(false);
    /* The next sleeper takes that very cover, once. */
    expect(takeCover('bed-test-a')).toBe(left);
    expect(takeCover('bed-test-a')).toBeNull();
  });

  it('wears the made duvet in the duvet colour, on a material of its own', () => {
    const { root, duvet } = bed('bed-test-b');
    const shared = duvet.material;
    bedMounted('bed-test-b', root);
    expect(duvet.material).not.toBe(shared);
    const worn = duvet.material as MeshStandardMaterial;
    expect(`#${worn.color.getHexString()}`).toBe(REST.cover.colour.toLowerCase());
  });

  it('knows nothing of furniture that has no made duvet', () => {
    const chair = new Group();
    chair.name = 'chair-test';
    bedMounted('chair-test', chair);
    expect(bedIdOf(chair)).toBeNull();
  });
});

describe('glasses off in bed', () => {
  it('only for those with eyes underneath, and each of those has a list', () => {
    for (const id of REST.bed.eyesUnderGlasses) {
      expect(meshPart(id, 'eyewear'), id).toBeDefined();
    }
    /* A list alone is not leave to hide: under these are blank sockets. */
    for (const id of ['boss', 'gymbro']) {
      expect(REST.bed.eyesUnderGlasses, id).not.toContain(id);
    }
    expect(Object.keys(MESH_PARTS).length).toBeGreaterThanOrEqual(REST.bed.eyesUnderGlasses.length);
  });
});
