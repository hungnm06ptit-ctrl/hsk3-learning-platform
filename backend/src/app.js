import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { createAuthRouter } from './routes/auth.js';
import { createOverviewRouter } from './routes/overview.js';
import { createLessonsRouter } from './routes/lessons.js';
import { createVocabularyRouter } from './routes/vocabulary.js';
import { createGrammarRouter } from './routes/grammar.js';
import { createCharactersRouter } from './routes/characters.js';
import { createFlashcardsRouter } from './routes/flashcards.js';
import { createBookmarksRouter } from './routes/bookmarks.js';
import { createQuizRouter } from './routes/quiz.js';

export function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const counts = {
      lessons: db.get('SELECT COUNT(*) AS c FROM lessons').c,
      vocabulary: db.get('SELECT COUNT(*) AS c FROM vocabulary').c,
      grammar: db.get('SELECT COUNT(*) AS c FROM grammar_points').c,
      characters: db.get('SELECT COUNT(*) AS c FROM characters').c,
    };
    res.json({ status: 'ok', service: 'hsk3-learning-backend', counts });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/overview', createOverviewRouter(db));
  app.use('/api/lessons', createLessonsRouter(db));
  app.use('/api/vocabulary', createVocabularyRouter(db));
  app.use('/api/grammar', createGrammarRouter(db));
  app.use('/api/characters', createCharactersRouter(db));
  app.use('/api/flashcards', createFlashcardsRouter(db));
  app.use('/api/bookmarks', createBookmarksRouter(db));
  app.use('/api/quiz', createQuizRouter(db));

  // Serve production frontend bundle if built
  if (fs.existsSync(config.frontendDistDir)) {
    app.use(express.static(config.frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(config.frontendDistDir, 'index.html'));
    });
  }

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Lỗi máy chủ nội bộ. Vui lòng thử lại.' });
  });

  return app;
}
