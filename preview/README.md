# 3D new-look preview

Same round as `playground/` (the rules file `js/battle.js` is a copy, unchanged), drawn live in 3D with three.js.

- `src/world.js` builds the battlefield, the cast and the lights; `src/main.js` runs the round, the HUD and the effects.
- `models/*.glb` are KayKit CC0 models packed by `tools/*.mjs` (gltf-transform + meshopt). `mjs/*.js` hold the same files as base64 modules, because the claude.ai page host does not serve .glb.
- Build: `NODE_PATH=<folder with three@0.170> esbuild src/main.js --bundle --format=esm --minify --outfile=js/game.js`
- Make `mjs/`: for each `models/X.glb`, write `export default "<base64>";` to `mjs/X.js`.
- Credits: `CREDITS.md`.
