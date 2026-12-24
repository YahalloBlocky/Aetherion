# Aetherion (Stage 5: RPG Progression)

## Run it
Unzip, then double-click `Aetherion/index.html`. No install, no server.

## Controls
- Computer: WASD/arrows move, Shift walks, mouse aims, Space dodges, F jumps, left click attacks, hold 1-3 and release for skills, Esc opens the menu.
- Phone: left half of screen moves, right half aims, buttons dodge and jump. A light push walks.

## Deploy to Vercel
1. Put the folder in a GitHub repository (index.html at the top level).
2. On vercel.com choose Add New > Project and import it.
3. Framework preset "Other", no build command, then Deploy.

## Firebase
Follow docs/FIREBASE_SETUP.md. Without it, only guest mode works.

## Implemented
Test map, layered placeholder pixel art, walk animation, 360-degree movement with acceleration,
collision with wall sliding, smooth camera, mouse and right-stick aim, dodge with cooldown,
jumping (over fences, streams and a practice sweeper), dual joysticks, pause menu, landscape layout, character creation, guest mode, email accounts and
cloud character loading, seeing other players move/jump/dodge, automatic removal when they leave
(accounts and multiplayer need your Firebase project; not yet tested against real Firebase).

Attack with 5 test weapons (change in Menu), 3 aimed skills with cancel, MP and cooldowns,
training dummies, minimap, 4 monster types with warnings before attacks, HP, death and respawn,
loot drops, MP reward for last-moment dodges and jumps.

Levels to 100, 8 stats (HP, MP, Stamina, Strength, Dexterity, Agility, Vitality, Technique) and stat points, inventory, 6 equipment slots with comparison, visible gear,
7 weapon classes and mastery, skill upgrades, potions, gold, selling, auto and manual saving.

## Not built yet
Monsters, class skills, classes, items, quests,
NPCs, more maps, chat, saving, sound. See docs/PLAN.md.

## Known limits
- Some phones cancel touches when several fingers are down. Cause not yet found.
- Classes differ by weapon and mastery only. Class-specific skills are not built yet.
- Progress is calculated on the player's device, so a modified game can cheat within the database limits.
- Re-publish firestore.rules if you used an older copy, or saving will be refused.
- Each player has their own monsters for now. Loot and the bag are lost when you reload.
- Skills are practice skills shared by all weapons; dummy health is separate for each player.
- Positions, names and looks sent to others are not checked against the saved character, and a
  modified game could fake them (no trusted server).
- Guests play alone. The practice pole is separate for each player.
- Art is temporary. House doors do not open.
- Dodge has no invulnerability yet because nothing can hurt you (Stage 4).
