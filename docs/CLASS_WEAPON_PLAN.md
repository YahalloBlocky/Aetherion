# Plan: classes, universal weapons, parry

## What changes from today
- "Weapon decides your class" (with a Novice start) is replaced: you pick one of 8 classes at creation,
  and every class can equip every weapon. Existing characters pick a class once and keep level, items and mastery.
- The three magic skills everyone has now become part of the new skill sets. Spent skill points are refunded.
- Fighter and gauntlets are new.

## How it connects to the current code
| New part | Builds on |
|---|---|
| Class data (stats, starter kit, 3 skills) | `progress/progress.js`, `ui/screens.js`, `firestore.rules` (class cannot change) |
| Skills as data, hotbar, passives | `combat/data.js`, `combat/combat.js`, `ui/controls.js`, `ui/panel.js` |
| Weapon types and mastery unlocks | `progress/items.js` (mastery already exists and is kept) |
| Parry and block | `entities/player.js`, `monsters/monsters.js` (which attacks can be parried), one new button and Q |
| Taunt, stagger, party heals and buffs | monster host logic and party sync in `net/` |

## Stages, each playable and tested
1. Class choice and the 24 starting skills, including heals, shields and taunt.
2. Parry and block. Tap Parry for a timed deflect, keep holding to block. Big attacks show as unparryable.
3. Gauntlets, greatsword, axe, crossbow and spellbook, each with its own attack pattern; mastery unlocks.
4. Learnable skills, hotbar, passives, class quests and trainers, then balance.

## Risks
- Phone screen space: a Parry button means re-arranging the action buttons.
- Parry timing is judged on your own device, so internet delay does not punish you, but it can be cheated.
- Mastery and skills are saved by the client; rules limit size and class changes, not honesty.
