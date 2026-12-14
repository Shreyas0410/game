# Dark fantasy defense game

Side-view action-defense game for phones first, PC later, inspired by Army of Darkness Defense (AoDD). Working title only. Start with [docs/README.md](docs/README.md) for the map of files.

## What the owner wants

- Gameplay close to AoDD: a visible smithy making iron, soldiers marching out of the gate, automatic ranged and close attacks, a fortress with parts to defend. Also missions where you go out and conquer.
- Strong, emotional story with several characters. Not limited to zombies. Nothing is locked: this is still brainstorming.
- Dark theme like AoDD, with mass appeal. Show things, don't describe them.
- Rejected art: everything drawn in code (pixel, engraving, paper, cartoon paint, silhouettes) and the early character models. The Blender-built characters by torchlight are the first look they called fine. They also asked for true 2D.

## Where we are

1. **Now: picking a style** in `playground/`, possibly a mix of two. The "Copy this look" button gives the exact settings to bring back.
2. Next: choose the story. The owner has ideas of their own; ask for them first. Eight drafts are in `art/look/index.html`.
3. Then: a vertical slice in Godot 4 (see `docs/01-research-and-engine.md`). iOS builds need a Mac or a cloud build.

## Running things

- Playground: `python -m http.server 8150 --directory playground`, then open http://localhost:8150. No build step.
- Gameplay prototype: same, with `--directory hearthgrave`.
- Editing the looks or the round needs only a browser. `LOOKS` is in `playground/js/engine.js`, the units and waves are in `playground/js/battle.js`.
- Re-rendering characters needs Blender 4.5 LTS and Python with `numpy` and `opencv-python-headless`. Put the paths in `art/models/env.local.sh` (example in `env.sh`), then run `bash art/models/render_cast.sh "mull wolf"` and `python art/models/to_playground.py <output>/sheets playground/art`.

## Rules learned the hard way

- Characters are animated 3D models rendered to flat frames with light, colour and line kept apart. The style is applied live, so one render serves every style.
- Good characters face right, evil ones face left. Never ship stand-in art without saying so.
- Use original or CC0 assets only, and record sources.
