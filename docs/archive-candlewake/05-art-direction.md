# Art direction

Four styles, one battle. Layout, characters, animation, rules and controls are the same code in each, so only the look differs.

## Evaluation

Scores are my judgement, out of 5, from identical posed frames on desktop and phone-sized screens.

| | Pixel | Painted | Paper | **Engraving** |
|---|---|---|---|---|
| Visual appeal | 4 | 3 | 5 | 5 |
| Originality | 2 | 2 | 4 | 5 |
| Animation quality | 3 | 3 | 5 | 4 |
| Combat readability | 4 | 4 | 5 | 4 |
| Atmosphere | 4 | 4 | 4 | 5 |
| Mobile performance | 5 | 3 | 4 | 4 |
| Development effort (5 = least) | 3 | 1 | 5 | 4 |
| Scales consistently | 3 | 2 | 5 | 5 |
| **Total** | **28** | **22** | **37** | **36** |

- **Pixel** is attractive and cheap to run, but it's the most crowded look in the genre, and good pixel animation is drawn frame by frame.
- **Painted** has the best depth and fog. It's also where code-drawn figures look weakest, and it would need a skilled painter for every character.
- **Paper** reads best at phone size. Jointed puppets suit skeletal animation, because visible joints are part of the charm. It leans toward storybook rather than dread.
- **Engraving** is the one people would recognise from a single screenshot.

## Recommendation: Engraving

Paper scores one point higher. I still recommend Engraving, because the table can't show how well it fits the story:

- The story is about names struck from a register. The game looks like a page of one.
- **The Hush is ink.** Unlit ground is nearly solid black, and light turns it back into paper. The main rule of the game is visible without being explained.
- Three colours carry meaning: **gold** is memory, **vermilion** is the cost, parchment is the world.
- The line work comes from a shader, so art made by different hands, or by code, comes out matching.

**Its risks:** dense lines can shimmer on small screens and tire the eyes. The first version had this problem, and softer background lines fixed most of it. The vertical slice needs a line-density setting and a check on a real phone.

**Choose Paper instead** if you want something warmer and easier to read at a glance. It's a close second, not a consolation.

## Visual identity, if Engraving is chosen

- **Ink by importance.** Characters get solid outlines and a pale halo. Scenery gets lighter lines. Nothing in the background may be as dark as a character's outline.
- **Red is rationed.** Ansa's scarf, the cord, emblems. Never blood.
- **Gold only comes from fire and names.** If it glows, someone is in it.
- **Each chapter is a different print:** woodcut (the Lamp), worn gravestone rubbing (the Struck), wax seal and copperplate (the Wax), and an unfinished sketch (the Gate), with lines missing where Ansa's memory is.
- **Boss entrances** are title pages. The fight pauses for a framed plate with the boss's name scratched out. Recalling them fills it in.
- **Burning a name** tears a strip out of the page.
- **Type:** Grenze Gotisch for titles, Alegreya for everything else.

## What the prototypes taught us

- **First version was far too easy.** A test bot won 90% of battles playing badly, and won without soldiers at all. After tuning it wins about 79% with good reactions, 51% with average and 6% with poor.
- **Soldiers matter.** The average bot drops from 51% to 29% without them.
- **Snuff and recall are balanced** (about 50% either way), which is what we want from a choice of conscience.
- **Burning a name was a trap at first.** It now gives a modest edge (59% against 51%, within the noise of 80 runs). It should tempt more than that.
- **The gate is under-threatened.** Half the Unsaid now walk past Ansa and only Wardens stop them, but the bot never let the gate take damage. The slice needs waves that split your attention.

These are bot results. They show relative difficulty, not whether it's fun. No person has tested it yet.

## Not verified

- Frame rate on a real phone. It holds 60 fps in this PC's browser.
- The production version draws pre-made parts instead of redrawing shapes every frame, so prototype speed doesn't predict it.
- Sound was running but has not been judged by ear.
