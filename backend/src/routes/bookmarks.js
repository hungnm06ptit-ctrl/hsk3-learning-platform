import { Router } from 'express';
import { z } from 'zod';

const toggleSchema = z.object({
  itemType: z.enum(['vocab', 'grammar', 'char']),
  itemId: z.string().min(1).max(32),
});

export function createBookmarksRouter(store, { requireAuth }) {
  const router = Router();

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const uid = req.user.uid;
      const [catalog, bookmarks, vProg, gProg, cProg] = await Promise.all([
        store.getCatalog(),
        store.getUserBookmarks(uid),
        store.getUserVocabProgressMap(uid),
        store.getUserGrammarProgressMap(uid),
        store.getUserCharProgressMap(uid),
      ]);

      const vocab = [];
      const grammar = [];
      const characters = [];

      for (const b of bookmarks) {
        if (b.itemType === 'vocab') {
          const w = catalog.vocabById.get(b.itemId);
          if (w) {
            vocab.push({
              id: w.id,
              no: w.no,
              hanzi: w.hanzi,
              pinyin: w.pinyin,
              vi: w.vi,
              en: w.en,
              level: w.level,
              pos: w.pos,
              exampleZh: w.example_zh,
              lessonId: w.lesson_id,
              status: vProg.get(w.id)?.status || 'new',
              bookmarkedAt: b.createdAt,
            });
          }
        } else if (b.itemType === 'grammar') {
          const g = catalog.grammarById.get(b.itemId);
          if (g) {
            grammar.push({
              id: g.id,
              code: g.code,
              title: g.title,
              formula: g.formula,
              category: g.category,
              level: g.level,
              lessonId: g.lesson_id,
              status: gProg.get(g.id)?.status || 'new',
              notes: gProg.get(g.id)?.notes || '',
              bookmarkedAt: b.createdAt,
            });
          }
        } else if (b.itemType === 'char') {
          const c = catalog.charByGlyph.get(b.itemId);
          if (c) {
            characters.push({
              char: c.char,
              pinyin: c.pinyin || [],
              charLevel: c.char_level,
              writingLevel: c.writing_level,
              radical: c.radical,
              strokeCount: c.stroke_count,
              mastered: Boolean(cProg.get(c.char)?.mastered),
              bookmarkedAt: b.createdAt,
            });
          }
        }
      }

      const weakWords = [...vProg.values()]
        .filter((p) => (p.lapses || 0) > 0 || (p.easeFactor || 2.5) < 2.2)
        .sort((a, b) => (b.lapses || 0) - (a.lapses || 0) || (a.easeFactor || 2.5) - (b.easeFactor || 2.5))
        .slice(0, 30)
        .map((p) => {
          const w = catalog.vocabById.get(p.vocabId);
          if (!w) return null;
          return {
            id: w.id,
            hanzi: w.hanzi,
            pinyin: w.pinyin,
            vi: w.vi,
            level: w.level,
            lapses: p.lapses || 0,
            easeFactor: p.easeFactor || 2.5,
            status: p.status,
          };
        })
        .filter(Boolean);

      const notes = [...gProg.values()]
        .filter((p) => (p.notes || '').trim().length > 0)
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
        .map((p) => {
          const g = catalog.grammarById.get(p.grammarId);
          if (!g) return null;
          return {
            id: g.id,
            code: g.code,
            title: g.title,
            formula: g.formula,
            notes: p.notes,
            status: p.status,
            updatedAt: p.updatedAt,
          };
        })
        .filter(Boolean);

      return res.json({ vocab, grammar, characters, weakWords, notes });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/toggle', requireAuth, async (req, res, next) => {
    try {
      const parsed = toggleSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu đánh dấu không hợp lệ.' });
      const { itemType, itemId } = parsed.data;
      const bookmarked = await store.toggleBookmark(req.user.uid, itemType, itemId);
      return res.json({ itemType, itemId, bookmarked });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
