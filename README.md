# Aetherion (Stages 6 and 7: World and Social)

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
- Accounts, character creation, one cloud save per account (guests save in the browser)
- Multiplayer movement, shared monsters, chat (nearby, party, world, whisper), friends, party of 5, block, report
- Dual-stick touch controls, dodge, jump, aimed attacks and three aimed skills
- Ten connected maps, villagers, shops, forges, inns (respawn point), 15 quests including a hidden one
- World map, bestiary, levels to 100, stats, gear, weapon mastery, a dragon boss and a unique forest spirit

## Not built yet
- Choosing a class at creation, class skills, parry and block (see `docs/CLASS_WEAPON_PLAN.md`)
- Sound, music and a settings screen
- Art is drawn by code and is simpler than the mockups

## Known limits
- No trusted game server. Damage, loot, EXP and quest rewards are worked out on the player's device,
  so a determined cheater can change them. The database rules only limit who can write what.
- World chat and whispers use a 1-second limit and a small word filter. Reports are only visible in the
  Firebase console (Realtime Database > reports).
- Blocked players are remembered on that device only.
- If the host's phone goes to the background, shared monsters pause for others until it returns or leaves.

Updating from an earlier version: see `docs/UPDATE_STAGE_7.md`.
