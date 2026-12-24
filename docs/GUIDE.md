# Beginner guide

## Files
| File | Job |
|---|---|
| index.html | The page, buttons and menu; loads the scripts in order |
| css/style.css | Look of the on-screen interface |
| js/config.js | Numbers to tweak (speed, dodge, camera) |
| js/engine/input.js | Keyboard and mouse; one movement vector for all devices |
| js/engine/touch.js | The two joysticks |
| js/engine/camera.js | Follows the player |
| js/world/tiles.js | Draws temporary art |
| js/world/map.js | Map layout and collision (`isBlocked`) |
| js/entities/sprites.js | Character layers from colors |
| js/entities/player.js | `Player` class: move, dodge, aim, animate |
| js/combat/data.js | Weapon and skill numbers |
| js/combat/combat.js | Attacks, hit checks, dummies |
| js/monsters/data.js | Monster stats, attacks and spawn points |
| js/monsters/monsters.js | Monster AI, warnings, loot |
| js/progress/items.js | Every item |
| js/progress/progress.js | Level, stats, bag, equipment, mastery |
| js/progress/save.js | Saving |
| js/ui/panel.js | Status, Inventory, Equipment, Skills screens |
| js/engine/pointers.js | Finger and mouse presses |
| js/ui/controls.js | Attack and skill buttons, hold-drag-release |
| js/ui/hud.js | Bars and minimap |
| js/ui/menu.js | Pause menu |
| js/ui/screens.js | Login and character creation screens |
| js/firebase-config.js | Your Firebase settings |
| js/net/firebase.js | Loads and starts Firebase |
| js/net/multiplayer.js | Sends your movement, draws other players |
| database.rules.json | Permissions for multiplayer data |
| js/account/accounts.js | Register, login, logout |
| js/account/characters.js | Load and create the one character per account |
| firestore.rules | Server-side permissions |
| js/main.js | Game loop: input, update, draw |

`Aether` is one shared object every file adds to, so files can find each other.

## Game loop
Logic runs in fixed steps of 1/120 second, so speed is the same on slow and fast devices.
Drawing blends between the last two steps, so motion looks smooth.

## Movement
1. Input gives a direction with length 0 to 1.
2. Velocity moves toward `direction x speed` (acceleration).
3. X moves first, then Y. If one is blocked you slide along the wall.

## Jumping
`z` is height above the ground. In `map.js`, tile value 1 is a wall and 2 is low (jumpable).
Boss leg attacks will miss when `player.z` is high enough, like `js/world/practice.js`.

## Aiming
The aim is one angle. Mouse: angle from your character to the cursor. Phone: the right stick.
If neither is used, you aim where you walk. Stage 4 attacks will use this same angle.

## Changing things
- Faster running: edit `RUN_SPEED` in config.js.
- New house: add a `house('red', x, y)` line in map.js (x and y are tile numbers).
- New colors: edit `Aether.defaultAppearance` in sprites.js.

## Saving a character
Login gives a user ID. The character lives in Firestore at `characters/<userID>`. It is loaded at login
and written once at creation. If loading fails, the game shows an error and never creates a new one.

## Multiplayer
You send a short text like `472,368,90,2,1` (x, y, aim, jump count, dodge count), at most 5 times a
second and only when it changes. Others are drawn about a quarter second in the past and slide
between the two newest positions (interpolation). `onDisconnect` removes you if your connection drops.

Combat and progress saving are not written yet; this guide grows with them.

## Combat
Every attack is a shape: an arc (melee), a moving projectile, a line or a circle. A hit counts only
if that shape touches the target. To add a weapon, copy a line in `js/combat/data.js`.

## Monsters
Each monster is in one state: idle, wander, chase, windup, strike, recover, return or dead.
To add one, copy an entry in `js/monsters/data.js`, add a spawn line, and add its drawing in `draw`.

## Saving
One document per account is overwritten: after important events (a few seconds later), every minute if
something changed, and with Save Game. "Game saved" appears only after the database confirms.

## World, quests and social (stages 6 and 7)
- `js/world/map.js`: every map is one entry in `Aether.maps` (size, ground, exits, houses, monsters, people, props).
- `js/world/content.js`: people, shop stock, forge recipes and quests. To add a quest, copy one line.
- `js/world/tiles.js`: all scenery art. `js/entities/sprites.js`: character art.
- `js/progress/quests.js`: quest progress, discovered places and bestiary counts (saved with your character).
- `js/ui/town.js`: talk, shop, quest, map, bestiary and social screens. `js/ui/chat.js`: the chat box.
- `js/net/social.js`: chat, party, friends, block and report.
- Shared monsters: the first player on a map is the "host" and runs the monsters (`js/net/multiplayer.js`).
  Others send their damage to the host. Each player checks for themselves whether they were hit.
