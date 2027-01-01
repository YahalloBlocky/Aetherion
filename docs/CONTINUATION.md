# Continuation notes (last updated 2026-12-29)

The goal is the "Complete the game" brief. Do not restart. Continue from "Still missing".

## Tested
In a simulated browser (phone, small phone and computer sizes) with a local stand-in for Firebase.
- All 28 story chapters complete in order from level 1, triggering quest steps by script.
- Story boss fights with a warrior bot: all winnable with dodging in about 1 to 3 minutes; without
  dodging the last two bosses won. Other classes and ranged weapons were not balance-tested.
- Every map loads, every monster's attacks run, every skill and sound plays without errors.
- Save and reload, reset, coach travel, potions, fishing, arena trial, bag limit.
- Two players: movement, chat, friends, party, block, shared monsters, host change, PvP and safe towns.
- After adding the painted art: rooms, walkable routes, dungeon gates, all wild areas, the story
  script and the two-player checks were rerun.
- 2026-12-29 improvement round: layout editor, account settings on a second device, inventory
  drag and drop, villager movement, all 79 skills and their effects, indoor and outdoor UI,
  fullscreen and typing, waking at the rested inn, reconnecting, both database rule sets.
- Database rules were checked with a rules simulator, not on real Firebase. Settings rules in
  firestore.rules were not run through a simulator.

NOT tested: a real phone for this build, real Firebase, Vercel, a full playthrough by hand,
how the sound actually sounds.

## Still missing from the brief
- About 51 more monster kinds (brief: about 100).
- Monsters, villagers, items, custom-look characters and the hidden arena are still drawn by code.
- The UI and title pictures guided the colors and frames; they are not loaded as images.
- Painted pictures look a little soft when zoomed in on a phone.
- Villagers only gather by lamps at night; no full daily schedules.
- No festivals, guild system, player housing or player-to-player trading.
- Auction house is a fixed-price shop. The throne room has no feature of its own.
- Arena is a solo target trial, not fights against other players.
- No gear repair (nothing wears out). No credits screen. No world design document.
- Party frames show name, level, health and area; no party map markers.

## Known limits
- There is no game server. A player who edits the code in their own browser can cheat (damage,
  EXP, gold, items, PvP hits). Rules limit who can write what, not whether it was earned.
  A real fix needs a trusted server: ask the owner before adding anything paid.
- Arena and fishing are local to each player.
- Blocked players are remembered on that device only.
- The sheets have no diagonal drawings. Down-diagonals show the side view and up-diagonals the
  back view. Straight up and down attacks are built from the front and back art.
- Room size is set by ZOOM in js/world/painted.js. Room and neighbor pictures are preloaded.
- The reported squeezed UI inside buildings could not be reproduced. Canvas sizing was hardened.
- Each player sees villagers in their own positions.
- iPhone has no fullscreen for web pages. iPad may leave fullscreen when the keyboard opens.
- A browser game cannot close its own tab; "Exit" explains that.

## Artwork
Made from the owner's uploaded pictures and stored in `img/` (hero, maps, rooms). Keep the original
zips; they are not inside this project folder.
- Where you can walk on each picture is set by hand in `js/art/painted-towns.js`,
  `painted-rooms.js` and `painted-wild.js`. Replacing a picture means redoing its coordinates.

## Latest update (zoom, looks, maps, effects)

- Zoom with two fingers, the + and − buttons, the mouse wheel or the + and − keys.
- Title banners are painted out of the map pictures; more paths are walkable (`js/art/painted-open.js`).
- More character options at creation. Picking a different hairstyle, eye shape or garment separately
  needs drawings of each from the front, side and back.
- Effects and button feedback are in `js/art/juice.js`.
- Not tested on a real phone or real Firebase. The Firebase rules did not change in this update.

## 2026-12-31: village picture design
- New hero puppet (js/art/rig.js, img/rig) is the default "Village hero" look.
- Linden Square (js/world/square.js) is the new start; a gateway in Linden Village joins them.
- Villagers: js/art/folk.js. Monsters and other towns are not yet in the new style.
- Tested in a simulated browser with a Firebase stand-in, not on a real phone.

## 2026-12-31: later the same day
- Linden Square removed; new characters start in Linden Village again.
- Hairstyles and face shapes: js/art/heads.js. Publish firestore.rules (appearance limit raised).

## Linden Village is drawn by code

`js/world/linden.js` (layout, roads, river, walls) and `js/art/kit.js` (buildings, trees, props). Walls come from the drawn objects. Data positions for doors, villagers and lamps still come from `js/art/painted-towns.js`. The other towns, rooms and wild areas still use pictures in `img/`. `img/maps/linden.webp` is no longer loaded.


## Latest changes (outfits and interiors)
- The class only sets stats, skills and the starting weapon. Outfits (`js/art/outfits.js`) are chosen by the player; villagers are dressed by job in `js/art/folk.js`.
- The old alternative "art styles" and their pictures (`img/hero`) were removed.
- All interiors are drawn from floor plans in `js/world/rooms-art.js` (edit `PLANS`). `img/rooms` and `painted-rooms.js` were removed.
- Rooms use the same zoom as outdoors.
