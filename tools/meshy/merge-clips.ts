/**
 * Join the clips of two Meshy animation GLBs made from the same rig.
 *
 * A met-tier raccoon was animated with four clips. The other six come back
 * from a second `/animations` run on the same rig task, as a second file with
 * the same skeleton. This copies every clip of the second file onto the first,
 * matching joints by name, so the result is one model with all ten clips.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Accessor, type Document, type Node } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

export interface MergeResult {
  readonly clips: readonly string[];
}

function copyAccessor(target: Document, source: Accessor): Accessor {
  const array = source.getArray();
  if (!array) throw new Error(`Accessor ${source.getName()} has no data`);
  return target
    .createAccessor(source.getName())
    .setType(source.getType())
    .setArray(array.slice())
    .setNormalized(source.getNormalized())
    .setBuffer(target.getRoot().listBuffers()[0] ?? target.createBuffer());
}

/**
 * Copy every clip of `extra` that `base` lacks onto `base`, joint by name,
 * renaming by `names` where it says. With `skipMissing`, channels on joints
 * the base no longer has (leaf ends an optimiser pruned) are dropped; else
 * they are an error. Returns the names of the clips copied.
 */
export function copyClips(
  base: Document,
  extra: Document,
  names: Readonly<Record<string, string>> = {},
  skipMissing = false,
): string[] {
  const nodesByName = new Map<string, Node>();
  for (const node of base.getRoot().listNodes()) nodesByName.set(node.getName(), node);
  const copied: string[] = [];
  const have = new Set(
    base
      .getRoot()
      .listAnimations()
      .map((a) => a.getName()),
  );

  for (const clip of extra.getRoot().listAnimations()) {
    if (have.has(clip.getName())) continue;
    const name = names[clip.getName()] ?? clip.getName();
    if (have.has(name)) continue;
    const copy = base.createAnimation(name);
    const samplers = new Map<object, ReturnType<Document['createAnimationSampler']>>();
    for (const channel of clip.listChannels()) {
      const sourceNode = channel.getTargetNode();
      const sampler = channel.getSampler();
      const path = channel.getTargetPath();
      if (!sourceNode || !sampler || !path) continue;
      const node = nodesByName.get(sourceNode.getName());
      if (!node && skipMissing) continue;
      if (!node)
        throw new Error(
          `Clip ${clip.getName()} drives "${sourceNode.getName()}", absent from the base rig`,
        );
      let target = samplers.get(sampler);
      if (!target) {
        const input = sampler.getInput();
        const output = sampler.getOutput();
        if (!input || !output) continue;
        target = base
          .createAnimationSampler()
          .setInterpolation(sampler.getInterpolation())
          .setInput(copyAccessor(base, input))
          .setOutput(copyAccessor(base, output));
        samplers.set(sampler, target);
        copy.addSampler(target);
      }
      copy.addChannel(
        base.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(target),
      );
    }
    have.add(name);
    copied.push(name);
  }

  return copied;
}

export async function mergeClips(
  basePath: string,
  extraPath: string,
  outputPath: string,
): Promise<MergeResult> {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const base = await io.readBinary(readFileSync(basePath));
  const extra = await io.readBinary(readFileSync(extraPath));
  copyClips(base, extra);
  writeFileSync(outputPath, await io.writeBinary(base));
  return {
    clips: base
      .getRoot()
      .listAnimations()
      .map((a) => a.getName()),
  };
}
