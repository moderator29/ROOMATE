/**
 * The 360° viewer: the candidate's real file, turned, zoomed and measured.
 *
 * It is the same studio as the saved previews (`tools/assets/preview-booth.html`):
 * a neutral backdrop, one key light, a soft sky and a ground shadow, so the
 * live model and its stills agree. On top of that it adds what a still
 * cannot: orbit and zoom, a wireframe, and a raccoon-height marker on a
 * one-metre grid, because a sofa that looks right alone can be a third too
 * big beside the people who sit on it.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ZoomIn, ZoomOut } from 'lucide-react';
import {
  Box3,
  Color,
  GridHelper,
  Mesh,
  PMREMGenerator,
  Spherical,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { passObject } from '../../scene/materials/materialPass.ts';
import { useCameraSync, type OrbitPose } from './cameraSync.ts';
import styles from './gallery.module.css';

/** The model contract's raccoon, in metres (`packages/content/src/characters.ts`). */
const RACCOON_HEIGHT = 1.1;
const FOV = 30;
const BACKDROP = '#dcdad6';
const DEFAULT_ZOOM = (1 / Math.sin((FOV / 2) * (Math.PI / 180))) * 1.12;

export const VIEW_NAMES = ['front', 'side', 'three-quarter', 'top'] as const;
export type ViewName = (typeof VIEW_NAMES)[number];

export const VIEW_LABELS: Readonly<Record<ViewName, string>> = {
  front: 'Front',
  side: 'Side',
  'three-quarter': 'Angled',
  top: 'Top',
};

const VIEW_POSES: Readonly<Record<ViewName, OrbitPose>> = {
  front: { azimuth: 0, polar: 1.43, zoom: DEFAULT_ZOOM },
  side: { azimuth: Math.PI / 2, polar: 1.43, zoom: DEFAULT_ZOOM },
  'three-quarter': { azimuth: 0.69, polar: 1.17, zoom: DEFAULT_ZOOM },
  top: { azimuth: 0, polar: 0.012, zoom: DEFAULT_ZOOM },
};

/** What the toolbar asks of every viewer it drives. */
export interface ViewerSettings {
  readonly wireframe: boolean;
  readonly scaleReference: boolean;
  /** Show the model through the ROOMATE material pass (the style rule), not as scanned. */
  readonly materialPass: boolean;
  /** The saved angle to jump to; `nonce` changes on every press. */
  readonly view: { readonly name: ViewName; readonly nonce: number };
}

export const DEFAULT_SETTINGS: ViewerSettings = {
  wireframe: false,
  scaleReference: false,
  materialPass: false,
  view: { name: 'three-quarter', nonce: 0 },
};

/** One press of a zoom key: in (-1) or out (1). `nonce` changes on every press. */
interface ZoomStep {
  readonly direction: -1 | 0 | 1;
  readonly nonce: number;
}

type LoadState = 'loading' | 'ready' | 'failed';

interface Loaded {
  readonly object: Object3D;
  readonly box: Box3;
}

interface Frame {
  readonly centre: Vector3;
  readonly radius: number;
}

function frameOf(box: Box3, withMarker: boolean): Frame {
  const framed = box.clone();
  if (withMarker) {
    const marker = markerPosition(box);
    framed.expandByPoint(new Vector3(marker.x + 0.3, box.min.y + RACCOON_HEIGHT, marker.z + 0.3));
    framed.expandByPoint(new Vector3(marker.x - 0.3, box.min.y, marker.z - 0.3));
  }
  const size = framed.getSize(new Vector3());
  return { centre: framed.getCenter(new Vector3()), radius: Math.max(size.length() / 2, 0.01) };
}

function markerPosition(box: Box3): Vector3 {
  const gap = Math.max(0.3, (box.max.x - box.min.x) * 0.12);
  // Past the front right corner, so neither the front view nor the side view hides the model behind it.
  return new Vector3(box.max.x + gap + 0.3, box.min.y, box.max.z + 0.3);
}

/** A raccoon-shaped stand-in, 1.1 m to the tips of the ears. Not the character model. */
function RaccoonMarker({ box }: { readonly box: Box3 }): React.JSX.Element {
  const position = markerPosition(box);
  return (
    <group position={position}>
      <mesh position={[0, 0.36, 0]}>
        <capsuleGeometry args={[0.2, 0.32, 6, 16]} />
        <meshStandardMaterial color="#f5b427" roughness={0.9} transparent opacity={0.82} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <sphereGeometry args={[0.24, 20, 14]} />
        <meshStandardMaterial color="#f5b427" roughness={0.9} transparent opacity={0.82} />
      </mesh>
      {[-0.15, 0.15].map((x) => (
        <mesh key={x} position={[x, 1.02, 0]}>
          <coneGeometry args={[0.08, 0.16, 12]} />
          <meshStandardMaterial color="#c8830d" roughness={0.9} />
        </mesh>
      ))}
      <Html position={[0, RACCOON_HEIGHT + 0.1, 0]} center className={styles.markerLabel}>
        Raccoon {RACCOON_HEIGHT.toFixed(1)} m
      </Html>
    </group>
  );
}

