// Loads the Firebase SDK only when a config has been pasted in.
Aether.firebase = {
  VERSION: '13.5.1',
  isConfigured() { const c = Aether.firebaseConfig; return !!(c && c.apiKey && c.projectId); },

  loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve;
      s.onerror = () => reject(new Error('Could not download Firebase. Check your internet and reload.'));
      document.head.appendChild(s);
    });
  },

  async init() {
    const base = `https://www.gstatic.com/firebasejs/${this.VERSION}/firebase-`;
    await this.loadScript(base + 'app-compat.js');
    await this.loadScript(base + 'auth-compat.js');
    await this.loadScript(base + 'firestore-compat.js');
    if (Aether.firebaseConfig.databaseURL) await this.loadScript(base + 'database-compat.js');
    firebase.initializeApp(Aether.firebaseConfig);
    this.auth = firebase.auth();
    this.db = firebase.firestore();
  }
};
