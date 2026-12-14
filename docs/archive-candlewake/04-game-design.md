# Candlewake: game design

## The one-line pitch

Hold a line of light against the dark, and decide, one beaten enemy at a time, whether to spend the dead or remember them.

## Three pillars

1. **Light is ground.** Your lamps are your territory.
2. **Every kill is a choice.** Snuff for fuel now, or recall for an ally.
3. **Names cost something.** Soldiers are people with names, and burning one is the strongest move in the game.

## The thirty-second loop

Hit → enemy **gutters** (staggered, flickering) → **Snuff** or **Recall** → spend the result on ground or soldiers → push the light line out → something bigger comes.

### Light

- Unsaid **inside** light take full damage and can be staggered.
- Unsaid **outside** light take reduced damage and recover. Your soldiers there lose nerve and fight worse.
- Braziers across the field extend the light. They cost Ember to light. Some enemies exist to put them out.
- Holding more braziers makes you stronger and spreads you thinner. That is the main strategic tension.

### Snuff or Recall

| | Snuff | Recall |
|---|---|---|
| Time | Instant, area knockback | About a second of standing still |
| Gives | Ember now | An ally until dawn |
| Costs | That enemy returns later in the mission, sometimes | Ember, and exposure |
| Needs | Nothing | An elite needs its true name, found in the world |

### Burning a name

Once per battle, choose any soldier in your roster. Massive effect: the whole field is lit and every Unsaid on it gutters. That soldier is then **gone**: from the roster, from supper, from dialogue. Two missions later there is an Unsaid with their gear. Recalled then, they come home.

It is never required and never sold. It is the game's difficulty slider, and it keeps the score.

## Controls (landscape, two thumbs)

- **Left:** floating stick, horizontal only.
- **Right:** Attack (tap for a 3-hit combo, hold for heavy), Dodge, Flare. Snuff and Recall replace Attack and Flare when a guttering enemy is in reach, so no extra buttons are needed.
- **Top edge:** soldier cards and the brazier button.
- Aim assist snaps attacks to the nearest enemy in front. Buttons can be moved and resized. Full keyboard and gamepad support from the start for PC.
- A dodge made just before a hit lands refunds some Flame.

## Roster

Six soldiers at most on the field, and each has a name.

| Class | Job | Upgrade fork |
|---|---|---|
| **Warden** | Shield. Holds the line. | Wall (blocks shots) or Hook (pulls enemies into light) |
| **Bowman** | Range. Fires further in light. | Firepot or Pinning shot |
| **Lampbearer** | Moving light. Cannot fight. | Wider light or Healing light |
| **Reaver** | Goes out into the dark and comes back, usually. | Ember thief or Executioner |
| **Teller** (chapter 3) | Recalls without you. Fragile. | Two at once or Longer recall |
| **The Recalled** | Free, strong, fade at dawn. | None |

**Keep defenses**, one per slot and three slots per battle: wall bow, oil chute, bell (stuns), wax pit (slows), beehive.

## Enemies

| Enemy | Behaviour | Question it asks |
|---|---|---|
| **Unsaid** | Walks to the light | Can you manage a crowd? |
| **Runner** | Ignores you, goes for lamps | Are your lamps guarded? |
| **Weeper** | Lobs cold wax from the dark | Will you leave the light? |
| **Bearer** | Shield to the front | Can you dodge behind? |
| **Moth** | Flies to the brightest lamp | Is bright always better? |
| **Choir** | Heals while two or more sing | Whom do you hit first? |
| **The Burned** | Soldiers you burned, with their skills | Do you regret it? |

Elites carry a name fragment. Enemies read the field: they gather outside the light until there are enough of them, and target the least defended lamp.

## Missions

| # | Type | Place | Twist on the rules |
|---|---|---|---|
| 1 | Defense | Keep wall | Teaches combo, light, snuff |
| 2 | Escort | Marsh road | The cart is your lamp, and it moves |
| 3 | Boss | Bell causeway | Rhythm dodging |
| 4 | Puzzle, rescue | Low Street | One flame, no soldiers, recall unlocked |
| 5 | Assault | Stone Orchard | You attack. Light graves to stop re-forming. |
| 6 | Boss | The cloth hall | Cut or recall each part |
| 7 | Survival | Outer ward | Meant to be lost; you are graded on who you save |
| 8 | Infiltration, boss | Undercroft | Light is the enemy. Guards are living people, so no killing. |
| 9 | Reversed defense | The Gate | Shut it yourself |
| 10 | Finale | The road | Name him |

Every mission has one optional objective, one hidden name and one recorded song verse.

**Difficulty:** Vigil (story), Watch (standard), Long Night (hard). Changeable any time.

## Progression

- **Wax** comes from missions and buys upgrades in the Keep. Losing still pays 40%.
- **Ansa** has three branches of six skills: *Snuffer* (melee), *Lantern* (light, Flare), *Witness* (recall). Free to reset.
- **Snuffer heads** are the weapons: Bell (wide), Hook (pulls), Spike (single target), Censer (leaves fire). They change the combo, not only the numbers.
- **Crafting** is one system: combine wax and a relic to make a **candle**, and take two into battle. No inventory grid.

## Replay modes

- **The Long Vigil:** endless, with a choice of three changes every five waves.
- **Tithing Nights:** daily seeded battle with a fixed loadout. Same for everyone, and no purchases affect it.
- **Names of the Struck:** eight optional missions, each about one hidden name.
- **New game, knowing:** the same campaign with altered dialogue. Characters who know more say less.

## Monetization

The whole campaign is playable without paying. Nothing sold affects a battle's outcome in a ranked mode.

| | Where | Limit |
|---|---|---|
| Rewarded ad | Results screen: +50% Wax. Defeat screen: one retry from the last wave. | Player starts it. 5 a day. |
| Interstitial | Only on returning to the Keep after a victory | Never in the first hour, at most one per 15 minutes, never around a story scene |
| Cosmetics | Snuffer heads, lanterns, cloaks, flame colours | No stats, no random boxes |
| Wax bundles | Shop only | Never offered after a defeat |
| Remove ads | One purchase | Rewarded bonuses then become free |
| Expansion | Later chapter | Campaign is complete without it |

**Story rule:** the shop never sells names, recalls or anything from the Tithing. Mixing the game's moral currency with real money would break it.

**Code rule:** the game asks a `StoreService` what the player owns and an `AdService` to show a placement. Android, iOS and PC each supply their own version. The PC one reports "ads removed" and the premium edition needs no gameplay changes.

## Architecture for Godot

```
core/      battle rules. No drawing, testable from the command line.
  battle, unit, combat, ai, light_field, waves, mission
data/      units, missions, skills, dialogue as resource files
view/      rigs, effects, camera, lighting. Reads core, never changes it.
ui/        touch controls, HUD, menus
meta/      save, progression, economy
services/  ads, store, analytics, each behind an interface
```

- `core` runs at a fixed 60 steps a second. `view` interpolates.
- A mission is data plus an optional script. New enemies are data plus behaviour pieces.
- **Budget:** 60 fps on a 2022 mid-range phone, 30 fps battery mode, 40 units, 16 lights, under 400 MB memory. Pools for units, shots and particles.

## Vertical slice

Missions 1 and 3 plus one supper in the Keep between them: combo, light, snuff, recall, burning a name, three soldiers, three enemies, one boss, one difficult conversation. If that isn't fun and a little sad, the rest should not be built.
