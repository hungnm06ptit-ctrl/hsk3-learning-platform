import { Router } from 'express';
import { z } from 'zod';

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
    posEn: w.pos_en || [],
    vi: w.vi,
    en: w.en,
    exampleZh: w.example_zh,
    examplePinyin: w.example_pinyin,
    exampleVi: w.example_vi || '',
    exampleEn: w.example_en,
    exampleCloze: w.example_cloze,
    hsk2Level: w.hsk2_level,
    change: w.change,
    topicTags: w.topic_tags || [],
    register: w.register,
    tonePattern: w.tone_pattern,
    toneSandhiSurface: w.tone_sandhi_surface,
    hasNeutralTone: Boolean(w.has_neutral_tone),
    hasErhua: Boolean(w.has_erhua),
    chars: w.chars || [],
    lessonId: w.lesson_id,
    status: prog?.status || 'new',
    repetitions: prog?.repetitions || 0,
    intervalDays: prog?.intervalDays || 0,
    lapses: prog?.lapses || 0,
    nextReviewAt: prog?.nextReviewAt || null,
    bookmarked: bookmarkSet ? bookmarkSet.has(w.id) : false,
  };
}

export function createVocabularyRouter(store, { optionalAuth, requireAuth }) {
  const router = Router();

  router.get('/meta/filters', async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const level = String(req.query.level || 'all');
      const topicCount = new Map();
      const posCount = new Map();
      for (const w of catalog.vocabulary) {
        if (level !== 'all' && w.level !== Number(level)) continue;
        for (const t of w.topic_tags || []) topicCount.set(t, (topicCount.get(t) || 0) + 1);
        for (const p of w.pos_en || []) posCount.set(p, (posCount.get(p) || 0) + 1);
      }
      const topics = [...topicCount.entries()].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count }));
      const posList = [...posCount.entries()].sort((a, b) => b[1] - a[1]).map(([pos, count]) => ({ pos, count }));
      return res.json({ topics, posList });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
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

      const uid = req.user?.uid || null;
      let progressMap = new Map();
      const bookmarkSet = new Set();

      if (uid) {
        const [pm, bm] = await Promise.all([
          store.getUserVocabProgressMap(uid),
          store.getUserBookmarks(uid),
        ]);
        progressMap = pm;
        bm.filter((b) => b.itemType === 'vocab').forEach((b) => bookmarkSet.add(b.itemId));
      }

      const q = String(search || '').trim().toLowerCase();
      let filtered = catalog.vocabulary.filter((w) => {
        if (level && level !== 'all' && w.level !== Number(level)) return false;
        if (lessonId && w.lesson_id !== Number(lessonId)) return false;
        if (change && w.change !== String(change)) return false;
        if (topic && !(w.topic_tags || []).includes(String(topic))) return false;
        if (pos && !(w.pos_en || []).includes(String(pos))) return false;
        if (q) {
          const hit =
            w.hanzi.includes(q) ||
            (w.traditional || '').includes(q) ||
            (w.pinyin || '').toLowerCase().includes(q) ||
            (w.pinyin_numbered || '').toLowerCase().includes(q) ||
            (w.vi || '').toLowerCase().includes(q) ||
            (w.en || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      });

      let formatted = filtered.map((w) => formatVocab(w, progressMap, bookmarkSet));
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
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const w = catalog.vocabById.get(req.params.id);
      if (!w) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

      const uid = req.user?.uid || null;
      const progressMap = new Map();
      const bookmarkSet = new Set();

      if (uid) {
        const [p, bm] = await Promise.all([
          store.getVocabProgress(uid, w.id),
          store.getUserBookmarks(uid),
        ]);
        if (p) progressMap.set(w.id, p);
        if (bm.some((b) => b.itemType === 'vocab' && b.itemId === w.id)) bookmarkSet.add(w.id);
      }

      const charDetails = (w.chars || [])
        .map((ch) => catalog.charByGlyph.get(ch))
        .filter(Boolean)
        .map((c) => ({
          char: c.char,
          pinyin: c.pinyin || [],
          charLevel: c.char_level,
          writingLevel: c.writing_level,
          radical: c.radical,
          strokeCount: c.stroke_count,
        }));

      return res.json({
        word: formatVocab(w, progressMap, bookmarkSet),
        charDetails,
      });
    } catch (err) {
      return next(err);
    }
  });

  const statusSchema = z.object({
    status: z.enum(['new', 'learning', 'mastered']),
  });

  router.post('/:id/status', requireAuth, async (req, res, next) => {
    try {
      const parsed = statusSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });

      const catalog = await store.getCatalog();
      const w = catalog.vocabById.get(req.params.id);
      if (!w) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

      const { status } = parsed.data;
      const uid = req.user.uid;
      if (status === 'new') {
        await store.deleteVocabProgress(uid, w.id);
      } else {
        const existing = await store.getVocabProgress(uid, w.id);
        const now = Date.now();
        const nextReviewAt =
          status === 'mastered'
            ? new Date(now + 14 * 86400 * 1000).toISOString()
            : new Date(now + 86400 * 1000).toISOString();
        await store.saveVocabProgress(uid, w.id, {
          level: w.level,
          lessonId: w.lesson_id || 0,
          status,
          repetitions: status === 'mastered' ? Math.max(existing?.repetitions || 0, 3) : Math.max(existing?.repetitions || 0, 1),
          intervalDays: status === 'mastered' ? Math.max(existing?.intervalDays || 0, 14) : 1,
          easeFactor: existing?.easeFactor || 2.5,
          lapses: existing?.lapses || 0,
          nextReviewAt,
        });
        await store.recordStudyActivity(uid, { actions: 1 }, req.user.displayName);
      }

      return res.json({ id: w.id, status });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
