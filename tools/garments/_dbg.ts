import { readBody, texel } from './lib/skin.ts';
import { leadJoint } from './lib/segment.ts';
for (const name of process.argv.slice(2)) {
  const b = await readBody(`apps/client/public/assets/raccoon/${name}.glb`);
  const lead = leadJoint(b);
  const groups: Record<string, string[]> = {
    trunk: ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'],
    arms: ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'RightShoulder', 'RightArm', 'RightForeArm'],
    legs: ['LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'],
  };
  console.log('==', name);
  for (const [g, js] of Object.entries(groups)) {
    const hist = new Map<string, number>();
    for (let t = 0; t < lead.length; t++) {
      if (!js.includes(b.joints[lead[t]!]!)) continue;
      const a = b.index[t * 3]!,
        bb = b.index[t * 3 + 1]!,
        c = b.index[t * 3 + 2]!;
      const col = texel(
        b.picture,
        (b.uv[a * 2]! + b.uv[bb * 2]! + b.uv[c * 2]!) / 3,
        (b.uv[a * 2 + 1]! + b.uv[bb * 2 + 1]! + b.uv[c * 2 + 1]!) / 3,
      );
      const k = col.map((v) => Math.round(v / 30) * 30).join(',');
      hist.set(k, (hist.get(k) ?? 0) + 1);
    }
    console.log(
      ' ',
      g,
      [...hist]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 10)
        .map(([k, n]) => `${k}:${n}`)
        .join('  '),
    );
  }
}
