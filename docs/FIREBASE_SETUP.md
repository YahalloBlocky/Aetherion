# Firebase setup (free Spark plan, no card)

1. Go to console.firebase.google.com, create a project. Analytics is not needed.
2. Build > Authentication > Get started > Sign-in method > enable Email/Password.
3. Build > Firestore Database > Create database > Production mode > pick a location near your players
   (for the Philippines, asia-southeast1 Singapore). The location cannot be changed later.
4. Firestore > Rules tab: replace everything with the contents of `firestore.rules`, then Publish.
5. Project settings (gear) > General > Your apps > Web (</>) > register the app.
   Copy apiKey, authDomain, projectId and appId into `js/firebase-config.js`.
6. After deploying to Vercel: Authentication > Settings > Authorized domains > add your vercel.app address.

## Multiplayer (Realtime Database)
1. Build > Realtime Database > Create database > Singapore > locked mode.
2. Rules tab: replace everything with `database.rules.json`, then Publish.
3. Copy the database address shown on the Data tab (starts with https://) into `databaseURL`
   in `js/firebase-config.js`.
4. Open the game on two devices with two different accounts. Each should see the other move,
   and the top-left box should say "Online · 2 here". Close one: it disappears on the other.

## Test
- Create account A and a character. Log out. Create account B with a different look.
- Log back into A: the first character must return.
- Open the game on a second device and log into A: same character.
