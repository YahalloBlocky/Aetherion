# Update: new characters, conversations and controls

| Change | Where the code is |
|---|---|
| New character art and attack animation | js/entities/sprites.js, js/entities/player.js |
| Change your look: Menu > Equipment > Change look | js/ui/panel.js |
| Keyboard and mouse bindings (Settings) | js/engine/keys.js |
| Movable Cancel zone (Settings > Edit layout) | js/ui/settings.js |
| Conversations | js/ui/dialogue.js, words in js/world/talk.js |
| Chests, crates, barrels, ore, crystals | js/world/gathering.js (rewards and refill times) |
| Monsters chase longer and heal slowly | js/monsters/monsters.js |

Plain rocks and bushes are scenery. Anything with a twinkle can be collected.
Refill times are stored in your own save, so each player has their own chests.
Like other rewards without a game server, a determined cheater could change them.

Database rules did not change in this update.

## Still not built
World design document and interiors, unlockable skills, hotbar, passives, class quests,
greatsword, axe, crossbow, spellbook, mastery unlocks, sound.
