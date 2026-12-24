/**
 * The still part of a sun's shadow map, kept between frames.
 *
 * Three draws every caster into the shadow map again each frame: on a phone
 * that was two thirds of the flat's triangles, for walls and sofas that had
 * not moved. Here the still casters (`stillCasters.ts`) are drawn into a map
 * of their own only when they or the sun change. Each frame three clears
 * its map as ever, the kept depth is copied in, and only what moves is drawn
 * on top. A caster that has just come counts as moving for a moment
 * (`stillArrivals.ts`), so a room filling up is not a new map for every chair. So a walking raccoon's shadow is this frame's, never a late one.
 *
 * How it hooks in, with nothing of three's changed:
 * - the bake renders a scene of its own that borrows the light and the
 *   casters without taking them from their parents;
 * - the copy is made by a stamp, a mesh only the shadow camera can see,
 *   which is first in the scene and so first into the cleared map.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderTarget,
  type DirectionalLight,
  type Light,
  type WebGLRenderer,
} from 'three';
import { BEHIND_WALLS_LAYER } from './behindWalls.ts';
import {
  casterSignature,
  casterVersion,
  castersIn,
  oneOfEachShadow,
  shownIn,
} from './stillCasters.ts';
import { Arrivals } from './stillArrivals.ts';

/** Layers nothing else in the game uses: the stamp's, and the bake's empty picture. */
const STAMP_LAYER = 28;
const BAKE_LAYER = 27;

interface Framebuffered {
  readonly __webglFramebuffer?: WebGLFramebuffer;
}

export class StillShadows {
  private readonly scene: Scene;
  private readonly light: DirectionalLight;
  private readonly gl: WebGLRenderer;
  private readonly stamp: Mesh;
  private readonly bakeScene = new Scene();
  private readonly bakeCamera = new OrthographicCamera();
  private readonly bakeTarget = new WebGLRenderTarget(1, 1);
  private kept: WebGLRenderTarget | null = null;
  /** Every still caster in the scene, shown or not, as of `listed`. */
  private standing: readonly Mesh[] = [];
  private listed = -1;
  /** The ones in the kept map. */
  private casters: readonly Mesh[] = [];
  /** Casters that have come since the last bake, and cast for themselves until the next. */
  private readonly arrivals = new Arrivals();
  private seen = { signature: 0, light: '' };
  /** How many lamps the last bake had: a shadow's shader is built for a number of them. */
  private lamps = 0;

  constructor(gl: WebGLRenderer, scene: Scene, light: DirectionalLight) {
    this.gl = gl;
    this.scene = scene;
    this.light = light;
    const speck = new BufferGeometry();
    speck.setAttribute('position', new Float32BufferAttribute(new Float32Array(9), 3));
    this.stamp = new Mesh(speck, new MeshBasicMaterial());
    this.stamp.name = 'still-shadows';
    this.stamp.layers.set(STAMP_LAYER);
    this.stamp.castShadow = true;
    this.stamp.frustumCulled = false;
    this.stamp.onBeforeShadow = () => {
      this.copyKept();
    };
    scene.add(this.stamp);
    /* First into the map: depth is copied over whatever is there. */
    scene.children.splice(scene.children.indexOf(this.stamp), 1);
    scene.children.unshift(this.stamp);

    light.layers.enable(BAKE_LAYER);
    light.shadow.camera.layers.enable(STAMP_LAYER);
    /* A sofa the lens cannot see still stands in the sun. */
    light.shadow.camera.layers.enable(BEHIND_WALLS_LAYER);
    this.bakeCamera.layers.set(BAKE_LAYER);
    this.bakeScene.matrixWorldAutoUpdate = false;
  }

  /**
   * Before the frame is drawn, with the sun where this frame has it.
   * `behindDoor`: nobody sees this place yet, so whatever it will need is
   * made now: a shadow's shader built in the middle of a walk is a stop.
   */
  update(behindDoor: boolean): void {
    if (this.listed !== casterVersion()) {
      this.listed = casterVersion();
      this.standing = castersIn(this.scene);
      /* One let go and taken up again casts for itself once more, and is in the kept map already. */
      for (const mesh of this.casters) mesh.castShadow = !this.standing.includes(mesh);
    }
    /* A piece is put in the room hidden and shown when it is ready: it has come once it is shown. */
    const here = this.standing.filter(shownIn);
    const light = this.lightKey();
    const lampsSame = !behindDoor || this.otherLights().length === this.lamps;
    const present = new Set(here);
    if (
      lampsSame &&
      this.kept !== null &&
      this.seen.light === light &&
      this.casters.every((mesh) => present.has(mesh)) &&
      this.seen.signature === casterSignature(this.casters)
    ) {
      const newcomers = here.length - this.casters.length;
      if (newcomers === 0) return;
      if (!behindDoor && this.arrivals.canWait(newcomers, here.length)) return;
    }
    this.arrivals.joined();
    for (const mesh of this.casters) mesh.castShadow = true;
    this.casters = here;
    for (const mesh of here) mesh.castShadow = false;
    this.seen = { signature: casterSignature(here), light };
    this.bake(behindDoor);
  }

