import { Router } from 'express';

function buildEmptyHeatmap(days) {
  const list = [];
  const now = Date.now();
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now - i * 86400 * 1000).toISOString().slice(0, 10);
    list.push({ date, actions: 0, reviews: 0, quizzes: 0 });
  }
  return list;
}

function formatLessonBrief(l, masteredVocab = 0) {
  return {
    id: l.id,
    slug: l.slug,
    order: l.order,
    unit: l.unit,
    title: l.title,
    titleZh: l.title_zh,
    description: l.description,
    vocabCount: l.vocab_count,
    grammarCount: l.grammar_count,
    writingCharCount: l.writing_char_count,
    masteredVocab,
  };
}

export function createOverviewRouter(store, { optionalAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const totals = {
        vocabTotal: catalog.vocabulary.length,
        vocabLevel3: catalog.vocabulary.filter((w) => w.level === 3).length,
        vocabNewIn30: catalog.vocabulary.filter((w) => w.level === 3 && w.change === 'new').length,
        grammarTotal: catalog.grammar.length,
        grammarLevel3: catalog.grammar.filter((g) => g.level === 3).length,
        charsTotal: catalog.characters.length,
        writingCharsLevel3: catalog.characters.filter((c) => c.writing_level === 3).length,
        lessonsTotal: catalog.lessons.length,
      };

      const uid = req.user?.uid || null;
      if (!uid) {
        const firstLesson = catalog.lessons[0] || null;
        return res.json({
          authenticated: false,
          totals,
          progress: {
            vocabMasteredL3: 0,
            vocabLearningL3: 0,
            vocabMasteredAll: 0,
            grammarMasteredL3: 0,
            charsMasteredL3: 0,
            dueFlashcards: 0,
            bookmarksCount: 0,
            todayActions: 0,
            dailyGoal: 25,
            streakDays: 0,
          },
          heatmap: buildEmptyHeatmap(14),
          recommendedLesson: firstLesson ? formatLessonBrief(firstLesson) : null,
          recentAttempts: [],
        });
      }

      const [profile, vocabMap, grammarMap, charMap, bookmarks, studyLogs, attempts] = await Promise.all([
        store.getOrCreateProfile(uid, req.user.displayName),
        store.getUserVocabProgressMap(uid),
        store.getUserGrammarProgressMap(uid),
        store.getUserCharProgressMap(uid),
        store.getUserBookmarks(uid),
        store.getUserStudyLogs(uid),
        store.getUserQuizAttempts(uid, 6),
      ]);

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);

      let vocabMasteredL3 = 0;
      let vocabLearningL3 = 0;
      let vocabMasteredAll = 0;
      let dueFlashcards = 0;
      const masteredByLesson = new Map();

      for (const prog of vocabMap.values()) {
        if (prog.status === 'mastered') {
          vocabMasteredAll += 1;
          if (prog.level === 3) vocabMasteredL3 += 1;
          if (prog.lessonId) {
            masteredByLesson.set(prog.lessonId, (masteredByLesson.get(prog.lessonId) || 0) + 1);
          }
        } else if (prog.status === 'learning' && prog.level === 3) {
          vocabLearningL3 += 1;
        }
        if (prog.nextReviewAt && prog.nextReviewAt <= nowIso) {
          dueFlashcards += 1;
        }
      }

      let grammarMasteredL3 = 0;
      for (const gp of grammarMap.values()) {
        if (gp.level === 3 && gp.status === 'mastered') grammarMasteredL3 += 1;
      }

      let charsMasteredL3 = 0;
      for (const cp of charMap.values()) {
        if (cp.writingLevel === 3 && cp.mastered) charsMasteredL3 += 1;
      }

      const todayLog = studyLogs.get(today);
      const heatmap = buildEmptyHeatmap(14).map((slot) => {
        const hit = studyLogs.get(slot.date);
        return hit
          ? {
              date: slot.date,
              actions: hit.actionsCount || 0,
              reviews: hit.reviewsCount || 0,
              quizzes: hit.quizzesCount || 0,
            }
          : slot;
      });

      let recommended = catalog.lessons[0] || null;
      let recMastered = 0;
      for (const l of catalog.lessons) {
        const done = masteredByLesson.get(l.id) || 0;
        if (done < l.vocab_count) {
          recommended = l;
          recMastered = done;
          break;
        }
      }

      const recentAttempts = attempts.map((a) => ({
        id: a.id,
        mode: a.mode,
        level: a.level,
        lesson_id: a.lessonId || null,
        total_questions: a.totalQuestions,
        correct_count: a.correctCount,
        score_percent: a.scorePercent,
        duration_seconds: a.durationSeconds,
        created_at: a.createdAt,
      }));

      return res.json({
        authenticated: true,
        totals,
        progress: {
          vocabMasteredL3,
          vocabLearningL3,
          vocabMasteredAll,
          grammarMasteredL3,
          charsMasteredL3,
          dueFlashcards,
          bookmarksCount: bookmarks.length,
          todayActions: todayLog?.actionsCount || 0,
          dailyGoal: profile.dailyGoal || 25,
          streakDays: profile.streakDays || 0,
        },
        heatmap,
        recommendedLesson: recommended ? formatLessonBrief(recommended, recMastered) : null,
        recentAttempts,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
