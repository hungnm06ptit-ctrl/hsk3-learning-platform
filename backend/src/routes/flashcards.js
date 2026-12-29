import { Router } from 'express';
import { z } from 'zod';
import { computeSm2 } from '../services/srs.js';

function mapCard(w, prog) {
  return {
    id: w.id,
    no: w.no,
    hanzi: w.hanzi,
    traditional: w.traditional,
    pinyin: w.pinyin,
    pinyinNumbered: w.pinyin_numbered,
    level: w.level,
    pos: w.pos,
    vi: w.vi,
    en: w.en,
    exampleZh: w.example_zh,
    examplePinyin: w.example_pinyin,
    exampleVi: w.example_vi || '',
    exampleEn: w.example_en,
    exampleCloze: w.example_cloze,
    tonePattern: w.tone_pattern,
    lessonId: w.lesson_id,
    change: w.change,
    srs: {
      status: prog?.status || 'new',
      repetitions: prog?.repetitions || 0,
      intervalDays: prog?.intervalDays || 0,
      easeFactor: prog?.easeFactor || 2.5,
      lapses: prog?.lapses || 0,
      nextReviewAt: prog?.nextReviewAt || null,
    },
  };
}

export function createFlashcardsRouter(store, { optionalAuth, requireAuth }) {
  const router = Router();

  router.get('/due', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const { level = '3', lessonId = '', deck = 'mixed', limit = '20' } = req.query;
      const safeLimit = Math.min(Math.max(Number(limit) || 20, 5), 50);
      const uid = req.user?.uid || null;
      const nowIso = new Date().toISOString();

      let scoped = catalog.vocabulary;
      if (lessonId) {
        scoped = scoped.filter((w) => w.lesson_id === Number(lessonId));
      } else if (level && level !== 'all') {
        scoped = scoped.filter((w) => w.level === Number(level));
      }

      if (!uid) {
        const shuffled = [...scoped].sort(() => Math.random() - 0.5).slice(0, safeLimit);
        return res.json({
          cards: shuffled.map((w) => mapCard(w, null)),
          counts: { due: 0, newAvailable: shuffled.length, totalSession: shuffled.length },
        });
      }

      const [progMap, bookmarks] = await Promise.all([
        store.getUserVocabProgressMap(uid),
        deck === 'bookmarked' ? store.getUserBookmarks(uid) : Promise.resolve([]),
      ]);

      if (deck === 'bookmarked') {
        const savedIds = new Set(bookmarks.filter((b) => b.itemType === 'vocab').map((b) => b.itemId));
        const savedWords = catalog.vocabulary
          .filter((w) => savedIds.has(w.id))
          .sort((a, b) =>
            String(progMap.get(a.id)?.nextReviewAt || '1970-01-01').localeCompare(
              String(progMap.get(b.id)?.nextReviewAt || '1970-01-01')
            )
          )
          .slice(0, safeLimit);
        return res.json({
          cards: savedWords.map((w) => mapCard(w, progMap.get(w.id))),
          counts: { due: savedWords.length, newAvailable: 0, totalSession: savedWords.length },
        });
      }

      let dueWords = [];
      let newWords = [];

      if (deck !== 'new') {
        dueWords = scoped
          .filter((w) => {
            const p = progMap.get(w.id);
            return p && p.nextReviewAt && p.nextReviewAt <= nowIso;
          })
          .sort((a, b) =>
            String(progMap.get(a.id).nextReviewAt).localeCompare(String(progMap.get(b.id).nextReviewAt))
          )
          .slice(0, safeLimit);
      }

      const remaining = safeLimit - dueWords.length;
      if (remaining > 0 && deck !== 'due') {
        newWords = scoped.filter((w) => !progMap.has(w.id)).slice(0, remaining);
      }

      const combined = [...dueWords, ...newWords];
      if (combined.length === 0) {
        const fallback = [...scoped]
          .sort((a, b) =>
            String(progMap.get(a.id)?.nextReviewAt || '9999-12-31').localeCompare(
              String(progMap.get(b.id)?.nextReviewAt || '9999-12-31')
            )
          )
          .slice(0, safeLimit);
        return res.json({
          cards: fallback.map((w) => mapCard(w, progMap.get(w.id))),
          counts: { due: 0, newAvailable: 0, totalSession: fallback.length, reviewAhead: true },
        });
      }

      return res.json({
        cards: combined.map((w) => mapCard(w, progMap.get(w.id))),
        counts: { due: dueWords.length, newAvailable: newWords.length, totalSession: combined.length },
      });
    } catch (err) {
      return next(err);
    }
  });

  const reviewSchema = z.object({
    vocabId: z.string().min(1),
    rating: z.number().int().min(0).max(3),
  });

  router.post('/review', requireAuth, async (req, res, next) => {
    try {
      const parsed = reviewSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Đánh giá thẻ không hợp lệ.' });

      const { vocabId, rating } = parsed.data;
      const catalog = await store.getCatalog();
      const word = catalog.vocabById.get(vocabId);
      if (!word) return res.status(404).json({ error: 'Không tìm thấy từ vựng này.' });

      const uid = req.user.uid;
      const current = await store.getVocabProgress(uid, vocabId);
      const next = computeSm2(current, rating);

      await store.saveVocabProgress(uid, vocabId, {
        level: word.level,
        lessonId: word.lesson_id || 0,
        ...next,
      });
      await store.recordStudyActivity(uid, { actions: 1, reviews: 1 }, req.user.displayName);

      return res.json({ vocabId, srs: next });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/stats', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const levelParam = String(req.query.level || '3');
      const scopedVocab =
        levelParam !== 'all' && ['1', '2', '3', '4'].includes(levelParam)
          ? catalog.vocabulary.filter((w) => w.level === Number(levelParam))
          : catalog.vocabulary;
      const totalScoped = scopedVocab.length;
      const totalL3 = catalog.vocabulary.filter((w) => w.level === 3).length;

      const uid = req.user?.uid || null;
      if (!uid) {
        return res.json({
          level: levelParam,
          due: 0,
          learning: 0,
          mastered: 0,
          unseen: totalScoped,
          unseenL3: totalL3,
        });
      }

      const progMap = await store.getUserVocabProgressMap(uid);
      const nowIso = new Date().toISOString();
      let due = 0;
      let learning = 0;
      let mastered = 0;
      let seenScoped = 0;
      let seenL3 = 0;

      for (const p of progMap.values()) {
        if (p.level === 3) seenL3 += 1;
        if (levelParam !== 'all' && ['1', '2', '3', '4'].includes(levelParam) && p.level !== Number(levelParam)) {
          continue;
        }
        seenScoped += 1;
        if (p.nextReviewAt && p.nextReviewAt <= nowIso) due += 1;
        if (p.status === 'learning') learning += 1;
        if (p.status === 'mastered') mastered += 1;
      }

      return res.json({
        level: levelParam,
        due,
        learning,
        mastered,
        unseen: Math.max(0, totalScoped - seenScoped),
        unseenL3: Math.max(0, totalL3 - seenL3),
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
