import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { recordStudyActivity } from '../services/srs.js';

function formatVocab(w, progressMap, bookmarkSet) {
  const prog = progressMap?.get(w.id);
  return {
    id: w.id,
    no: w.no,
    hanzi: w.hanzi,
    hanziOfficial: w.hanzi_official,
    traditional: w.traditional,
    pinyin: w.pinyin,
    pinyinNumbered: w.pinyin_numbered,
    level: w.level,
    pos: w.pos,
    posEn: JSON.parse(w.pos_en_json || '[]'),
    vi: w.vi,
    en: w.en,
    exampleZh: w.example_zh,
    examplePinyin: w.example_pinyin,
    exampleEn: w.example_en,
    exampleCloze: w.example_cloze,
    hsk2Level: w.hsk2_level,
    change: w.change_type,
    topicTags: JSON.parse(w.topic_tags_json || '[]'),
    register: w.register,
    tonePattern: w.tone_pattern,
    toneSandhiSurface: w.tone_sandhi_surface,
    hasNeutralTone: Boolean(w.has_neutral_tone),
    hasErhua: Boolean(w.has_erhua),
    chars: JSON.parse(w.chars_json || '[]'),
    lessonId: w.lesson_id,
    status: prog?.status || 'new',
    repetitions: prog?.repetitions || 0,
    intervalDays: prog?.interval_days || 0,
    lapses: prog?.lapses || 0,
    nextReviewAt: prog?.next_review_at || null,
    bookmarked: bookmarkSet ? bookmarkSet.has(w.id) : false,
  };
}

export function createVocabularyRouter(db) {
  const router = Router();

  router.get('/meta/filters', (_req, res) => {
    const rows = db.all('SELECT topic_tags_json, pos_en_json FROM vocabulary WHERE level = 3');
    const topicCount = new Map();
    const posCount = new Map();
    for (const r of rows) {
      for (const t of JSON.parse(r.topic_tags_json || '[]')) {
        topicCount.set(t, (topicCount.get(t) || 0) + 1);
      }
      for (const p of JSON.parse(r.pos_en_json || '[]')) {
        posCount.set(p, (posCount.get(p) || 0) + 1);
      }
    }
    const topics = [...topicCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
    const posList = [...posCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([pos, count]) => ({ pos, count }));

    return res.json({ topics, posList });
  });

  router.get('/', optionalAuth, (req, res) => {
    const {
      level = '3',
      search = '',
      topic = '',
      pos = '',
      change = '',
      lessonId = '',
      status = '',
      bookmarked = '',
      page = '1',
      limit = '36',
    } = req.query;

    const userId = req.user?.id || null;
    const progressMap = new Map();
    const bookmarkSet = new Set();

    if (userId) {
      db.all('SELECT * FROM user_vocab_progress WHERE user_id = ?', [userId]).forEach((r) =>
        progressMap.set(r.vocab_id, r)
      );
      db.all("SELECT item_id FROM user_bookmarks WHERE user_id = ? AND item_type = 'vocab'", [userId]).forEach((r) =>
        bookmarkSet.add(r.item_id)
      );
    }

    const where = ['1=1'];
    const params = [];

    if (level && level !== 'all') {
      where.push('level = ?');
      params.push(Number(level));
    }
    if (lessonId) {
      where.push('lesson_id = ?');
      params.push(Number(lessonId));
    }
    if (change) {
      where.push('change_type = ?');
      params.push(String(change));
    }
    if (topic) {
      where.push('topic_tags_json LIKE ?');
      params.push(`%"${String(topic)}"%`);
    }
    if (pos) {
      where.push('pos_en_json LIKE ?');
      params.push(`%"${String(pos)}"%`);
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      where.push(
        '(hanzi LIKE ? OR traditional LIKE ? OR LOWER(pinyin) LIKE ? OR LOWER(pinyin_numbered) LIKE ? OR LOWER(vi) LIKE ? OR LOWER(en) LIKE ?)'
      );
      params.push(q, q, q, q, q, q);
    }

    const allRows = db.all(`SELECT * FROM vocabulary WHERE ${where.join(' AND ')} ORDER BY no ASC`, params);
    let formatted = allRows.map((w) => formatVocab(w, progressMap, bookmarkSet));

    if (status && ['new', 'learning', 'mastered'].includes(String(status))) {
      formatted = formatted.filter((w) => w.status === status);
    }
    if (bookmarked === 'true') {
      formatted = formatted.filter((w) => w.bookmarked);
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 36, 1), 200);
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

  router.get('/:id', optionalAuth, (req, res) => {
    const w = db.get('SELECT * FROM vocabulary WHERE id = ?', [req.params.id]);
    if (!w) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

    const userId = req.user?.id || null;
    const progressMap = new Map();
    const bookmarkSet = new Set();
    if (userId) {
      const p = db.get('SELECT * FROM user_vocab_progress WHERE user_id = ? AND vocab_id = ?', [userId, w.id]);
      if (p) progressMap.set(w.id, p);
      const b = db.get("SELECT 1 AS ok FROM user_bookmarks WHERE user_id = ? AND item_type = 'vocab' AND item_id = ?", [
        userId,
        w.id,
      ]);
      if (b) bookmarkSet.add(w.id);
    }

    const chars = JSON.parse(w.chars_json || '[]');
    const charDetails = chars
      .map((ch) => db.get('SELECT char, pinyin_json, char_level, writing_level, radical, stroke_count FROM characters WHERE char = ?', [ch]))
      .filter(Boolean)
      .map((c) => ({
        char: c.char,
        pinyin: JSON.parse(c.pinyin_json || '[]'),
        charLevel: c.char_level,
        writingLevel: c.writing_level,
        radical: c.radical,
        strokeCount: c.stroke_count,
      }));

    return res.json({
      word: formatVocab(w, progressMap, bookmarkSet),
      charDetails,
    });
  });

  const statusSchema = z.object({
    status: z.enum(['new', 'learning', 'mastered']),
  });

  router.post('/:id/status', requireAuth, (req, res) => {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
    }
    const w = db.get('SELECT id FROM vocabulary WHERE id = ?', [req.params.id]);
    if (!w) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

    const { status } = parsed.data;
    const userId = req.user.id;
    const now = Date.now();
    const nextReview =
      status === 'mastered'
        ? new Date(now + 14 * 86400 * 1000).toISOString()
        : status === 'learning'
          ? new Date(now + 86400 * 1000).toISOString()
          : null;

    if (status === 'new') {
      db.run('DELETE FROM user_vocab_progress WHERE user_id = ? AND vocab_id = ?', [userId, w.id]);
    } else {
      db.run(
        `INSERT INTO user_vocab_progress (user_id, vocab_id, status, repetitions, interval_days, ease_factor, next_review_at, last_reviewed_at)
         VALUES (?, ?, ?, ?, ?, 2.5, ?, datetime('now'))
         ON CONFLICT(user_id, vocab_id) DO UPDATE SET
           status = excluded.status,
           repetitions = CASE WHEN excluded.status = 'mastered' THEN MAX(repetitions, 3) ELSE MAX(repetitions, 1) END,
           interval_days = CASE WHEN excluded.status = 'mastered' THEN MAX(interval_days, 14) ELSE 1 END,
           next_review_at = excluded.next_review_at,
           last_reviewed_at = datetime('now')`,
        [userId, w.id, status, status === 'mastered' ? 3 : 1, status === 'mastered' ? 14 : 1, nextReview]
      );
      recordStudyActivity(db, userId, { actions: 1 });
    }

    return res.json({ id: w.id, status });
  });

  return router;
}
