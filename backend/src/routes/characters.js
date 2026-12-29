import { Router } from 'express';
import { z } from 'zod';

function formatChar(c, progMap, bookmarkSet) {
  const p = progMap?.get(c.char);
  return {
    char: c.char,
    pinyin: c.pinyin || [],
    charLevel: c.char_level,
    writingLevel: c.writing_level,
    radical: c.radical,
    strokeCount: c.stroke_count,
    words: c.words || [],
    lessonId: c.lesson_id,
    practicedCount: p?.practicedCount || 0,
    quizPassed: Boolean(p?.quizPassed),
    mastered: Boolean(p?.mastered),
    bookmarked: bookmarkSet ? bookmarkSet.has(c.char) : false,
  };
}

export function createCharactersRouter(store, { optionalAuth, requireAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const {
        level = 'all',
        writingOnly = 'false',
        search = '',
        lessonId = '',
        radical = '',
        page = '1',
        limit = '60',
      } = req.query;

      const uid = req.user?.uid || null;
      let progMap = new Map();
      const bookmarkSet = new Set();

      if (uid) {
        const [cm, bm] = await Promise.all([
          store.getUserCharProgressMap(uid),
          store.getUserBookmarks(uid),
        ]);
        progMap = cm;
        bm.filter((b) => b.itemType === 'char').forEach((b) => bookmarkSet.add(b.itemId));
      }

      const q = String(search || '').trim().toLowerCase();
      const filtered = catalog.characters
        .filter((c) => {
          if (writingOnly === 'true') {
            if (level && level !== 'all') {
              if (c.writing_level !== Number(level)) return false;
            } else if (!c.writing_level) {
              return false;
            }
          } else if (level && level !== 'all') {
            if (c.char_level !== Number(level)) return false;
          }
          if (lessonId && c.lesson_id !== Number(lessonId)) return false;
          if (radical && c.radical !== String(radical)) return false;
          if (q) {
            const hit =
              c.char.includes(q) ||
              (c.pinyin || []).some((p) => p.toLowerCase().includes(q)) ||
              (c.radical || '').includes(q) ||
              (c.words || []).some((w) => w.hanzi.includes(q) || (w.vi || '').toLowerCase().includes(q));
            if (!hit) return false;
          }
          return true;
        })
        .sort((a, b) =>
          writingOnly === 'true'
            ? (a.writing_level || 99) - (b.writing_level || 99) ||
              a.stroke_count - b.stroke_count ||
              a.char.localeCompare(b.char)
            : a.char_level - b.char_level || a.stroke_count - b.stroke_count || a.char.localeCompare(b.char)
        );

      const formatted = filtered.map((c) => formatChar(c, progMap, bookmarkSet));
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
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:char', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const ch = decodeURIComponent(req.params.char);
      const row = catalog.charByGlyph.get(ch);
      if (!row) return res.status(404).json({ error: 'Không tìm thấy chữ Hán này.' });

      const uid = req.user?.uid || null;
      const progMap = new Map();
      const bookmarkSet = new Set();
      if (uid) {
        const [p, bm] = await Promise.all([
          store.getCharProgress(uid, ch),
          store.getUserBookmarks(uid),
        ]);
        if (p) progMap.set(ch, p);
        if (bm.some((b) => b.itemType === 'char' && b.itemId === ch)) bookmarkSet.add(ch);
      }

      return res.json({ character: formatChar(row, progMap, bookmarkSet) });
    } catch (err) {
      return next(err);
    }
  });

  const practiceSchema = z.object({
    passedQuiz: z.boolean().optional(),
    mastered: z.boolean().optional(),
  });

  router.post('/:char/practice', requireAuth, async (req, res, next) => {
    try {
      const parsed = practiceSchema.safeParse(req.body || {});
      if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu luyện viết không hợp lệ.' });

      const catalog = await store.getCatalog();
      const ch = decodeURIComponent(req.params.char);
      const row = catalog.charByGlyph.get(ch);
      if (!row) return res.status(404).json({ error: 'Không tìm thấy chữ Hán này.' });

      const uid = req.user.uid;
      const existing = await store.getCharProgress(uid, ch);
      const practicedCount = (existing?.practicedCount || 0) + 1;
      const quizPassed = Boolean(parsed.data.passedQuiz || existing?.quizPassed);
      const mastered =
        parsed.data.mastered !== undefined
          ? parsed.data.mastered
          : quizPassed && practicedCount >= 2
            ? true
            : Boolean(existing?.mastered);

      await store.saveCharProgress(uid, ch, {
        writingLevel: row.writing_level || 0,
        lessonId: row.lesson_id || 0,
        practicedCount,
        quizPassed,
        mastered,
      });
      await store.recordStudyActivity(uid, { actions: 1 }, req.user.displayName);

      return res.json({ char: ch, practicedCount, quizPassed, mastered });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
