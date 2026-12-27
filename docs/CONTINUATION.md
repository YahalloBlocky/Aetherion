# Continuation notes (last updated 2026-12-27)

The goal is the "Complete the game" brief. Do not restart. Continue from "Still missing".

## Tested
In a simulated browser (phone, small phone and computer sizes) with a local stand-in for Firebase.
- All 28 story chapters complete in order from level 1, triggering quest steps by script.
- Story boss fights with a warrior bot: all winnable with dodging in about 1 to 3 minutes; without
  dodging the last two bosses won. Other classes and ranged weapons were not balance-tested.
- Every map loads, every monster's attacks run, every skill and sound plays without errors.
- Save and reload, reset, coach travel, potions, fishing, arena trial, bag limit.
- Two players: movement, chat, friends, party, block, shared monsters, host change, PvP and safe towns.
- Database rules were last checked with a rules simulator; they have not changed since.

NOT tested: a real phone for this build, real Firebase, Vercel, a full playthrough by hand,
how the sound actually sounds.

## Still missing from the brief
- About 51 more monster kinds (brief: about 100).
- Art is drawn by code and is simpler than the reference images. Matching them needs image files.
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
- A browser game cannot close its own tab; "Exit" explains that.

## Reference images
Uploaded by the owner as zips. They are not inside this project folder; keep a copy of them.
