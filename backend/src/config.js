import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_ROOT = path.resolve(__dirname, '..');
export const REPO_ROOT = path.resolve(BACKEND_ROOT, '..');

function loadFirebaseAppletConfig() {
  const cfgPath = path.join(REPO_ROOT, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    try {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    } catch {
      return {};
    }
  }
  return {};
}

const firebaseConfig = loadFirebaseAppletConfig();

export const config = {
  port: Number(process.env.PORT || 8080),
  host: process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1',
  projectId: process.env.GOOGLE_CLOUD_PROJECT || firebaseConfig.projectId || 'imposing-oath-061wv',
  firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID || firebaseConfig.firestoreDatabaseId || 'hsk3-learning-db',
  seedDir: path.join(BACKEND_ROOT, 'data', 'seed'),
  frontendDistDir: path.join(REPO_ROOT, 'frontend', 'dist'),
};
