import { NodeIO } from '@gltf-transform/core';import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, quantize, prune, dedup, weld } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder});
for (const f of process.argv.slice(2)) { const d = await io.read(f); await d.transform(dedup(), prune(), meshopt({encoder: MeshoptEncoder, level: 'medium'})); await io.write(f, d); }
