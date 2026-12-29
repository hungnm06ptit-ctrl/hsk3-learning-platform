import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { generateQuiz } from '../services/quizEngine.js';
import { computeSm2, recordStudyActivity } from '../services/srs.js';

const generateSchema = z.object({
  mode: z.enum(['vocab', 'cloze', 'listening', 'grammar', 'reorder', 'lesson_test', 'mock_exam']).default('vocab'),
  level: z.number().int().min(1).max(3).optional().default(3),
  lessonId: z.number().int().min(1).max(20).nullable().optional(),
  count: z.number().int().min(5).max(40).optional().default(10),
});

const submitSchema = z.object({
  mode: z.string().min(1),
  level: z.number().int().optional().default(3),
  lessonId: z.number().int().nullable().optional(),
  durationSeconds: z.number().int().min(0).optional().default(0),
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
    .min(1),
});

export function createQuizRouter(db) {
  const router = Router();

  router.post('/generate', optionalAuth, (req, res) => {
    const parsed = generateSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Cấu hình đề luyện tập không hợp lệ.' });
    }
    const quiz = generateQuiz(db, parsed.data);
    return res.json(quiz);
  });

  router.post('/submit', optionalAuth, (req, res) => {
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Bài nộp không hợp lệ.' });
    }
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
    if (req.user?.id) {
      const userId = req.user.id;
      db.transaction(() => {
        const resInsert = db.run(
          `INSERT INTO quiz_attempts
            (user_id, mode, level, lesson_id, total_questions, correct_count, score_percent, duration_seconds, details_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            mode,
            level,
            lessonId ?? null,
            totalQuestions,
            correctCount,
            scorePercent,
            durationSeconds,
            JSON.stringify(sectionBreakdown),
          ]
        );
        attemptId = resInsert.lastInsertRowid;

        // Feed vocab quiz results gently into SRS progress
        for (const q of graded) {
          if (q.vocabId) {
            const existing = db.get('SELECT * FROM user_vocab_progress WHERE user_id = ? AND vocab_id = ?', [
              userId,
              q.vocabId,
            ]);
            const rating = q.isCorrect ? 2 : 0;
            const next = computeSm2(existing, rating);
            db.run(
              `INSERT INTO user_vocab_progress
                (user_id, vocab_id, status, repetitions, interval_days, ease_factor, lapses, next_review_at, last_reviewed_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
               ON CONFLICT(user_id, vocab_id) DO UPDATE SET
                 status = excluded.status,
                 repetitions = excluded.repetitions,
                 interval_days = excluded.interval_days,
                 ease_factor = excluded.ease_factor,
                 lapses = excluded.lapses,
                 next_review_at = excluded.next_review_at,
                 last_reviewed_at = datetime('now')`,
              [
                userId,
                q.vocabId,
                next.status,
                next.repetitions,
                next.interval_days,
                next.ease_factor,
                next.lapses,
                next.next_review_at,
              ]
            );
          }
        }

        recordStudyActivity(db, userId, { actions: Math.min(totalQuestions, 15), quizzes: 1 });
      });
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
      saved: Boolean(req.user?.id),
    });
  });

  router.get('/history', requireAuth, (req, res) => {
    const rows = db.all(
      `SELECT id, mode, level, lesson_id, total_questions, correct_count, score_percent, duration_seconds, details_json, created_at
       FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`,
      [req.user.id]
    );
    const attempts = rows.map((r) => ({
      id: r.id,
      mode: r.mode,
      level: r.level,
      lessonId: r.lesson_id,
      totalQuestions: r.total_questions,
      correctCount: r.correct_count,
      scorePercent: r.score_percent,
      durationSeconds: r.duration_seconds,
      sectionBreakdown: JSON.parse(r.details_json || '[]'),
      createdAt: r.created_at,
    }));
    return res.json({ attempts });
  });

  return router;
}
