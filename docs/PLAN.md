# Plan

## Stages
1. Foundation (done)  2. Accounts + character creation (needs real Firebase test)
3. Multiplayer (built, needs real Firebase test)
4. Combat and monsters (built)
4. Combat + monsters  5. Progression (Level 100) + saving  6. World + quests
7. Social + bosses  8. Polish

## Classes (built in stages 4, 5 and 7)
You start as Novice. The equipped weapon decides the class.

| Class | Weapon category |
|---|---|
| Warrior | Greatsword / one-handed sword without shield |
| Guardian | Sword and shield, heavy shield |
| Archer | Bow |
| Mage | Staff |
| Cleric | Mace / holy focus |
| Assassin | Daggers |
| Lancer | Spear / lance |

- Mastery is saved per weapon category, so switching never erases it.
- Mastery EXP only comes from hits, heals or blocks that matter.
- Skills are data: name, cost, cooldown, mastery needed, shape, effect.
- Weapon swaps are blocked during combat and reset nothing, so swapping can't skip cooldowns.
- Boss openings: a Shield Bash interrupt creates a short weak window for damage dealers.

## Free-plan facts to design around
- Realtime Database: 100 simultaneous connections, 1 GB stored, 10 GB downloaded per month.
- Firestore: 50,000 reads and 20,000 writes per day.
- Download is the tight one. Rough estimate for 10 players on one map, ~80 bytes per update,
  5 updates per second: about 0.13 GB per hour, so about 77 hours of full play per month.
  Stage 3 must send only while moving, keep messages tiny and split players by map.
- No server code: one player's browser will run the monsters, and security rules can only
  limit cheating, not stop it. This conflicts with "don't trust clients for rewards".
  A real fix needs a trusted server, which I will not add without asking you.

## Feel: inspired by Shangri-La Frontier (original names, art and story only)
- Legendary bosses: very hard, world-known, tied to the Guardians story (stage 7).
- Leg sweeps and ground waves that are avoided by jumping (stages 4 and 7).
- Skill rewards: last-moment dodge or jump, parry, weak points (stage 4).
- Hidden quests triggered by how you play (stage 6).
- Curse marks from legendary bosses: a drawback and a perk (stages 5 to 7).
- Dramatic feedback: hit pause, screen shake (with an off switch), bold effects (stage 4).

## Art direction (from the mockups)
Navy panels with silver-blue borders, stone village square with fountain, chibi characters,
warm roofs and lush trees. Next art pass: bigger-headed character sprites, NPCs, richer buildings.

Stage 5 built. Still owed from the class system: class-specific skills (Taunt, Shield Wall, heals...), combos, advanced classes.
