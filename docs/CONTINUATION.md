# Continuation notes (last updated 2026-12-27)

The goal is the "Complete the game" brief. Do not restart. Continue from "Still missing".

## To update a deployed copy
1. Keep your own js/firebase-config.js (the one in this zip is empty).
2. Publish BOTH rule files: firestore.rules and database.rules.json.
3. Redeploy and have every player reload.

## Done
- Title screen, one-page character creation, wood-and-gold menus, computer hotbar.
- 8 classes, weapon skills by mastery, parry and block, PvP in the wild (towns are safe).
- 15 settlements with building interiors, wild areas, 9 dungeons, world map.
- 49 kinds of monster (including bosses), 58 quests with a main story, quest journal.
- Day and night, synthesized sound and music, bank, temple healer, inventory sort/discard.
- Multiplayer: shared monsters, chat, party, friends.

## Tested
Simulated browser (phone and computer sizes) with a local stand-in for Firebase.
Database rules were checked with a rules simulator. Every map loads, every monster runs its
attacks, and 50 of 58 quests complete by script (the rest are other classes' trials and one
hidden quest). Quest steps were triggered by script, not played through by walking and fighting.
NOT tested: a real phone, real Firebase, Vercel, difficulty and balance, how the sound actually sounds.

## Still missing from the brief
- About 51 more monster kinds (brief: about 100).
- Villagers have no day/night routines; no night-only quests.
- Auction house is a fixed-price shop. Library, arena and throne room have people but no features.
- No credits screen. A browser game cannot have an "Exit" button.
- No separate PvP balance beyond half damage and a damage cap. No bounty system (not approved).
- World design document.
- Art is drawn by code and is simpler than the reference images. Matching them needs image files.

## Security limits
There is no game server, so a player who edits the code in their own browser can cheat
(damage, EXP, gold, items, PvP hits). Rules limit who can write what, not whether it was earned.
A real fix needs a trusted server: ask the owner before adding anything paid.

## Reference images
Uploaded by the owner as zips. They are not inside this project folder; keep a copy of them.
