import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { computeSm2, recordStudyActivity } from '../services/srs.js';

function mapCard(row) {
  return {
    id: row.id,
    no: row.no,
    hanzi: row.hanzi,
    traditional: row.traditional,
    pinyin: row.pinyin,
    pinyinNumbered: row.pinyin_numbered,
    level: row.level,
    pos: row.pos,
    vi: row.vi,
    en: row.en,
    exampleZh: row.example_zh,
    examplePinyin: row.example_pinyin,
    exampleEn: row.example_en,
    exampleCloze: row.example_cloze,
    tonePattern: row.tone_pattern,
    lessonId: row.lesson_id,
    change: row.change_type,
    srs: {
      status: row.uvp_status || 'new',
      repetitions: row.repetitions || 0,
      intervalDays: row.interval_days || 0,
      easeFactor: row.ease_factor || 2.5,
      lapses: row.lapses || 0,
      nextReviewAt: row.next_review_at || null,
    },
  };
}

export function createFlashcardsRouter(db) {
  const router = Router();

  router.get('/due', optionalAuth, (req, res) => {
    const { level = '3', lessonId = '', deck = 'mixed', limit = '20' } = req.query;
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 5), 50);
    const userId = req.user?.id || null;
    const nowIso = new Date().toISOString();

    const scopeWhere = [];
    const scopeParams = [];
    if (lessonId) {
      scopeWhere.push('v.lesson_id = ?');
      scopeParams.push(Number(lessonId));
    } else if (level && level !== 'all') {
      scopeWhere.push('v.level = ?');
      scopeParams.push(Number(level));
    }
    const scopeSql = scopeWhere.length ? `AND ${scopeWhere.join(' AND ')}` : '';

    if (!userId) {
      const rows = db.all(
        `SELECT v.* FROM vocabulary v WHERE 1=1 ${scopeSql} ORDER BY RANDOM() LIMIT ?`,
        [...scopeParams, safeLimit]
      );
      return res.json({
        cards: rows.map(mapCard),
        counts: { due: 0, newAvailable: rows.length, totalSession: rows.length },
      });
    }

    let dueRows = [];
    let newRows = [];

    if (deck === 'bookmarked') {
      const rows = db.all(
        `SELECT v.*, uvp.status AS uvp_status, uvp.repetitions, uvp.interval_days, uvp.ease_factor, uvp.lapses, uvp.next_review_at
         FROM user_bookmarks b
         JOIN vocabulary v ON v.id = b.item_id
         LEFT JOIN user_vocab_progress uvp ON uvp.vocab_id = v.id AND uvp.user_id = ?
         WHERE b.user_id = ? AND b.item_type = 'vocab'
         ORDER BY COALESCE(uvp.next_review_at, '1970-01-01') ASC
         LIMIT ?`,
        [userId, userId, safeLimit]
      );
      return res.json({
        cards: rows.map(mapCard),
        counts: { due: rows.length, newAvailable: 0, totalSession: rows.length },
      });
    }

    if (deck !== 'new') {
      dueRows = db.all(
        `SELECT v.*, uvp.status AS uvp_status, uvp.repetitions, uvp.interval_days, uvp.ease_factor, uvp.lapses, uvp.next_review_at
         FROM user_vocab_progress uvp
         JOIN vocabulary v ON v.id = uvp.vocab_id
         WHERE uvp.user_id = ? AND uvp.next_review_at IS NOT NULL AND uvp.next_review_at <= ? ${scopeSql}
         ORDER BY uvp.next_review_at ASC
         LIMIT ?`,
        [userId, nowIso, ...scopeParams, safeLimit]
      );
    }

    const remaining = safeLimit - dueRows.length;
    if (remaining > 0 && deck !== 'due') {
      newRows = db.all(
        `SELECT v.*
         FROM vocabulary v
         LEFT JOIN user_vocab_progress uvp ON uvp.vocab_id = v.id AND uvp.user_id = ?
         WHERE uvp.vocab_id IS NULL ${scopeSql}
         ORDER BY v.no ASC
         LIMIT ?`,
        [userId, ...scopeParams, remaining]
      );
    }

    const combined = [...dueRows, ...newRows];
    // If user finished everything in scope, allow reviewing upcoming cards
    if (combined.length === 0) {
      const fallback = db.all(
        `SELECT v.*, uvp.status AS uvp_status, uvp.repetitions, uvp.interval_days, uvp.ease_factor, uvp.lapses, uvp.next_review_at
         FROM vocabulary v
         LEFT JOIN user_vocab_progress uvp ON uvp.vocab_id = v.id AND uvp.user_id = ?
         WHERE 1=1 ${scopeSql}
         ORDER BY COALESCE(uvp.next_review_at, '9999-12-31') ASC
         LIMIT ?`,
        [userId, ...scopeParams, safeLimit]
      );
      return res.json({
        cards: fallback.map(mapCard),
        counts: { due: 0, newAvailable: 0, totalSession: fallback.length, reviewAhead: true },
      });
    }

    return res.json({
      cards: combined.map(mapCard),
      counts: { due: dueRows.length, newAvailable: newRows.length, totalSession: combined.length },
    });
  });

  const reviewSchema = z.object({
    vocabId: z.string().min(1),
    rating: z.number().int().min(0).max(3),
  });

  router.post('/review', requireAuth, (req, res) => {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Đánh giá thẻ không hợp lệ.' });
    }
    const { vocabId, rating } = parsed.data;
    const word = db.get('SELECT id FROM vocabulary WHERE id = ?', [vocabId]);
    if (!word) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

    const userId = req.user.id;
    const current = db.get('SELECT * FROM user_vocab_progress WHERE user_id = ? AND vocab_id = ?', [userId, vocabId]);
    const next = computeSm2(current, rating);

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
        vocabId,
        next.status,
        next.repetitions,
        next.interval_days,
        next.ease_factor,
        next.lapses,
        next.next_review_at,
      ]
    );

    recordStudyActivity(db, userId, { actions: 1, reviews: 1 });

    return res.json({
      vocabId,
      srs: {
        status: next.status,
        repetitions: next.repetitions,
        intervalDays: next.interval_days,
        easeFactor: next.ease_factor,
        lapses: next.lapses,
        nextReviewAt: next.next_review_at,
      },
    });
  });

  router.get('/stats', optionalAuth, (req, res) => {
    const userId = req.user?.id || null;
    const totalL3 = db.get('SELECT COUNT(*) AS c FROM vocabulary WHERE level = 3').c;
    if (!userId) {
      return res.json({ due: 0, learning: 0, mastered: 0, unseenL3: totalL3 });
    }
    const nowIso = new Date().toISOString();
    const due = db.get(
      'SELECT COUNT(*) AS c FROM user_vocab_progress WHERE user_id = ? AND next_review_at IS NOT NULL AND next_review_at <= ?',
      [userId, nowIso]
    ).c;
    const learning = db.get(
      "SELECT COUNT(*) AS c FROM user_vocab_progress WHERE user_id = ? AND status = 'learning'",
      [userId]
    ).c;
    const mastered = db.get(
      "SELECT COUNT(*) AS c FROM user_vocab_progress WHERE user_id = ? AND status = 'mastered'",
      [userId]
    ).c;
    const seenL3 = db.get(
      `SELECT COUNT(*) AS c FROM user_vocab_progress uvp
       JOIN vocabulary v ON v.id = uvp.vocab_id
       WHERE uvp.user_id = ? AND v.level = 3`,
      [userId]
    ).c;

    return res.json({ due, learning, mastered, unseenL3: Math.max(0, totalL3 - seenL3) });
  });

  return router;
}
