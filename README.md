# Aetherion

A 2D pixel-art fantasy action RPG with online play, running in the browser.

## Run it on your computer
Unzip, then double-click `Aetherion/index.html`. No install, no server. Without Firebase
settings you play alone and the character is saved in that browser.

## Controls
- Phone (hold it sideways): left stick moves, right stick aims. Buttons attack, use skills,
  dodge, jump, parry, drink a potion. A button appears to talk, open, mine or fish.
- Computer: WASD or arrows move, Shift walks, mouse aims, left click attacks, 1-3 skills,
  Q parry, Space dodge, F jump, R potion, E talk, Esc menu. Change them in Settings.

## Put it online with Vercel
1. Create a GitHub repository and upload the contents of this folder (index.html at the top level).
2. On vercel.com choose Add New > Project and import the repository.
3. Framework preset "Other", no build command, then Deploy.
4. In Firebase: Authentication > Settings > Authorized domains > add your vercel.app address.

No environment variables are needed. The values in `js/firebase-config.js` are public
identifiers. Never put a service account key in this project.

## Firebase
Follow `docs/FIREBASE_SETUP.md` (free Spark plan). Updating a copy you already deployed:
1. Keep your own `js/firebase-config.js`. The one in the zip is empty.
2. Publish both `firestore.rules` and `database.rules.json`.
3. Redeploy and have every player reload.

## Test multiplayer
1. Open your deployed address on two devices and make two accounts.
2. Stand in the same area. Check that you see each other, chat, invite to a party, and hit
   the same monster.
3. Leave a town together: player versus player only works in wild areas.

## What is in the game
- Title screen, character creation, 8 classes, weapon skills and mastery, parry and block
- A main story of 28 chapters in four acts and an epilogue, side, hidden and night quests
- 15 settlements with interiors, wild areas, 9 dungeons, 49 kinds of monster including bosses
- Shops, forge, bank, healer, inns, fishing, an arena target trial, library books
- Day and night, made-by-code music and sound, chat, party, friends, PvP in the wild

See `docs/CONTINUATION.md` for what is missing, what was tested and known limits.
