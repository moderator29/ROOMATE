/**
 * The character levels harness at `/lod.html?id=<model>`. Developer tool,
 * dev server only: `lod.html` is not a build input.
 *
 * Draws one character three times, side by side, in his bind pose (the
 * approved T-pose) under one light: the full model as it ships, then LOD1,
 * then LOD2 as the intake wrote them. `tests/e2e/lane23-character-lods.spec.ts`
 * photographs it beside the approved reference sheet, so anyone can see
 * that the far levels are the same raccoon. Add `&d=<metres>` to stand the
 * camera that far back at the game's lens instead of framing him close.
 */

import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CAMERA } from '@roomate/content';
import { characterLodUrls } from './characterLod.ts';
import { ktx2LoaderFor } from './gltfLoaders.ts';

declare global {
  interface Window {
    __lodReady?: boolean;
  }
}

const query = new URLSearchParams(window.location.search);
const id = query.get('id') ?? 'boss';
const distance = Number(query.get('d') ?? '0');
const dir = id.startsWith('townsfolk') ? '/assets/city' : '/assets/raccoon';
const full = `${dir}/${id}.glb`;
const urls = [full, ...characterLodUrls(full)];

const renderer = new WebGLRenderer({ antialias: true });
renderer.toneMapping = NeutralToneMapping;
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new Scene();
scene.background = new Color(0xc9d3d8);
scene.add(new HemisphereLight(0xffffff, 0x8a7a6a, 2.2));
const sun = new DirectionalLight(0xffffff, 2);
sun.position.set(2, 3, 4);
scene.add(sun);

const loader = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .setKTX2Loader(ktx2LoaderFor(renderer));

Promise.all(urls.map((url) => loader.loadAsync(url))).then(
  (gltfs) => {
    const box = new Box3().setFromObject(gltfs[0]?.scene ?? scene);
    const size = box.getSize(new Vector3());
    const spacing = size.x * 1.08;
    gltfs.forEach((gltf, index) => {
      gltf.scene.position.x = (index - 1) * spacing;
      scene.add(gltf.scene);
    });
    const aim = new Vector3(0, box.min.y + size.y * 0.55, 0);
    const aspect = window.innerWidth / window.innerHeight;
    const camera = new PerspectiveCamera(distance > 0 ? CAMERA.fov : 30, aspect, 0.05, 400);
    /* Close: frame the three of them; far: the game's lens at that distance. */
    const fit =
      Math.max((spacing * 3.1) / aspect, size.y * 1.15) / (2 * Math.tan((30 * Math.PI) / 360));
    camera.position.set(0, aim.y, distance > 0 ? distance : fit);
    camera.lookAt(aim);
    renderer.render(scene, camera);
    window.__lodReady = true;
  },
  (error: unknown) => {
    document.body.textContent = `Could not load ${id}: ${String(error)}`;
  },
);
