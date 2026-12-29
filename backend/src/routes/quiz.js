import { Router } from 'express';
import { z } from 'zod';
import { generateQuiz } from '../services/quizEngine.js';
import { computeSm2 } from '../services/srs.js';

const generateSchema = z.object({
  mode: z.enum(['vocab', 'cloze', 'listening', 'grammar', 'reorder', 'lesson_test', 'mock_exam']).default('vocab'),
  level: z.number().int().min(1).max(4).optional().default(3),
  lessonId: z.number().int().min(1).max(500).nullable().optional(),
  count: z.number().int().min(5).max(40).optional().default(10),
});

const submitSchema = z.object({
  mode: z.string().min(1).max(32),
  level: z.number().int().min(1).max(4).optional().default(3),
  lessonId: z.number().int().min(1).max(500).nullable().optional(),
  durationSeconds: z.number().int().min(0).max(86400).optional().default(0),
  items: z
    .array(
      z.object({
        qid: z.string(),
        type: z.string(),
        section: z.string().optional(),
        prompt: z.string(),
        userAnswer: z.string(),
        correctAnswer: z.string(),
        explanation: z.string().optional(),
        vocabId: z.string().optional(),
        grammarId: z.string().optional(),
      })
    )
    .min(1)
    .max(100),
});

export function createQuizRouter(store, { optionalAuth, requireAuth }) {
  const router = Router();

  router.post('/generate', optionalAuth, async (req, res, next) => {
    try {
      const parsed = generateSchema.safeParse(req.body || {});
      if (!parsed.success) return res.status(400).json({ error: 'Cấu hình đề luyện tập không hợp lệ.' });
      const catalog = await store.getCatalog();
      const quiz = generateQuiz(catalog, parsed.data);
      return res.json(quiz);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/submit', optionalAuth, async (req, res, next) => {
    try {
      const parsed = submitSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Bài nộp không hợp lệ.' });

      const { mode, level, lessonId, durationSeconds, items } = parsed.data;
      let correctCount = 0;
      const sectionMap = new Map();

      const graded = items.map((item) => {
        const normalizedUser = item.userAnswer.replace(/\s+/g, '').trim();
        const normalizedAns = item.correctAnswer.replace(/\s+/g, '').trim();
        const isCorrect = normalizedUser !== '' && normalizedUser === normalizedAns;
        if (isCorrect) correctCount += 1;

        const sec = item.section || item.type;
        const prev = sectionMap.get(sec) || { section: sec, total: 0, correct: 0 };
        prev.total += 1;
        if (isCorrect) prev.correct += 1;
        sectionMap.set(sec, prev);

        return { ...item, isCorrect };
      });

      const totalQuestions = graded.length;
      const scorePercent = Math.round((correctCount / totalQuestions) * 100);
      const passed = scorePercent >= 60;
      const sectionBreakdown = [...sectionMap.values()].map((s) => ({
        ...s,
        percent: Math.round((s.correct / s.total) * 100),
      }));

      let attemptId = null;
      if (req.user?.uid) {
        const uid = req.user.uid;
        const catalog = await store.getCatalog();
        const attempt = await store.createQuizAttempt(uid, {
          mode,
          level,
          lessonId: lessonId || 0,
          totalQuestions,
          correctCount,
          scorePercent,
          durationSeconds,
          sectionBreakdown,
        });
        attemptId = attempt.id;

        const vocabMap = await store.getUserVocabProgressMap(uid);
        const srsWrites = [];
        const seenVocab = new Set();
        for (const q of graded) {
          if (q.vocabId && !seenVocab.has(q.vocabId)) {
            seenVocab.add(q.vocabId);
            const word = catalog.vocabById.get(q.vocabId);
            if (!word) continue;
            const next = computeSm2(vocabMap.get(q.vocabId), q.isCorrect ? 2 : 0);
            srsWrites.push(
              store.saveVocabProgress(uid, q.vocabId, {
                level: word.level,
                lessonId: word.lesson_id || 0,
                ...next,
              })
            );
          }
        }
        await Promise.all(srsWrites);
        await store.recordStudyActivity(
          uid,
          { actions: Math.min(totalQuestions, 15), quizzes: 1 },
          req.user.displayName
        );
      }

      return res.json({
        attemptId,
        mode,
        totalQuestions,
        correctCount,
        scorePercent,
        passed,
        durationSeconds,
        sectionBreakdown,
        graded,
        saved: Boolean(req.user?.uid),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/history', requireAuth, async (req, res, next) => {
    try {
      const attempts = await store.getUserQuizAttempts(req.user.uid, 30);
      return res.json({ attempts });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
