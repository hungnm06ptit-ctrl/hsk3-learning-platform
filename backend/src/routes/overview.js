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
    level: l.level || 3,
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

function buildLevelStats(catalog, vocabMap, grammarMap, charMap) {
  const levels = [1, 2, 3, 4];
  return levels.map((lv) => {
    const lessonsTotal = catalog.lessons.filter((l) => l.level === lv).length;
    const vocabTotal = catalog.vocabulary.filter((w) => w.level === lv).length;
    const vocabNewIn30 = catalog.vocabulary.filter((w) => w.level === lv && w.change === 'new').length;
    const grammarTotal = catalog.grammar.filter((g) => g.level === lv).length;
    const charsReadTotal = catalog.characters.filter((c) => c.char_level === lv).length;
    const writingCharsTotal = catalog.characters.filter((c) => c.writing_level === lv).length;

    let vocabMastered = 0;
    let vocabLearning = 0;
    if (vocabMap) {
      for (const prog of vocabMap.values()) {
        if (prog.level !== lv) continue;
        if (prog.status === 'mastered') vocabMastered += 1;
        else if (prog.status === 'learning') vocabLearning += 1;
      }
    }

    let grammarMastered = 0;
    if (grammarMap) {
      for (const gp of grammarMap.values()) {
        if (gp.level === lv && gp.status === 'mastered') grammarMastered += 1;
      }
    }

    let charsMastered = 0;
    if (charMap) {
      for (const cp of charMap.values()) {
        if (!cp.mastered) continue;
        const meta = catalog.charByGlyph.get(cp.char);
        if (!meta) continue;
        if (lv === 1 ? meta.char_level === 1 : meta.writing_level === lv) {
          charsMastered += 1;
        }
      }
    }

    const charsTarget = lv === 1 ? charsReadTotal : writingCharsTotal;
    const denom = vocabTotal + grammarTotal + charsTarget;
    const done = vocabMastered + grammarMastered + charsMastered;
    const completionPercent = denom > 0 ? Math.min(100, Math.round((done / denom) * 100)) : 0;

    return {
      level: lv,
      lessonsTotal,
      vocabTotal,
      vocabNewIn30,
      grammarTotal,
      charsReadTotal,
      writingCharsTotal,
      charsTarget,
      vocabMastered,
      vocabLearning,
      grammarMastered,
      charsMastered,
      completionPercent,
    };
  });
}

export function createOverviewRouter(store, { optionalAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const rawLevel = Number(req.query.level);
      const selectedLevel = [1, 2, 3, 4].includes(rawLevel) ? rawLevel : 3;

      const uid = req.user?.uid || null;
      let profile = null;
      let vocabMap = null;
      let grammarMap = null;
      let charMap = null;
      let bookmarks = [];
      let studyLogs = new Map();
      let attempts = [];

      if (uid) {
        [profile, vocabMap, grammarMap, charMap, bookmarks, studyLogs, attempts] = await Promise.all([
          store.getOrCreateProfile(uid, req.user.displayName),
          store.getUserVocabProgressMap(uid),
          store.getUserGrammarProgressMap(uid),
          store.getUserCharProgressMap(uid),
          store.getUserBookmarks(uid),
          store.getUserStudyLogs(uid),
          store.getUserQuizAttempts(uid, 6),
        ]);
      }

      const byLevel = buildLevelStats(catalog, vocabMap, grammarMap, charMap);
      const activeStats = byLevel.find((x) => x.level === selectedLevel) || byLevel[2];
      const l3Stats = byLevel.find((x) => x.level === 3) || byLevel[2];

      const totals = {
        vocabTotal: catalog.vocabulary.length,
        vocabLevel: activeStats.vocabTotal,
        vocabLevelNewIn30: activeStats.vocabNewIn30,
        vocabLevel3: l3Stats.vocabTotal,
        vocabNewIn30: activeStats.vocabNewIn30,
        grammarTotal: catalog.grammar.length,
        grammarLevel: activeStats.grammarTotal,
        grammarLevel3: l3Stats.grammarTotal,
        charsTotal: catalog.characters.length,
        charsReadLevel: activeStats.charsReadTotal,
        writingCharsLevel: activeStats.writingCharsTotal,
        charsTargetLevel: activeStats.charsTarget,
        writingCharsTotal: catalog.characters.filter((c) => Boolean(c.writing_level)).length,
        writingCharsLevel3: l3Stats.writingCharsTotal,
        lessonsTotal: catalog.lessons.length,
        lessonsLevel: activeStats.lessonsTotal,
      };

      const levelLessons = catalog.lessons.filter((l) => l.level === selectedLevel);

      if (!uid) {
        const firstLesson = levelLessons[0] || catalog.lessons[0] || null;
        return res.json({
          authenticated: false,
          selectedLevel,
          byLevel,
          totals,
          progress: {
            vocabMastered: 0,
            vocabLearning: 0,
            vocabMasteredL3: 0,
            vocabLearningL3: 0,
            vocabMasteredAll: 0,
            grammarMastered: 0,
            grammarMasteredL3: 0,
            grammarMasteredAll: 0,
            charsMastered: 0,
            charsMasteredL3: 0,
            charsMasteredAll: 0,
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

      const nowIso = new Date().toISOString();
      const today = nowIso.slice(0, 10);

      let vocabMasteredAll = 0;
      let dueFlashcards = 0;
      const masteredByLesson = new Map();

      for (const prog of vocabMap.values()) {
        if (prog.status === 'mastered') {
          vocabMasteredAll += 1;
          if (prog.lessonId) {
            masteredByLesson.set(prog.lessonId, (masteredByLesson.get(prog.lessonId) || 0) + 1);
          }
        }
        if (prog.nextReviewAt && prog.nextReviewAt <= nowIso) {
          dueFlashcards += 1;
        }
      }

      let grammarMasteredAll = 0;
      for (const gp of grammarMap.values()) {
        if (gp.status === 'mastered') grammarMasteredAll += 1;
      }

      let charsMasteredAll = 0;
      for (const cp of charMap.values()) {
        if (cp.mastered) charsMasteredAll += 1;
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

      let recommended = levelLessons[0] || catalog.lessons[0] || null;
      let recMastered = recommended ? masteredByLesson.get(recommended.id) || 0 : 0;
      for (const l of levelLessons) {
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
        selectedLevel,
        byLevel,
        totals,
        progress: {
          vocabMastered: activeStats.vocabMastered,
          vocabLearning: activeStats.vocabLearning,
          vocabMasteredL3: l3Stats.vocabMastered,
          vocabLearningL3: l3Stats.vocabLearning,
          vocabMasteredAll,
          grammarMastered: activeStats.grammarMastered,
          grammarMasteredL3: l3Stats.grammarMastered,
          grammarMasteredAll,
          charsMastered: activeStats.charsMastered,
          charsMasteredL3: l3Stats.charsMastered,
          charsMasteredAll,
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
