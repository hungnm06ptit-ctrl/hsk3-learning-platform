import { config } from './config.js';
import { FirestoreStore } from './db/firestoreStore.js';
import { createApp } from './app.js';

async function start() {
  const store = FirestoreStore.createDefault();
  const app = createApp(store);

  app.listen(config.port, config.host, () => {
    console.log(`[HSK 3.0 Backend] Listening on http://localhost:${config.port}`);
  });

  // Warm/seed curriculum_catalog asynchronously on startup so Cloud Run startup probe passes immediately
  store
    .getCatalog()
    .then((c) => {
      console.log(
        `[HSK 3.0 Catalog Ready] lessons=${c.lessons.length} vocab=${c.vocabulary.length} grammar=${c.grammar.length} chars=${c.characters.length}`
      );
    })
    .catch((err) => {
      console.error('[HSK 3.0 Catalog Warmup Warning]', err?.message || err);
    });
}

start().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
