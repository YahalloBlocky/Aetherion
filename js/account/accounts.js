// Register, log in, log out. Firebase stores the password safely; we never see or save it.
Aether.accounts = {
  onChange(callback) { Aether.firebase.auth.onAuthStateChanged(callback); },
  register(email, password) { return Aether.firebase.auth.createUserWithEmailAndPassword(email, password); },
  login(email, password) { return Aether.firebase.auth.signInWithEmailAndPassword(email, password); },
  logout() { return Aether.firebase.auth.signOut(); },
  resetPassword(email) { return Aether.firebase.auth.sendPasswordResetEmail(email); },

  // Turns Firebase error codes into plain sentences.
  explain(error) {
    const messages = {
      'auth/invalid-email': 'That email address is not valid.',
      'auth/email-already-in-use': 'That email already has an account. Log in instead.',
      'auth/weak-password': 'Use a password with at least 6 characters.',
      'auth/invalid-credential': 'Wrong email or password.',
      'auth/wrong-password': 'Wrong email or password.',
      'auth/user-not-found': 'Wrong email or password.',
      'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
      'auth/network-request-failed': 'No connection. Check your internet.',
      'auth/operation-not-allowed': 'Email sign-in is turned off in the Firebase console.',
      'permission-denied': 'The database refused this. Check that firestore.rules are published.',
      'unavailable': 'Cannot reach the database. Check your internet.',
      'resource-exhausted': 'Firebase\'s free daily limit is used up. It resets tomorrow.'
    };
    return messages[error.code] || error.message || 'Something went wrong.';
  }
};
