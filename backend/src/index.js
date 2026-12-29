import { config } from './config.js';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

async function start() {
  const db = await getDb();
  await seedDatabase(db);
  const app = createApp(db);

  app.listen(config.port, () => {
    console.log(`[HSK 3.0 Backend] Listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});
