import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type { Object3D } from 'three';
export function Tally(): null {
  const gl = useThree((s) => s.gl); const scene = useThree((s) => s.scene);
  useEffect(() => {
    const g = gl as unknown as { renderBufferDirect: (...a: unknown[]) => void }; const was = g.renderBufferDirect;
    let on: Map<string, [number, number]> | null = null;
    g.renderBufferDirect = function (this: unknown, ...a: unknown[]) {
      if (on !== null) {
        const o = a[4] as Object3D & { count?: number; geometry?: { index: { count: number } | null; attributes: { position?: { count: number } } } }; const cam = a[0] as { type: string }; const names: string[] = [];
        for (let p: Object3D | null = o; p !== null && p !== scene; p = p.parent) names.push(p.name || p.type.replace('Group', 'g') + (p.parent ? p.parent.children.indexOf(p) : ''));
        const mat = a[3] as { type: string; name: string };
        const k = (cam.type === 'OrthographicCamera' ? 'S ' : 'C ') + names.reverse().join('/') + ' ' + mat.type.replace('Material', '');
        const i = gl.info.render; const c0 = i.calls, t0 = i.triangles; was.apply(this, a); const t = on.get(k) ?? [0, 0]; t[0] += i.calls - c0; t[1] += i.triangles - t0; on.set(k, t); return;
      }
      was.apply(this, a);
    };
    (window as unknown as { __tally: () => Promise<unknown> }).__tally = () => new Promise((done) => { requestAnimationFrame(() => { on = new Map(); let left = 0; const wait = (): void => { if ((on?.size ?? 0) > 0 && left++ > 0) { const r = [...(on ?? [])]; on = null; done(r); } else requestAnimationFrame(wait); }; requestAnimationFrame(wait); }); });
    return () => { g.renderBufferDirect = was; };
  }, [gl, scene]);
  return null;
}
