import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_ROOT = path.resolve(__dirname, '..');

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'hsk3-learning-platform-dev-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  dbPath: process.env.DB_PATH || path.join(BACKEND_ROOT, 'data', 'hsk3.db'),
  seedDir: path.join(BACKEND_ROOT, 'data', 'seed'),
  frontendDistDir: path.resolve(BACKEND_ROOT, '..', 'frontend', 'dist'),
};