  dispose(): void {
    this.scene.remove(this.stamp);
    this.stamp.geometry.dispose();
    (this.stamp.material as MeshBasicMaterial).dispose();
    for (const mesh of this.casters) mesh.castShadow = true;
    this.light.shadow.camera.layers.disable(STAMP_LAYER);
    this.light.layers.disable(BAKE_LAYER);
    this.kept?.depthTexture?.dispose();
    this.kept?.dispose();
    this.bakeTarget.dispose();
  }

  /** Where the sun stands and what its map covers: any change and the kept depth is wrong. */
  private lightKey(): string {
    const { position, target, shadow } = this.light;
    const { left, right, top, bottom, near, far } = shadow.camera;
    return [
      ...position.toArray(),
      ...target.position.toArray(),
      left,
      right,
      top,
      bottom,
      near,
      far,
      shadow.mapSize.x,
    ].join(' ');
  }

  private bake(behindDoor: boolean): void {
    const { gl, light, scene, bakeScene } = this;
    const { shadow } = light;
    /* The casters' own places, which a mesh mounted this frame does not have yet. */
    scene.updateMatrixWorld();
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();

    const live = shadow.map;
    const target = gl.getRenderTarget();
    const wasAuto = gl.info.autoReset;
    gl.info.autoReset = false;
    shadow.map = this.kept;
    /* Borrowed, not added: `add` would take them out of the real scene. */
    const lamps = this.otherLights();
    this.lamps = lamps.length;
    for (const lamp of lamps) lamp.layers.enable(BAKE_LAYER);
    /*
     * A shadow's shader does not care how many lights there are, and three
     * builds it again for every number of them. So the bake has the scene's
     * own lights, and has counted them before its first shadow is drawn.
     */
    bakeScene.children = [light, ...lamps];
    gl.compile(bakeScene, this.bakeCamera);
    bakeScene.children = [light, ...lamps, ...this.casters];
    for (const mesh of this.casters) mesh.castShadow = true;
    /* Too far off for this map, a tree is not drawn into it, and its shader waits until he walks up. */
    const farOff = (behindDoor ? oneOfEachShadow(this.casters) : []).filter(
      (mesh) => mesh.frustumCulled,
    );
    for (const mesh of farOff) mesh.frustumCulled = false;
    gl.setRenderTarget(this.bakeTarget);
    gl.render(bakeScene, this.bakeCamera);
    gl.setRenderTarget(target);
    for (const mesh of farOff) mesh.frustumCulled = true;
    for (const mesh of this.casters) mesh.castShadow = false;
    for (const lamp of lamps) lamp.layers.disable(BAKE_LAYER);
    bakeScene.children = [];
    gl.info.autoReset = wasAuto;
    this.kept = shadow.map as WebGLRenderTarget | null;
    shadow.map = live;
  }

  /** Every light the scene is drawn with but the sun. None of them throws a shadow. */
  private otherLights(): Light[] {
    const found: Light[] = [];
    this.scene.traverseVisible((object) => {
      const lamp = object as Light;
      if (lamp.isLight && object !== this.light && !object.castShadow) found.push(lamp);
    });
    return found;
  }

  /** Runs inside three's shadow pass, its map bound and just cleared. */
  private copyKept(): void {
    const { gl, kept } = this;
    const map = this.light.shadow.map as WebGLRenderTarget | null;
    if (kept === null || map === null || kept === map) return;
    const from = (gl.properties.get(kept) as Framebuffered).__webglFramebuffer;
    const into = (gl.properties.get(map) as Framebuffered).__webglFramebuffer;
    if (from === undefined || into === undefined) return;
    const context = gl.getContext() as WebGL2RenderingContext;
    const { width, height } = map;
    context.bindFramebuffer(context.READ_FRAMEBUFFER, from);
    context.blitFramebuffer(
      0,
      0,
      width,
      height,
      0,
      0,
      width,
      height,
      context.DEPTH_BUFFER_BIT,
      context.NEAREST,
    );
    /* Put back by hand, so three's own record of what is bound stays true. */
    context.bindFramebuffer(context.READ_FRAMEBUFFER, into);
  }
}