interface StageProps {
  readonly src: string;
  readonly viewerId: string;
  readonly synced: boolean;
  readonly settings: ViewerSettings;
  readonly zoom: ZoomStep;
  readonly onState: (state: LoadState, size: Vector3 | null) => void;
}

function Stage({ src, viewerId, synced, settings, zoom, onState }: StageProps): React.JSX.Element {
  const { camera, gl, scene, invalidate } = useThree();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const controls = useRef<OrbitControls | null>(null);
  /** True while this viewer is being moved by code, so it does not publish an echo. */
  const applying = useRef(false);
  const frame = useMemo(
    () => (loaded === null ? null : frameOf(loaded.box, settings.scaleReference)),
    [loaded, settings.scaleReference],
  );
  const frameRef = useRef<Frame | null>(null);
  frameRef.current = frame;
  const syncedRef = useRef(synced);
  syncedRef.current = synced;

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;
    scene.background = new Color(BACKDROP);
    return () => {
      scene.environment = null;
      environment.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    let cancelled = false;
    setLoaded(null);
    onState('loading', null);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.loadAsync(src).then(
      (gltf) => {
        if (cancelled) return;
        const object = gltf.scene;
        object.traverse((node) => {
          if (node instanceof Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });
        object.updateMatrixWorld(true);
        const box = new Box3().setFromObject(object, true);
        setLoaded({ object, box });
        onState('ready', box.getSize(new Vector3()));
      },
      () => {
        if (!cancelled) onState('failed', null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [src, onState]);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enableDamping = false;
    orbit.enablePan = false;
    orbit.zoomSpeed = 0.9;
    const onChange = (): void => {
      invalidate();
      const current = frameRef.current;
      if (applying.current || !syncedRef.current || current === null) return;
      const offset = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      useCameraSync.getState().publish(viewerId, {
        azimuth: offset.theta,
        polar: offset.phi,
        zoom: offset.radius / current.radius,
      });
    };
    orbit.addEventListener('change', onChange);
    controls.current = orbit;
    return () => {
      orbit.removeEventListener('change', onChange);
      orbit.dispose();
      controls.current = null;
    };
  }, [camera, gl, invalidate, viewerId]);

  const applyPose = useMemo(
    () =>
      (pose: OrbitPose): void => {
        const current = frameRef.current;
        const orbit = controls.current;
        if (current === null || orbit === null) return;
        applying.current = true;
        // The lens angle is vertical: in a canvas narrower than it is tall the
        // model would run off the sides, so the camera steps back to fit the width.
        const aspect = gl.domElement.clientWidth / Math.max(1, gl.domElement.clientHeight);
        const distance = (current.radius * pose.zoom) / Math.min(1, aspect);
        camera.position
          .setFromSphericalCoords(distance, Math.max(pose.polar, 0.012), pose.azimuth)
          .add(current.centre);
        camera.near = Math.max(distance / 200, 0.001);
        camera.far = distance * 20 + current.radius * 20;
        camera.updateProjectionMatrix();
        orbit.target.copy(current.centre);
        orbit.minDistance = current.radius * 0.6;
        orbit.maxDistance = current.radius * 14;
        orbit.update();
        applying.current = false;
        invalidate();
      },
    [camera, gl, invalidate],
  );

  const currentPose = (): OrbitPose | null => {
    const current = frameRef.current;
    const orbit = controls.current;
    if (current === null || orbit === null) return null;
    const offset = new Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
    return { azimuth: offset.theta, polar: offset.phi, zoom: offset.radius / current.radius };
  };

  // A new model, a new saved angle, or the marker joining the frame: go to the asked view.
  useEffect(() => {
    if (frame !== null) applyPose(VIEW_POSES[settings.view.name]);
  }, [frame, settings.view, applyPose]);

  useEffect(() => {
    if (zoom.direction === 0) return;
    const pose = currentPose();
    if (pose === null) return;
    const next = { ...pose, zoom: pose.zoom * (zoom.direction < 0 ? 0.8 : 1.25) };
    applyPose(next);
    if (syncedRef.current) useCameraSync.getState().publish(viewerId, next);
    // One step per press: keyed on the press alone, on purpose.
  }, [zoom]);

  // Follow another viewer's orbit.
  const shared = useCameraSync((state) => state.pose);
  const source = useCameraSync((state) => state.source);
  useEffect(() => {
    if (synced && shared !== null && source !== viewerId) applyPose(shared);
  }, [synced, shared, source, viewerId, applyPose]);

  // The style rule, applied to the live model and taken off again: the same
  // function the game uses, so what is judged here is what would ship.
  useEffect(() => {
    if (loaded === null || !settings.materialPass) return;
    const undo = passObject(loaded.object);
    invalidate();
    return () => {
      undo();
      invalidate();
    };
  }, [loaded, settings.materialPass, invalidate]);

  useEffect(() => {
    if (loaded === null) return;
    loaded.object.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const material: Material | Material[] = node.material as Material | Material[];
      const materials = Array.isArray(material) ? material : [material];
      for (const each of materials) {
        if ('wireframe' in each) each.wireframe = settings.wireframe;
      }
    });
    invalidate();
  }, [loaded, settings.wireframe, settings.materialPass, invalidate]);

  const grid = useMemo(() => {
    if (loaded === null) return null;
    const size = loaded.box.getSize(new Vector3());
    const span = Math.max(4, Math.ceil(Math.max(size.x, size.z) + 3));
    const helper = new GridHelper(span, span, '#8d8a84', '#bdbab4');
    helper.position.set(
      Math.round((loaded.box.min.x + loaded.box.max.x) / 2),
      loaded.box.min.y + 0.002,
      Math.round((loaded.box.min.z + loaded.box.max.z) / 2),
    );
    return helper;
  }, [loaded]);

  const light = useMemo(() => {
    if (loaded === null) return null;
    const { centre, radius } = frameOf(loaded.box, true);
    return { centre, radius, reach: radius * 1.8 };
  }, [loaded]);

  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b4aa', 0.55]} />
      {light !== null && loaded !== null && (
        <>
          <directionalLight
            castShadow
            color="#fff4e6"
            intensity={2.4}
            position={[
              light.centre.x + light.radius * 1.6,
              loaded.box.max.y + light.radius * 3.2,
              light.centre.z + light.radius * 2.2,
            ]}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          >
            <orthographicCamera
              attach="shadow-camera"
              args={[
                -light.reach,
                light.reach,
                light.reach,
                -light.reach,
                light.radius * 0.1,
                light.radius * 12,
              ]}
            />
          </directionalLight>
          <mesh
            rotation-x={-Math.PI / 2}
            position={[light.centre.x, loaded.box.min.y, light.centre.z]}
            receiveShadow
          >
            <circleGeometry args={[light.radius * 6, 48]} />
            <shadowMaterial opacity={0.3} />
          </mesh>
          <primitive object={loaded.object} />
          {settings.scaleReference && grid !== null && (
            <>
              <primitive object={grid} />
              <RaccoonMarker box={loaded.box} />
            </>
          )}
        </>
      )}
    </>
  );
}

