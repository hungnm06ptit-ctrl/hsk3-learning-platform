import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';

export function createLessonsRouter(db) {
  const router = Router();

  router.get('/', optionalAuth, (req, res) => {
    const userId = req.user?.id || null;
    const rows = db.all('SELECT * FROM lessons ORDER BY lesson_order ASC');

    const vocabStats = new Map();
    const grammarStats = new Map();
    const charStats = new Map();

    if (userId) {
      const vRows = db.all(
        `SELECT v.lesson_id,
                SUM(CASE WHEN uvp.status = 'mastered' THEN 1 ELSE 0 END) AS mastered,
                SUM(CASE WHEN uvp.status = 'learning' THEN 1 ELSE 0 END) AS learning
         FROM user_vocab_progress uvp
         JOIN vocabulary v ON v.id = uvp.vocab_id
         WHERE uvp.user_id = ? AND v.lesson_id IS NOT NULL
         GROUP BY v.lesson_id`,
        [userId]
      );
      vRows.forEach((r) => vocabStats.set(r.lesson_id, { mastered: r.mastered || 0, learning: r.learning || 0 }));

      const gRows = db.all(
        `SELECT g.lesson_id, COUNT(*) AS mastered
         FROM user_grammar_progress ugp
         JOIN grammar_points g ON g.id = ugp.grammar_id
         WHERE ugp.user_id = ? AND g.lesson_id IS NOT NULL AND ugp.status = 'mastered'
         GROUP BY g.lesson_id`,
        [userId]
      );
      gRows.forEach((r) => grammarStats.set(r.lesson_id, r.mastered || 0));

      const cRows = db.all(
        `SELECT c.lesson_id, COUNT(*) AS mastered
         FROM user_char_progress ucp
         JOIN characters c ON c.char = ucp.char
         WHERE ucp.user_id = ? AND c.lesson_id IS NOT NULL AND c.writing_level = 3 AND ucp.mastered = 1
         GROUP BY c.lesson_id`,
        [userId]
      );
      cRows.forEach((r) => charStats.set(r.lesson_id, r.mastered || 0));
    }

    const lessons = rows.map((l) => {
      const vs = vocabStats.get(l.id) || { mastered: 0, learning: 0 };
      const gm = grammarStats.get(l.id) || 0;
      const cm = charStats.get(l.id) || 0;
      const totalItems = l.vocab_count + l.grammar_count + l.writing_char_count;
      const doneItems = vs.mastered + gm + cm;
      const completionPercent = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

      return {
        id: l.id,
        slug: l.slug,
        order: l.lesson_order,
        unit: l.unit,
        title: l.title,
        titleZh: l.title_zh,
        description: l.description,
        topics: JSON.parse(l.topics_json || '[]'),
        vocabCount: l.vocab_count,
        grammarCount: l.grammar_count,
        writingCharCount: l.writing_char_count,
        progress: {
          vocabMastered: vs.mastered,
          vocabLearning: vs.learning,
          grammarMastered: gm,
          charsMastered: cm,
          completionPercent,
        },
      };
    });

    return res.json({ lessons });
  });

  router.get('/:slugOrId', optionalAuth, (req, res) => {
    const key = req.params.slugOrId;
    const isNum = /^\d+$/.test(key);
    const lesson = isNum
      ? db.get('SELECT * FROM lessons WHERE id = ?', [Number(key)])
      : db.get('SELECT * FROM lessons WHERE slug = ?', [key]);

    if (!lesson) {
      return res.status(404).json({ error: 'Không tìm thấy bài học này.' });
    }

    const userId = req.user?.id || null;

    const vocabRows = db.all('SELECT * FROM vocabulary WHERE lesson_id = ? ORDER BY no ASC', [lesson.id]);
    const grammarRows = db.all('SELECT * FROM grammar_points WHERE lesson_id = ? ORDER BY sort_order ASC', [lesson.id]);
    const charRows = db.all(
      'SELECT * FROM characters WHERE lesson_id = ? AND writing_level = 3 ORDER BY stroke_count ASC, char ASC',
      [lesson.id]
    );

    const vProg = new Map();
    const gProg = new Map();
    const cProg = new Map();
    const bookmarks = new Set();

    if (userId) {
      db.all('SELECT vocab_id, status, repetitions, interval_days FROM user_vocab_progress WHERE user_id = ?', [
        userId,
      ]).forEach((r) => vProg.set(r.vocab_id, r));
      db.all('SELECT grammar_id, status, notes FROM user_grammar_progress WHERE user_id = ?', [userId]).forEach((r) =>
        gProg.set(r.grammar_id, r)
      );
      db.all('SELECT char, practiced_count, quiz_passed, mastered FROM user_char_progress WHERE user_id = ?', [
        userId,
      ]).forEach((r) => cProg.set(r.char, r));
      db.all('SELECT item_type, item_id FROM user_bookmarks WHERE user_id = ?', [userId]).forEach((r) =>
        bookmarks.add(`${r.item_type}:${r.item_id}`)
      );
    }

    const vocabulary = vocabRows.map((w) => ({
      id: w.id,
      no: w.no,
      hanzi: w.hanzi,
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
      chars: JSON.parse(w.chars_json || '[]'),
      lessonId: w.lesson_id,
      status: vProg.get(w.id)?.status || 'new',
      bookmarked: bookmarks.has(`vocab:${w.id}`),
    }));

    const grammar = grammarRows.map((g) => ({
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
      examples: JSON.parse(g.examples_json || '[]'),
      exercise: g.exercise_json ? JSON.parse(g.exercise_json) : null,
      status: gProg.get(g.id)?.status || 'new',
      notes: gProg.get(g.id)?.notes || '',
      bookmarked: bookmarks.has(`grammar:${g.id}`),
    }));

    const characters = charRows.map((c) => {
      const cp = cProg.get(c.char);
      return {
        char: c.char,
        pinyin: JSON.parse(c.pinyin_json || '[]'),
        charLevel: c.char_level,
        writingLevel: c.writing_level,
        radical: c.radical,
        strokeCount: c.stroke_count,
        words: JSON.parse(c.words_json || '[]'),
        lessonId: c.lesson_id,
        practicedCount: cp?.practiced_count || 0,
        quizPassed: Boolean(cp?.quiz_passed),
        mastered: Boolean(cp?.mastered),
        bookmarked: bookmarks.has(`char:${c.char}`),
      };
    });

    const prevLesson = db.get('SELECT id, slug, title FROM lessons WHERE lesson_order = ?', [lesson.lesson_order - 1]);
    const nextLesson = db.get('SELECT id, slug, title FROM lessons WHERE lesson_order = ?', [lesson.lesson_order + 1]);

    return res.json({
      lesson: {
        id: lesson.id,
        slug: lesson.slug,
        order: lesson.lesson_order,
        unit: lesson.unit,
        title: lesson.title,
        titleZh: lesson.title_zh,
        description: lesson.description,
        topics: JSON.parse(lesson.topics_json || '[]'),
        vocabCount: lesson.vocab_count,
        grammarCount: lesson.grammar_count,
        writingCharCount: lesson.writing_char_count,
      },
      vocabulary,
      grammar,
      characters,
      prevLesson: prevLesson || null,
      nextLesson: nextLesson || null,
    });
  });

  return router;
}
