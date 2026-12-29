import { Router } from 'express';
import { formatReadingText } from './texts.js';

export function createLessonsRouter(store, { optionalAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const uid = req.user?.uid || null;
      const levelParam = String(req.query.level || 'all');

      const vocabStats = new Map();
      const grammarStats = new Map();
      const charStats = new Map();

      if (uid) {
        const [vMap, gMap, cMap] = await Promise.all([
          store.getUserVocabProgressMap(uid),
          store.getUserGrammarProgressMap(uid),
          store.getUserCharProgressMap(uid),
        ]);

        for (const p of vMap.values()) {
          if (!p.lessonId) continue;
          const prev = vocabStats.get(p.lessonId) || { mastered: 0, learning: 0 };
          if (p.status === 'mastered') prev.mastered += 1;
          else if (p.status === 'learning') prev.learning += 1;
          vocabStats.set(p.lessonId, prev);
        }
        for (const p of gMap.values()) {
          if (p.lessonId && p.status === 'mastered') {
            grammarStats.set(p.lessonId, (grammarStats.get(p.lessonId) || 0) + 1);
          }
        }
        for (const p of cMap.values()) {
          if (!p.lessonId || !p.mastered) continue;
          const lesson = catalog.lessonById.get(p.lessonId);
          if (!lesson) continue;
          const meta = catalog.charByGlyph.get(p.char);
          if (lesson.level === 1 || meta?.writing_level === lesson.level) {
            charStats.set(p.lessonId, (charStats.get(p.lessonId) || 0) + 1);
          }
        }
      }

      const filteredLessons =
        levelParam !== 'all' && ['1', '2', '3', '4'].includes(levelParam)
          ? catalog.lessons.filter((l) => l.level === Number(levelParam))
          : catalog.lessons;

      const lessons = filteredLessons.map((l) => {
        const vs = vocabStats.get(l.id) || { mastered: 0, learning: 0 };
        const gm = grammarStats.get(l.id) || 0;
        const cm = charStats.get(l.id) || 0;
        const totalItems = l.vocab_count + l.grammar_count + l.writing_char_count;
        const doneItems = vs.mastered + gm + cm;
        const completionPercent = totalItems > 0 ? Math.min(100, Math.round((doneItems / totalItems) * 100)) : 0;
        const rt = catalog.textByLessonId?.get(l.id);

        return {
          id: l.id,
          level: l.level || 3,
          slug: l.slug,
          order: l.order,
          unit: l.unit,
          title: l.title,
          titleZh: l.title_zh,
          description: l.description,
          topics: l.topics || [],
          vocabCount: l.vocab_count,
          grammarCount: l.grammar_count,
          writingCharCount: l.writing_char_count,
          hasReadingText: Boolean(rt),
          readingTitle: rt?.title_vi || '',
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
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:slugOrId', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const key = req.params.slugOrId;
      const lesson = /^\d+$/.test(key) ? catalog.lessonById.get(Number(key)) : catalog.lessonBySlug.get(key);

      if (!lesson) {
        return res.status(404).json({ error: 'Không tìm thấy bài học này.' });
      }

      const lessonLevel = lesson.level || 3;
      const uid = req.user?.uid || null;
      let vProg = new Map();
      let gProg = new Map();
      let cProg = new Map();
      const bookmarks = new Set();

      if (uid) {
        const [vm, gm, cm, bm] = await Promise.all([
          store.getUserVocabProgressMap(uid),
          store.getUserGrammarProgressMap(uid),
          store.getUserCharProgressMap(uid),
          store.getUserBookmarks(uid),
        ]);
        vProg = vm;
        gProg = gm;
        cProg = cm;
        bm.forEach((b) => bookmarks.add(`${b.itemType}:${b.itemId}`));
      }

      const vocabulary = catalog.vocabulary
        .filter((w) => w.lesson_id === lesson.id)
        .map((w) => ({
          id: w.id,
          no: w.no,
          hanzi: w.hanzi,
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
          chars: w.chars || [],
          lessonId: w.lesson_id,
          status: vProg.get(w.id)?.status || 'new',
          bookmarked: bookmarks.has(`vocab:${w.id}`),
        }));

      const grammar = catalog.grammar
        .filter((g) => g.lesson_id === lesson.id)
        .sort((a, b) => a.order - b.order)
        .map((g) => ({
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
          examples: g.examples || [],
          exercise: g.exercise || null,
          status: gProg.get(g.id)?.status || 'new',
          notes: gProg.get(g.id)?.notes || '',
          bookmarked: bookmarks.has(`grammar:${g.id}`),
        }));

      const characters = catalog.characters
        .filter((c) => c.lesson_id === lesson.id && (lessonLevel === 1 ? c.char_level === 1 : c.writing_level === lessonLevel))
        .sort((a, b) => a.stroke_count - b.stroke_count || a.char.localeCompare(b.char))
        .map((c) => {
          const cp = cProg.get(c.char);
          return {
            char: c.char,
            pinyin: c.pinyin || [],
            charLevel: c.char_level,
            writingLevel: c.writing_level,
            radical: c.radical,
            strokeCount: c.stroke_count,
            words: c.words || [],
            lessonId: c.lesson_id,
            practicedCount: cp?.practicedCount || 0,
            quizPassed: Boolean(cp?.quizPassed),
            mastered: Boolean(cp?.mastered),
            bookmarked: bookmarks.has(`char:${c.char}`),
          };
        });

      const readingText = formatReadingText(catalog.textByLessonId?.get(lesson.id));
      const prevLesson = catalog.lessons.find((l) => l.level === lessonLevel && l.order === lesson.order - 1) || null;
      const nextLesson = catalog.lessons.find((l) => l.level === lessonLevel && l.order === lesson.order + 1) || null;

      return res.json({
        lesson: {
          id: lesson.id,
          level: lessonLevel,
          slug: lesson.slug,
          order: lesson.order,
          unit: lesson.unit,
          title: lesson.title,
          titleZh: lesson.title_zh,
          description: lesson.description,
          topics: lesson.topics || [],
          vocabCount: lesson.vocab_count,
          grammarCount: lesson.grammar_count,
          writingCharCount: lesson.writing_char_count,
        },
        vocabulary,
        grammar,
        characters,
        readingText,
        prevLesson: prevLesson ? { id: prevLesson.id, level: prevLesson.level, order: prevLesson.order, slug: prevLesson.slug, title: prevLesson.title } : null,
        nextLesson: nextLesson ? { id: nextLesson.id, level: nextLesson.level, order: nextLesson.order, slug: nextLesson.slug, title: nextLesson.title } : null,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
