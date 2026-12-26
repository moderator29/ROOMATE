/* eslint-disable */
// @ts-nocheck
import { Matrix4, Vector4 } from 'three';
export function airOf(gl, scene) {
  return new Promise((done) => {
    const was = gl.renderBufferDirect; const out = []; const seen = new Set(); let frames = 0;
    gl.renderBufferDirect = function (...a) {
      const [cam, , geo, mat, o, group] = a;
      if (cam.type !== 'OrthographicCamera' && !o.isSkinnedMesh && geo?.attributes?.position && !seen.has(o)) {
        seen.add(o);
        const pos = geo.attributes.position, ix = geo.index; const n = ix ? ix.count : pos.count;
        const st = Math.max(geo.drawRange.start, group ? group.start : 0); const en = Math.min(n, geo.drawRange.start + geo.drawRange.count, group ? group.start + group.count : Infinity);
        const vp = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const inst = o.isInstancedMesh ? o.count : 1; const M = new Matrix4(), I = new Matrix4(); const v = [new Vector4(), new Vector4(), new Vector4()];
        const r = { tri: 0, off: 0, back: 0, tiny: 0, small: 0, by: {} }; 
        const ranges = o.isBatchedMesh ? [] : [[st, en]]; const vis = Math.min(inst, 4000);
        for (let k = 0; k < vis; k++) { M.multiplyMatrices(vp, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
          for (const [s, e] of ranges) for (let i = s; i < e; i += 3) { r.tri++;
            for (let j = 0; j < 3; j++) { const q = ix ? ix.getX(i + j) : i + j; v[j].set(pos.getX(q), pos.getY(q), pos.getZ(q), 1).applyMatrix4(M); }
            const [A, B, C] = v; if (v.every((p) => p.x > p.w) || v.every((p) => p.x < -p.w) || v.every((p) => p.y > p.w) || v.every((p) => p.y < -p.w) || v.every((p) => p.w < 0.05)) { r.off++; continue; }
            const d = Math.floor(Math.min(A.w, B.w, C.w) / 20) * 20; 
            if (A.w > 0.05 && B.w > 0.05 && C.w > 0.05) { const X = (p) => (p.x / p.w) * 195, Y = (p) => (p.y / p.w) * 422; const area = ((X(B) - X(A)) * (Y(C) - Y(A)) - (X(C) - X(A)) * (Y(B) - Y(A))) / 2;
              if (area < 0 && mat.side === 0) { r.back++; continue; } if (Math.abs(area) < 0.1) r.tiny++; else if (Math.abs(area) < 0.5) r.small++; }
            r.by[d] = (r.by[d] ?? 0) + 1; } }
        const names = []; for (let p = o; p && p !== scene; p = p.parent) names.push(p.name || p.type.replace('Group', 'g') + (p.parent ? p.parent.children.indexOf(p) : '')); out.push([names.reverse().join('/') + ' ' + mat.type.replace('Material', ''), r]);
      }
      return was.apply(this, a);
    };
    const tick = () => { if (frames++ < 3) requestAnimationFrame(tick); else { gl.renderBufferDirect = was; done(out); } }; requestAnimationFrame(tick);
  });
}
