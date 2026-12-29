import { Router } from 'express';

function serializeText(t) {
  return {
    id: t.id,
    lessonId: t.lesson_id,
    level: t.level,
    order: t.order,
    titleZh: t.title_zh,
    titlePinyin: t.title_pinyin,
    titleVi: t.title_vi,
    type: t.type,
    genreVi: t.genre_vi,
    introVi: t.intro_vi,
    paragraphs: t.paragraphs || [],
    studyBlocks: (t.study_blocks || []).map((b) => ({
      blockIndex: b.block_index,
      fromParagraph: b.from_paragraph,
      toParagraph: b.to_paragraph,
      labelVi: b.label_vi,
    })),
    keyVocab: t.key_vocab || [],
    culturalNoteVi: t.cultural_note_vi || '',
    questions: (t.questions || []).map((q) => ({
      prompt: q.prompt,
      options: q.options,
      answer: q.answer,
      explanationVi: q.explanation_vi,
    })),
  };
}

export function formatReadingText(t) {
  return t ? serializeText(t) : null;
}

export function createTextsRouter(store, { optionalAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const levelParam = String(req.query.level || 'all');
      const filtered =
        levelParam !== 'all' && ['1', '2', '3', '4'].includes(levelParam)
          ? catalog.texts.filter((t) => t.level === Number(levelParam))
          : catalog.texts;

      const texts = filtered.map((t) => ({
        id: t.id,
        lessonId: t.lesson_id,
        level: t.level,
        order: t.order,
        titleZh: t.title_zh,
        titlePinyin: t.title_pinyin,
        titleVi: t.title_vi,
        type: t.type,
        genreVi: t.genre_vi,
        introVi: t.intro_vi,
        paragraphCount: (t.paragraphs || []).length,
        blockCount: (t.study_blocks || []).length,
      }));

      return res.json({ texts });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:lessonId', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const lid = Number(req.params.lessonId);
      const text = Number.isFinite(lid) ? catalog.textByLessonId.get(lid) : null;
      if (!text) {
        return res.status(404).json({ error: 'Không tìm thấy bài khóa cho bài học này.' });
      }
      return res.json({ text: serializeText(text) });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
