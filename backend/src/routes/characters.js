import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { recordStudyActivity } from '../services/srs.js';

function formatChar(c, progMap, bookmarkSet) {
  const p = progMap?.get(c.char);
  return {
    char: c.char,
    pinyin: JSON.parse(c.pinyin_json || '[]'),
    charLevel: c.char_level,
    writingLevel: c.writing_level,
    radical: c.radical,
    strokeCount: c.stroke_count,
    words: JSON.parse(c.words_json || '[]'),
    lessonId: c.lesson_id,
    practicedCount: p?.practiced_count || 0,
    quizPassed: Boolean(p?.quiz_passed),
    mastered: Boolean(p?.mastered),
    bookmarked: bookmarkSet ? bookmarkSet.has(c.char) : false,
  };
}

export function createCharactersRouter(db) {
  const router = Router();

  router.get('/', optionalAuth, (req, res) => {
    const {
      level = 'all',
      writingOnly = 'false',
      search = '',
      lessonId = '',
      radical = '',
      page = '1',
      limit = '60',
    } = req.query;

    const userId = req.user?.id || null;
    const progMap = new Map();
    const bookmarkSet = new Set();

    if (userId) {
      db.all('SELECT * FROM user_char_progress WHERE user_id = ?', [userId]).forEach((r) =>
        progMap.set(r.char, r)
      );
      db.all("SELECT item_id FROM user_bookmarks WHERE user_id = ? AND item_type = 'char'", [userId]).forEach((r) =>
        bookmarkSet.add(r.item_id)
      );
    }

    const where = ['1=1'];
    const params = [];

    if (writingOnly === 'true') {
      if (level && level !== 'all') {
        where.push('writing_level = ?');
        params.push(Number(level));
      } else {
        where.push('writing_level IS NOT NULL');
      }
    } else if (level && level !== 'all') {
      where.push('char_level = ?');
      params.push(Number(level));
    }

    if (lessonId) {
      where.push('lesson_id = ?');
      params.push(Number(lessonId));
    }
    if (radical) {
      where.push('radical = ?');
      params.push(String(radical));
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      where.push('(char LIKE ? OR LOWER(pinyin_json) LIKE ? OR radical LIKE ? OR LOWER(words_json) LIKE ?)');
      params.push(q, q, q, q);
    }

    const rows = db.all(
      `SELECT * FROM characters WHERE ${where.join(' AND ')} ORDER BY writing_level DESC NULLS LAST, char_level DESC, stroke_count ASC, char ASC`,
      params
    );
    const formatted = rows.map((c) => formatChar(c, progMap, bookmarkSet));

    const safeLimit = Math.min(Math.max(Number(limit) || 60, 1), 300);
    const safePage = Math.max(Number(page) || 1, 1);
    const total = formatted.length;
    const totalPages = Math.max(1, Math.ceil(total / safeLimit));
    const offset = (safePage - 1) * safeLimit;
    const items = formatted.slice(offset, offset + safeLimit);

    return res.json({
      items,
      pagination: { page: safePage, limit: safeLimit, total, totalPages },
    });
  });

  router.get('/:char', optionalAuth, (req, res) => {
    const ch = decodeURIComponent(req.params.char);
    const row = db.get('SELECT * FROM characters WHERE char = ?', [ch]);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy chữ Hán này.' });

    const userId = req.user?.id || null;
    const progMap = new Map();
    const bookmarkSet = new Set();
    if (userId) {
      const p = db.get('SELECT * FROM user_char_progress WHERE user_id = ? AND char = ?', [userId, ch]);
      if (p) progMap.set(ch, p);
      const b = db.get("SELECT 1 AS ok FROM user_bookmarks WHERE user_id = ? AND item_type = 'char' AND item_id = ?", [
        userId,
        ch,
      ]);
      if (b) bookmarkSet.add(ch);
    }

    return res.json({ character: formatChar(row, progMap, bookmarkSet) });
  });

  const practiceSchema = z.object({
    passedQuiz: z.boolean().optional(),
    mastered: z.boolean().optional(),
  });

  router.post('/:char/practice', requireAuth, (req, res) => {
    const parsed = practiceSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dữ liệu luyện viết không hợp lệ.' });
    }
    const ch = decodeURIComponent(req.params.char);
    const row = db.get('SELECT char FROM characters WHERE char = ?', [ch]);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy chữ Hán này.' });

    const userId = req.user.id;
    const existing = db.get('SELECT * FROM user_char_progress WHERE user_id = ? AND char = ?', [userId, ch]);
    const practicedCount = (existing?.practiced_count || 0) + 1;
    const quizPassed = parsed.data.passedQuiz ? 1 : existing?.quiz_passed || 0;
    const mastered =
      parsed.data.mastered !== undefined
        ? parsed.data.mastered
          ? 1
          : 0
        : quizPassed && practicedCount >= 2
          ? 1
          : existing?.mastered || 0;

    db.run(
      `INSERT INTO user_char_progress (user_id, char, practiced_count, quiz_passed, mastered, last_practiced_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, char) DO UPDATE SET
         practiced_count = excluded.practiced_count,
         quiz_passed = excluded.quiz_passed,
         mastered = excluded.mastered,
         last_practiced_at = datetime('now')`,
      [userId, ch, practicedCount, quizPassed, mastered]
    );
    recordStudyActivity(db, userId, { actions: 1 });

    return res.json({
      char: ch,
      practicedCount,
      quizPassed: Boolean(quizPassed),
      mastered: Boolean(mastered),
    });
  });

  return router;
}
