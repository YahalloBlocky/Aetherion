# Update: classes, parry, settings

## What changed
- Menus no longer pause the world. Your controls stop; monsters keep going.
- Tap the minimap for the world map, or the quest box for quests.
- Settings tab (menu > Settings, or P): move buttons, size, visibility, display options.
- Show / Hide on the password box.
- 8 classes, chosen once. Each has a weapon, a stat bonus and 3 skills (js/progress/classes.js,
  js/combat/data.js). Any class can equip any weapon; weapon mastery is kept.
- Characters made earlier choose a class the next time they enter. Level and items are kept,
  and points spent on the old three skills are returned.
- Parry (Q or the Parry button): tap just before a gold-edged attack to deflect it and stun.
  Hold to block (costs stamina). Ground waves and falling magic cannot be parried.

## Adding or changing things
- A skill: one `add(...)` line in js/combat/data.js.
- A class: one `add(...)` line in js/progress/classes.js.

## Limits
- Each device judges its own parries, blocks and heals, so a modified client could cheat.
- Mastery only raises damage for now; it unlocks no new moves yet.
- No extra unlockable skills, class quests, greatsword, axe, crossbow or spellbook yet.

## Updating your deployment
Keep your own js/firebase-config.js, replace everything else, then redeploy.
The database rules did not change in this update.
