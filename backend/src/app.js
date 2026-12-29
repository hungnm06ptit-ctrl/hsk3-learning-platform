import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createOverviewRouter } from './routes/overview.js';
import { createLessonsRouter } from './routes/lessons.js';
import { createVocabularyRouter } from './routes/vocabulary.js';
import { createGrammarRouter } from './routes/grammar.js';
import { createCharactersRouter } from './routes/characters.js';
import { createFlashcardsRouter } from './routes/flashcards.js';
import { createBookmarksRouter } from './routes/bookmarks.js';
import { createQuizRouter } from './routes/quiz.js';
import { createTextsRouter } from './routes/texts.js';
import { createExamsRouter } from './routes/exams.js';

export function createApp(store) {
  const app = express();
  const auth = createAuthMiddleware(store);

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      res.json({
        status: 'ok',
        service: 'hsk3-learning-backend',
        counts: {
          lessons: catalog.lessons.length,
          vocabulary: catalog.vocabulary.length,
          grammar: catalog.grammar.length,
          characters: catalog.characters.length,
          texts: catalog.texts?.length || 0,
          exams: catalog.exams?.length || 0,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', createAuthRouter(store, auth));
  app.use('/api/overview', createOverviewRouter(store, auth));
  app.use('/api/lessons', createLessonsRouter(store, auth));
  app.use('/api/vocabulary', createVocabularyRouter(store, auth));
  app.use('/api/grammar', createGrammarRouter(store, auth));
  app.use('/api/characters', createCharactersRouter(store, auth));
  app.use('/api/flashcards', createFlashcardsRouter(store, auth));
  app.use('/api/bookmarks', createBookmarksRouter(store, auth));
  app.use('/api/quiz', createQuizRouter(store, auth));
  app.use('/api/texts', createTextsRouter(store, auth));
  app.use('/api/exams', createExamsRouter(store, auth));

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
