import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, quantize, resample } from '@gltf-transform/functions';
import fs from 'fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const A = '/home/user/assets/', OUT = '/home/user/work/game/preview/models/';
const adv = A + 'KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/';
const sk = A + 'KayKit-Character-Pack-Skeletons-1.0/addons/kaykit_character_pack_skeletons/Characters/gltf/';
const KEEP = ['Idle','Walking_A','Walking_B','Walking_D_Skeletons','Running_A','1H_Melee_Attack_Chop','1H_Melee_Attack_Slice_Diagonal','1H_Melee_Attack_Stab','2H_Melee_Attack_Chop','2H_Melee_Attack_Slice','2H_Melee_Attack_Spin','2H_Melee_Idle','2H_Ranged_Shoot','2H_Ranged_Aiming','1H_Ranged_Shoot','Death_A','Death_B','Death_C_Skeletons','Hit_A','Spellcast_Shoot','Spellcasting','Spellcast_Long','Cheer','Unarmed_Melee_Attack_Punch_A','Unarmed_Melee_Attack_Kick','Skeletons_Awaken_Floor','Skeletons_Awaken_Standing','Use_Item','Block','Taunt','Interact','Throw'];
// characters without animations
for (const [dir, n] of [[adv,'Knight'],[adv,'Barbarian'],[adv,'Mage'],[adv,'Rogue'],[adv,'Rogue_Hooded'],[sk,'Skeleton_Minion'],[sk,'Skeleton_Warrior'],[sk,'Skeleton_Rogue'],[sk,'Skeleton_Mage']]) {
  const doc = await io.read(dir + n + '.glb');
  for (const a of doc.getRoot().listAnimations()) a.dispose();
  await doc.transform(prune(), dedup());
  await io.write(OUT + n + '.glb', doc);
}
// one animation library from the skeleton minion (same 41-bone rig as everyone)
const doc = await io.read(sk + 'Skeleton_Minion.glb');
for (const a of doc.getRoot().listAnimations()) if (!KEEP.includes(a.getName())) a.dispose();
for (const m of doc.getRoot().listMeshes()) m.dispose();
for (const n of doc.getRoot().listNodes()) if (n.getMesh()) n.setMesh(null);
await doc.transform(resample(), prune({ keepLeaves: true }), dedup());
console.log('anims', doc.getRoot().listAnimations().map(a => a.getName()).join(','));
await io.write(OUT + 'anims.glb', doc);
// check bone names match
const k = await io.read(adv + 'Knight.glb'); const s = await io.read(sk + 'Skeleton_Minion.glb');
const names = d => d.getRoot().listSkins()[0].listJoints().map(j => j.getName()).join(',');
console.log('same rig', names(k) === names(s));
