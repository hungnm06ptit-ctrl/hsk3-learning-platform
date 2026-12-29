import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';

export function createOverviewRouter(db) {
  const router = Router();

  router.get('/', optionalAuth, (req, res) => {
    const totals = {
      vocabTotal: db.get('SELECT COUNT(*) AS c FROM vocabulary').c,
      vocabLevel3: db.get('SELECT COUNT(*) AS c FROM vocabulary WHERE level = 3').c,
      vocabNewIn30: db.get("SELECT COUNT(*) AS c FROM vocabulary WHERE level = 3 AND change_type = 'new'").c,
      grammarTotal: db.get('SELECT COUNT(*) AS c FROM grammar_points').c,
      grammarLevel3: db.get('SELECT COUNT(*) AS c FROM grammar_points WHERE level = 3').c,
      charsTotal: db.get('SELECT COUNT(*) AS c FROM characters').c,
      writingCharsLevel3: db.get('SELECT COUNT(*) AS c FROM characters WHERE writing_level = 3').c,
      lessonsTotal: db.get('SELECT COUNT(*) AS c FROM lessons').c,
    };

    const userId = req.user?.id || null;
    if (!userId) {
      const nextLesson = db.get('SELECT * FROM lessons ORDER BY lesson_order ASC LIMIT 1');
      return res.json({
        authenticated: false,
        totals,
        progress: {
          vocabMasteredL3: 0,
          vocabLearningL3: 0,
          vocabMasteredAll: 0,
          grammarMasteredL3: 0,
          charsMasteredL3: 0,
          dueFlashcards: 0,
          bookmarksCount: 0,
          todayActions: 0,
          dailyGoal: 25,
          streakDays: 0,
        },
        heatmap: buildEmptyHeatmap(14),
        recommendedLesson: nextLesson ? formatLessonBrief(nextLesson) : null,
        recentAttempts: [],
      });
    }

    const user = db.get('SELECT * FROM users WHERE id = ?', [userId]);
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    const vocabMasteredL3 = db.get(
      `SELECT COUNT(*) AS c FROM user_vocab_progress uvp
       JOIN vocabulary v ON v.id = uvp.vocab_id
       WHERE uvp.user_id = ? AND v.level = 3 AND uvp.status = 'mastered'`,
      [userId]
    ).c;

    const vocabLearningL3 = db.get(
      `SELECT COUNT(*) AS c FROM user_vocab_progress uvp
       JOIN vocabulary v ON v.id = uvp.vocab_id
       WHERE uvp.user_id = ? AND v.level = 3 AND uvp.status = 'learning'`,
      [userId]
    ).c;

    const vocabMasteredAll = db.get(
      `SELECT COUNT(*) AS c FROM user_vocab_progress WHERE user_id = ? AND status = 'mastered'`,
      [userId]
    ).c;

    const grammarMasteredL3 = db.get(
      `SELECT COUNT(*) AS c FROM user_grammar_progress ugp
       JOIN grammar_points g ON g.id = ugp.grammar_id
       WHERE ugp.user_id = ? AND g.level = 3 AND ugp.status = 'mastered'`,
      [userId]
    ).c;

    const charsMasteredL3 = db.get(
      `SELECT COUNT(*) AS c FROM user_char_progress ucp
       JOIN characters c ON c.char = ucp.char
       WHERE ucp.user_id = ? AND c.writing_level = 3 AND ucp.mastered = 1`,
      [userId]
    ).c;

    const dueFlashcards = db.get(
      `SELECT COUNT(*) AS c FROM user_vocab_progress
       WHERE user_id = ? AND next_review_at IS NOT NULL AND next_review_at <= ?`,
      [userId, nowIso]
    ).c;

    const bookmarksCount = db.get(
      'SELECT COUNT(*) AS c FROM user_bookmarks WHERE user_id = ?',
      [userId]
    ).c;

    const todayLog = db.get(
      'SELECT actions_count FROM study_logs WHERE user_id = ? AND study_date = ?',
      [userId, today]
    );

    // Build 14-day study heatmap
    const logRows = db.all(
      'SELECT study_date, actions_count, reviews_count, quizzes_count FROM study_logs WHERE user_id = ? ORDER BY study_date DESC LIMIT 21',
      [userId]
    );
    const logMap = new Map(logRows.map((r) => [r.study_date, r]));
    const heatmap = buildEmptyHeatmap(14).map((slot) => {
      const hit = logMap.get(slot.date);
      return hit
        ? {
            date: slot.date,
            actions: hit.actions_count,
            reviews: hit.reviews_count,
            quizzes: hit.quizzes_count,
          }
        : slot;
    });

    // Find first incomplete lesson as recommended next lesson
    const lessons = db.all('SELECT * FROM lessons ORDER BY lesson_order ASC');
    let recommendedLesson = lessons[0];
    for (const l of lessons) {
      const doneCount = db.get(
        `SELECT COUNT(*) AS c FROM user_vocab_progress uvp
         JOIN vocabulary v ON v.id = uvp.vocab_id
         WHERE uvp.user_id = ? AND v.lesson_id = ? AND uvp.status = 'mastered'`,
        [userId, l.id]
      ).c;
      if (doneCount < l.vocab_count) {
        recommendedLesson = { ...l, masteredVocab: doneCount };
        break;
      }
    }

    const recentAttempts = db.all(
      `SELECT id, mode, level, lesson_id, total_questions, correct_count, score_percent, duration_seconds, created_at
       FROM quiz_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 6`,
      [userId]
    );

    return res.json({
      authenticated: true,
      totals,
      progress: {
        vocabMasteredL3,
        vocabLearningL3,
        vocabMasteredAll,
        grammarMasteredL3,
        charsMasteredL3,
        dueFlashcards,
        bookmarksCount,
        todayActions: todayLog?.actions_count || 0,
        dailyGoal: user?.daily_goal || 25,
        streakDays: user?.streak_days || 0,
      },
      heatmap,
      recommendedLesson: recommendedLesson ? formatLessonBrief(recommendedLesson) : null,
      recentAttempts,
    });
  });

  return router;
}

function buildEmptyHeatmap(days) {
  const list = [];
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now - i * 86400 * 1000).toISOString().slice(0, 10);
    list.push({ date, actions: 0, reviews: 0, quizzes: 0 });
  }
  return list;
}

function formatLessonBrief(l) {
  return {
    id: l.id,
    slug: l.slug,
    order: l.lesson_order,
    unit: l.unit,
    title: l.title,
    titleZh: l.title_zh,
    description: l.description,
    vocabCount: l.vocab_count,
    grammarCount: l.grammar_count,
    writingCharCount: l.writing_char_count,
    masteredVocab: l.masteredVocab || 0,
  };
}
