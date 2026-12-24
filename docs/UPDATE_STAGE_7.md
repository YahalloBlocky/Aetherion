# Updating to this version

1. **Keep your own `js/firebase-config.js`.** The one in this zip is empty. Copy yours back in
   (or copy every other file over your folder).
2. Firestore > Rules: paste the new `firestore.rules`, Publish.
3. Realtime Database > Rules: paste the new `database.rules.json`, Publish.
4. Deploy again. Everyone should reload, so all players run the same version.

"Reset character" (in the Menu) also needs the new `firestore.rules`.
Without steps 2 and 3, saving, chat, party and shared monsters are refused.
