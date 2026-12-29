import { Router } from 'express';
import { z } from 'zod';

function formatGrammar(g, progMap, bookmarkSet) {
  const p = progMap?.get(g.id);
  return {
    id: g.id,
    code: g.code,
    order: g.order,
    level: g.level,
    lessonId: g.lesson_id,
    category: g.category,
    title: g.title,
    titleRaw: g.title_raw,
    formula: g.formula,
    explanationVi: g.explanation_vi,
    tipsVi: g.tips_vi,
    rawPdfNotes: g.raw_pdf_notes,
    examples: g.examples || [],
    exercise: g.exercise || null,
    status: p?.status || 'new',
    notes: p?.notes || '',
    bookmarked: bookmarkSet ? bookmarkSet.has(g.id) : false,
  };
}

export function createGrammarRouter(store, { optionalAuth, requireAuth }) {
  const router = Router();

  router.get('/meta/categories', async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const level = req.query.level || '3';
      const counts = new Map();
      for (const g of catalog.grammar) {
        if (level !== 'all' && g.level !== Number(level)) continue;
        counts.set(g.category, (counts.get(g.category) || 0) + 1);
      }
      const categories = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([category, count]) => ({ category, count }));
      return res.json({ categories });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const { level = '3', category = '', search = '', lessonId = '', status = '' } = req.query;
      const uid = req.user?.uid || null;

      let progMap = new Map();
      const bookmarkSet = new Set();
      if (uid) {
        const [gm, bm] = await Promise.all([
          store.getUserGrammarProgressMap(uid),
          store.getUserBookmarks(uid),
        ]);
        progMap = gm;
        bm.filter((b) => b.itemType === 'grammar').forEach((b) => bookmarkSet.add(b.itemId));
      }

      const q = String(search || '').trim().toLowerCase();
      let items = catalog.grammar
        .filter((g) => {
          if (level && level !== 'all' && g.level !== Number(level)) return false;
          if (category && g.category !== String(category)) return false;
          if (lessonId && g.lesson_id !== Number(lessonId)) return false;
          if (q) {
            const hit =
              (g.title || '').toLowerCase().includes(q) ||
              (g.title_raw || '').toLowerCase().includes(q) ||
              (g.formula || '').toLowerCase().includes(q) ||
              (g.explanation_vi || '').toLowerCase().includes(q) ||
              (g.code || '').includes(q);
            if (!hit) return false;
          }
          return true;
        })
        .sort((a, b) => b.level - a.level || a.order - b.order)
        .map((g) => formatGrammar(g, progMap, bookmarkSet));

      if (status && ['new', 'studying', 'mastered'].includes(String(status))) {
        items = items.filter((item) => item.status === status);
      }

      return res.json({ items, total: items.length });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const g = catalog.grammarById.get(req.params.id);
      if (!g) return res.status(404).json({ error: 'Không tìm thấy điểm ngữ pháp này.' });

      const uid = req.user?.uid || null;
      const progMap = new Map();
      const bookmarkSet = new Set();
      if (uid) {
        const [p, bm] = await Promise.all([
          store.getGrammarProgress(uid, g.id),
          store.getUserBookmarks(uid),
        ]);
        if (p) progMap.set(g.id, p);
        if (bm.some((b) => b.itemType === 'grammar' && b.itemId === g.id)) bookmarkSet.add(g.id);
      }

      return res.json({ grammar: formatGrammar(g, progMap, bookmarkSet) });
    } catch (err) {
      return next(err);
    }
  });

  const progressSchema = z.object({
    status: z.enum(['new', 'studying', 'mastered']).optional(),
    notes: z.string().max(1500).optional(),
  });

  router.post('/:id/progress', requireAuth, async (req, res, next) => {
    try {
      const parsed = progressSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Dữ liệu cập nhật ngữ pháp không hợp lệ.' });

      const catalog = await store.getCatalog();
      const g = catalog.grammarById.get(req.params.id);
      if (!g) return res.status(404).json({ error: 'Không tìm thấy điểm ngữ pháp này.' });

      const uid = req.user.uid;
      const existing = await store.getGrammarProgress(uid, g.id);
      const nextStatus = parsed.data.status ?? existing?.status ?? 'studying';
      const nextNotes = parsed.data.notes ?? existing?.notes ?? '';

      await store.saveGrammarProgress(uid, g.id, {
        level: g.level,
        lessonId: g.lesson_id || 0,
        status: nextStatus,
        notes: nextNotes,
      });
      await store.recordStudyActivity(uid, { actions: 1 }, req.user.displayName);

      return res.json({ id: g.id, status: nextStatus, notes: nextNotes });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
