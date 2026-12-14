import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, meshopt, flatten, join, unpartition } from '@gltf-transform/functions'; import { MeshoptEncoder } from 'meshoptimizer'; import fs from 'fs';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const A = '/home/user/assets/', D = A + 'KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf/', H = A + 'KayKit-Halloween-Bits-1.0/addons/kaykit_halloween_bits/Assets/gltf/', M = A + 'KayKit-Medieval-Hexagon-Pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf/';
const find = (dir, n) => { for (const f of [n + '.gltf.glb', n + '.glb', n + '.gltf']) if (fs.existsSync(dir + f)) return dir + f; const sub = fs.readdirSync(dir, { recursive: true }).find(p => p.endsWith('/' + n + '.gltf') || p === n + '.gltf'); if (sub) return dir + sub; throw new Error('missing ' + n); };
const S = A + 'KayKit-Character-Pack-Skeletons-1.0/addons/kaykit_character_pack_skeletons/Assets/gltf/', Ad = A + 'KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Assets/gltf/';
const LIST = {
  S: 'Skeleton_Blade Skeleton_Axe Skeleton_Shield_Small_A Skeleton_Shield_Large_A Skeleton_Staff Skeleton_Crossbow Skeleton_Arrow'.split(' '),
  A: 'staff axe_2handed sword_2handed shield_round arrow_bundle quiver mug_full'.split(' '),
  D: 'wall wall_arched wall_doorway wall_gated wall_corner wall_half wall_broken wall_cracked wall_window_closed wall_archedwindow_gated wall_endcap pillar pillar_decorated column torch_mounted torch_lit banner_patternA_red banner_triple_red banner_thin_red banner_red barrel_large keg crates_stacked box_stacked stairs floor_tile_large floor_dirt_large floor_dirt_large_rocky rubble_large rubble_half candle_lit candle_triple sword_shield_broken chest barrier barrier_column table_small stool'.split(' '),
  H: 'gravestone gravemarker_A gravemarker_B grave_A grave_B grave_A_destroyed crypt fence fence_broken fence_pillar fence_pillar_broken fence_gate arch_gate tree_dead_large tree_dead_medium tree_dead_small tree_dead_large_decorated lantern_standing lantern_hanging post_lantern post_skull coffin coffin_decorated skull bone_A bone_B ribcage shrine_candles candle_triple path_A path_B floor_dirt floor_dirt_grave bench plaque_candles pillar post'.split(' '),
  M: 'building_blacksmith_red building_tower_A_red building_tower_B_red building_castle_red building_church_red building_destroyed building_tower_catapult_red building_home_A_red building_home_B_red mountain_A mountain_B mountain_C hills_A hills_B_trees hill_single_A trees_B_large trees_A_large tree_single_A rock_single_A rock_single_C rock_single_E cloud_big flag_red wall_straight wall_straight_gate anvil barrel sack crate_A_big bucket_water'.split(' '),
};
const out = new (await import('@gltf-transform/core')).Document(); out.createBuffer(); const scene = out.createScene('props');
for (const [k, names] of Object.entries(LIST)) for (const n of names) {
  let p; try { p = find({ D, H, M, S, A: Ad }[k], n); } catch (e) { console.log(e.message); continue; }
  const d = await io.read(p); const sc = d.getRoot().listScenes()[0]; const g = d.createNode(k + '_' + n); for (const c of sc.listChildren()) { sc.removeChild(c); g.addChild(c); } sc.addChild(g);
  const map = mergeDocuments(out, d); const ng = map.get(g); scene.addChild(ng); for (const s of out.getRoot().listScenes()) if (s !== scene) s.dispose();
}
for (const b of out.getRoot().listBuffers().slice(1)) b.dispose();
for (const a of out.getRoot().listAccessors()) a.setBuffer(out.getRoot().listBuffers()[0]);
await out.transform(dedup(), unpartition(), prune({ keepLeaves: false }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
console.log('textures', out.getRoot().listTextures().map(t => t.getName() + ':' + (t.getImage()?.byteLength)));
console.log('nodes', scene.listChildren().length);
await io.write('/home/user/work/game/preview/models/props.glb', out);
