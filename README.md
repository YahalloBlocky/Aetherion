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

## Settings, inventory and inns
- **Settings > Edit layout**: drag, resize, fade (down to 0%) or hide buttons, joysticks, minimap
  and notifications. Saved separately for landscape and portrait, and to your account.
- **Inventory**: drag to arrange or equip with a mouse. On touch screens, press and hold, then drag.
- **Inns**: resting saves your wake-up point. Logging in puts you there.
- **Fullscreen** starts when you press Play or log in. iPhones don't allow it for web pages; use
  Share > Add to Home Screen.
- **Appearance** is chosen once, at character creation. Equipment can always change.

## What Dexterity does
| Effect | Weapons | Per point | Limit |
|---|---|---|---|
| Attack power | bow, crossbow, daggers | +0.8 | - |
| Attack power | all others | +0.35 | - |
| Attack speed | all | 0.4% faster | attack wait no lower than 25% |
| Steadier damage (the "accuracy" effect) | all | lowest roll +0.3% | lowest roll 99% |
| Projectile speed | non-magic shots | +0.4% | 20% |
| Cheaper dodge (the "evasion" effect) | daggers | -0.5% stamina | 25% |

Critical chance comes from Technique. Dexterity adds to it only with daggers (+0.2% per point)
and bows or crossbows (+0.1%). There are no random misses or automatic dodges: you aim and
dodge yourself. Dexterity from gear and passives counts.

## Put it online with Vercel
1. Create a GitHub repository and upload the contents of this folder (index.html at the top level),
   **including the `img` folder**. It holds the artwork; without it the game looks broken.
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
- Painted art for the class characters, towns, rooms, wild areas, dungeons and world map
- An animated hero with nine hairstyles and six face shapes
- Every villager has their own hat, hair, face and clothes
- Day and night, made-by-code music and sound, chat, party, friends, PvP in the wild

See `docs/CONTINUATION.md` for what is missing, what was tested and known limits.
