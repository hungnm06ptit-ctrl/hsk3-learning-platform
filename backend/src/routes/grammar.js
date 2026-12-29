import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { recordStudyActivity } from '../services/srs.js';

function formatGrammar(g, progMap, bookmarkSet) {
  const p = progMap?.get(g.id);
  return {
    id: g.id,
    code: g.code,
    order: g.sort_order,
    level: g.level,
    lessonId: g.lesson_id,
    category: g.category,
    title: g.title,
    titleRaw: g.title_raw,
    formula: g.formula,
    explanationVi: g.explanation_vi,
    tipsVi: g.tips_vi,
    rawPdfNotes: g.raw_pdf_notes,
    examples: JSON.parse(g.examples_json || '[]'),
    exercise: g.exercise_json ? JSON.parse(g.exercise_json) : null,
    status: p?.status || 'new',
    notes: p?.notes || '',
    bookmarked: bookmarkSet ? bookmarkSet.has(g.id) : false,
  };
}

export function createGrammarRouter(db) {
  const router = Router();

  router.get('/meta/categories', (req, res) => {
    const level = req.query.level || '3';
    const sql =
      level === 'all'
        ? 'SELECT category, COUNT(*) AS count FROM grammar_points GROUP BY category ORDER BY count DESC'
        : 'SELECT category, COUNT(*) AS count FROM grammar_points WHERE level = ? GROUP BY category ORDER BY count DESC';
    const rows = level === 'all' ? db.all(sql) : db.all(sql, [Number(level)]);
    return res.json({ categories: rows });
  });

  router.get('/', optionalAuth, (req, res) => {
    const { level = '3', category = '', search = '', lessonId = '', status = '' } = req.query;
    const userId = req.user?.id || null;

    const progMap = new Map();
    const bookmarkSet = new Set();
    if (userId) {
      db.all('SELECT * FROM user_grammar_progress WHERE user_id = ?', [userId]).forEach((r) =>
        progMap.set(r.grammar_id, r)
      );
      db.all("SELECT item_id FROM user_bookmarks WHERE user_id = ? AND item_type = 'grammar'", [userId]).forEach((r) =>
        bookmarkSet.add(r.item_id)
      );
    }

    const where = ['1=1'];
    const params = [];

    if (level && level !== 'all') {
      where.push('level = ?');
      params.push(Number(level));
    }
    if (category) {
      where.push('category = ?');
      params.push(String(category));
    }
    if (lessonId) {
      where.push('lesson_id = ?');
      params.push(Number(lessonId));
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim().toLowerCase()}%`;
      where.push(
        '(LOWER(title) LIKE ? OR LOWER(title_raw) LIKE ? OR LOWER(formula) LIKE ? OR LOWER(explanation_vi) LIKE ? OR code LIKE ?)'
      );
      params.push(q, q, q, q, q);
    }

    const rows = db.all(
      `SELECT * FROM grammar_points WHERE ${where.join(' AND ')} ORDER BY level DESC, sort_order ASC`,
      params
    );
    let items = rows.map((g) => formatGrammar(g, progMap, bookmarkSet));

    if (status && ['new', 'studying', 'mastered'].includes(String(status))) {
      items = items.filter((item) => item.status === status);
    }

    return res.json({ items, total: items.length });
  });

  router.get('/:id', optionalAuth, (req, res) => {
    const g = db.get('SELECT * FROM grammar_points WHERE id = ?', [req.params.id]);
    if (!g) return res.status(404).json({ error: 'Không tìm thấy điểm ngữ pháp này.' });

    const userId = req.user?.id || null;
    const progMap = new Map();
    const bookmarkSet = new Set();
    if (userId) {
      const p = db.get('SELECT * FROM user_grammar_progress WHERE user_id = ? AND grammar_id = ?', [userId, g.id]);
      if (p) progMap.set(g.id, p);
      const b = db.get(
        "SELECT 1 AS ok FROM user_bookmarks WHERE user_id = ? AND item_type = 'grammar' AND item_id = ?",
        [userId, g.id]
      );
      if (b) bookmarkSet.add(g.id);
    }
    return res.json({ grammar: formatGrammar(g, progMap, bookmarkSet) });
  });

  const progressSchema = z.object({
    status: z.enum(['new', 'studying', 'mastered']).optional(),
    notes: z.string().max(1500).optional(),
  });

  router.post('/:id/progress', requireAuth, (req, res) => {
    const parsed = progressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Dữ liệu cập nhật ngữ pháp không hợp lệ.' });
    }
    const g = db.get('SELECT id FROM grammar_points WHERE id = ?', [req.params.id]);
    if (!g) return res.status(404).json({ error: 'Không tìm thấy điểm ngữ pháp này.' });

    const userId = req.user.id;
    const existing = db.get('SELECT * FROM user_grammar_progress WHERE user_id = ? AND grammar_id = ?', [
      userId,
      g.id,
    ]);
    const nextStatus = parsed.data.status ?? existing?.status ?? 'studying';
    const nextNotes = parsed.data.notes ?? existing?.notes ?? '';

    db.run(
      `INSERT INTO user_grammar_progress (user_id, grammar_id, status, notes, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, grammar_id) DO UPDATE SET
         status = excluded.status,
         notes = excluded.notes,
         updated_at = datetime('now')`,
      [userId, g.id, nextStatus, nextNotes]
    );
    recordStudyActivity(db, userId, { actions: 1 });

    return res.json({ id: g.id, status: nextStatus, notes: nextNotes });
  });

  return router;
}
