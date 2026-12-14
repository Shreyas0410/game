# Where things are

**Brainstorming stage: nothing is final.**

- `playground/`: **current step.** One playable round with every character, eight live styles, and mixing (one style for characters, one for the world, plus a blend). `js/engine.js` holds the looks, `js/battle.js` the round.
- `art/look/`: the picker page, with 8 art styles and 8 story ideas
- `art/models/`: our own characters, built and rendered in Blender. `run.sh <name>` rebuilds one, `scene.py` renders the fortress, `draw2d.py` redraws a frame in the 2D styles. For the playground: `render_cast.sh` animates and packs characters, `field.py` renders the battlefield, `to_playground.py` copies both in.
- `hearthgrave/`: playable gameplay prototype, with placeholder art
- [01-research-and-engine.md](01-research-and-engine.md): engine choice and platform limits
- [02-story.md](02-story.md): full script for one of the eight stories, Hearthgrave
- [03-gameplay.md](03-gameplay.md): how Army of Darkness Defense plays, and what we keep
- `archive-candlewake/`: the first version, set aside

Body and skeleton meshes: Blender Studio's Human Base Meshes, CC0. Everything worn or held is our own.
