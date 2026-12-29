import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';

const toggleSchema = z.object({
  itemType: z.enum(['vocab', 'grammar', 'char']),
  itemId: z.string().min(1),
});

export function createBookmarksRouter(db) {
  const router = Router();

  router.get('/', requireAuth, (req, res) => {
    const userId = req.user.id;

    const vocab = db
      .all(
        `SELECT v.id, v.no, v.hanzi, v.pinyin, v.vi, v.en, v.level, v.pos, v.example_zh, v.lesson_id,
                COALESCE(uvp.status, 'new') AS status, b.created_at AS bookmarked_at
         FROM user_bookmarks b
         JOIN vocabulary v ON v.id = b.item_id
         LEFT JOIN user_vocab_progress uvp ON uvp.vocab_id = v.id AND uvp.user_id = ?
         WHERE b.user_id = ? AND b.item_type = 'vocab'
         ORDER BY b.created_at DESC`,
        [userId, userId]
      )
      .map((r) => ({
        id: r.id,
        no: r.no,
        hanzi: r.hanzi,
        pinyin: r.pinyin,
        vi: r.vi,
        en: r.en,
        level: r.level,
        pos: r.pos,
        exampleZh: r.example_zh,
        lessonId: r.lesson_id,
        status: r.status,
        bookmarkedAt: r.bookmarked_at,
      }));

    const grammar = db
      .all(
        `SELECT g.id, g.code, g.title, g.formula, g.category, g.level, g.lesson_id,
                COALESCE(ugp.status, 'new') AS status, COALESCE(ugp.notes, '') AS notes, b.created_at AS bookmarked_at
         FROM user_bookmarks b
         JOIN grammar_points g ON g.id = b.item_id
         LEFT JOIN user_grammar_progress ugp ON ugp.grammar_id = g.id AND ugp.user_id = ?
         WHERE b.user_id = ? AND b.item_type = 'grammar'
         ORDER BY b.created_at DESC`,
        [userId, userId]
      )
      .map((r) => ({
        id: r.id,
        code: r.code,
        title: r.title,
        formula: r.formula,
        category: r.category,
        level: r.level,
        lessonId: r.lesson_id,
        status: r.status,
        notes: r.notes,
        bookmarkedAt: r.bookmarked_at,
      }));

    const characters = db
      .all(
        `SELECT c.char, c.pinyin_json, c.char_level, c.writing_level, c.radical, c.stroke_count,
                COALESCE(ucp.mastered, 0) AS mastered, b.created_at AS bookmarked_at
         FROM user_bookmarks b
         JOIN characters c ON c.char = b.item_id
         LEFT JOIN user_char_progress ucp ON ucp.char = c.char AND ucp.user_id = ?
         WHERE b.user_id = ? AND b.item_type = 'char'
         ORDER BY b.created_at DESC`,
        [userId, userId]
      )
      .map((r) => ({
        char: r.char,
        pinyin: JSON.parse(r.pinyin_json || '[]'),
        charLevel: r.char_level,
        writingLevel: r.writing_level,
        radical: r.radical,
        strokeCount: r.stroke_count,
        mastered: Boolean(r.mastered),
        bookmarkedAt: r.bookmarked_at,
      }));

    // Weak words (high lapses or low ease factor)
    const weakWords = db
      .all(
        `SELECT v.id, v.hanzi, v.pinyin, v.vi, v.level, uvp.lapses, uvp.ease_factor, uvp.status
         FROM user_vocab_progress uvp
         JOIN vocabulary v ON v.id = uvp.vocab_id
         WHERE uvp.user_id = ? AND (uvp.lapses > 0 OR uvp.ease_factor < 2.2)
         ORDER BY uvp.lapses DESC, uvp.ease_factor ASC
         LIMIT 30`,
        [userId]
      )
      .map((r) => ({
        id: r.id,
        hanzi: r.hanzi,
        pinyin: r.pinyin,
        vi: r.vi,
        level: r.level,
        lapses: r.lapses,
        easeFactor: r.ease_factor,
        status: r.status,
      }));

    // Grammar notes written by user
    const notes = db
      .all(
        `SELECT g.id, g.code, g.title, g.formula, ugp.notes, ugp.status, ugp.updated_at
         FROM user_grammar_progress ugp
         JOIN grammar_points g ON g.id = ugp.grammar_id
         WHERE ugp.user_id = ? AND TRIM(ugp.notes) != ''
         ORDER BY ugp.updated_at DESC`,
        [userId]
      )
      .map((r) => ({
        id: r.id,
        code: r.code,
        title: r.title,
        formula: r.formula,
        notes: r.notes,
        status: r.status,
        updatedAt: r.updated_at,
      }));

    return res.json({ vocab, grammar, characters, weakWords, notes });
  });

  router.post('/toggle', requireAuth, (req, res) => {
    const parsed = toggleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dữ liệu đánh dấu không hợp lệ.' });
    }
    const { itemType, itemId } = parsed.data;
    const userId = req.user.id;
    const existing = db.get(
      'SELECT 1 AS ok FROM user_bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?',
      [userId, itemType, itemId]
    );
    if (existing) {
      db.run('DELETE FROM user_bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?', [
        userId,
        itemType,
        itemId,
      ]);
      return res.json({ itemType, itemId, bookmarked: false });
    }
    db.run('INSERT INTO user_bookmarks (user_id, item_type, item_id) VALUES (?, ?, ?)', [
      userId,
      itemType,
      itemId,
    ]);
    return res.json({ itemType, itemId, bookmarked: true });
  });

  return router;
}