export interface ModelViewerProps {
  readonly src: string;
  /** Names this viewer among those sharing a camera. */
  readonly viewerId: string;
  readonly synced?: boolean;
  readonly settings: ViewerSettings;
  readonly label: string;
  /** A caption in the corner, for two viewers of one model: "As scanned", "Material pass". */
  readonly caption?: string;
}

export function ModelViewer({
  src,
  viewerId,
  synced = false,
  settings,
  label,
  caption,
}: ModelViewerProps): React.JSX.Element {
  const [state, setState] = useState<LoadState>('loading');
  const [size, setSize] = useState<Vector3 | null>(null);
  const [zoom, setZoom] = useState<ZoomStep>({ direction: 0, nonce: 0 });
  const step = (direction: -1 | 1): void => {
    setZoom((last) => ({ direction, nonce: last.nonce + 1 }));
  };
  const onState = useMemo(
    () =>
      (next: LoadState, measured: Vector3 | null): void => {
        setState(next);
        setSize(measured);
      },
    [],
  );

  return (
    <div className={styles.viewer} data-viewer-state={state} aria-label={`3D view of ${label}`}>
      <Canvas
        frameloop="demand"
        shadows
        dpr={[1, 2]}
        camera={{ fov: FOV, near: 0.01, far: 500, position: [2, 1.5, 3] }}
      >
        <Stage
          src={src}
          viewerId={viewerId}
          synced={synced}
          settings={settings}
          zoom={zoom}
          onState={onState}
        />
      </Canvas>
      {caption !== undefined && <p className={styles.viewerCaption}>{caption}</p>}
      {state === 'loading' && <p className={styles.viewerNote}>Loading the model</p>}
      {state === 'failed' && (
        <p className={styles.viewerNote}>
          This file did not open. Check it with pnpm assets:preview.
        </p>
      )}
      {state === 'ready' && size !== null && (
        <>
          <p className={styles.viewerSize}>
            {size.x.toFixed(2)} x {size.y.toFixed(2)} x {size.z.toFixed(2)} m
          </p>
          <div className={styles.zoomKeys}>
            <button
              type="button"
              className={styles.zoomKey}
              aria-label={`Zoom in on ${label}`}
              onClick={() => {
                step(-1);
              }}
            >
              <ZoomIn aria-hidden />
            </button>
            <button
              type="button"
              className={styles.zoomKey}
              aria-label={`Zoom out from ${label}`}
              onClick={() => {
                step(1);
              }}
            >
              <ZoomOut aria-hidden />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
