import { Router } from 'express';
import { z } from 'zod';

const submitExamSchema = z.object({
  durationSeconds: z.number().int().min(0).max(86400).optional().default(0),
  answers: z.record(z.string(), z.string()).default({}),
});

function countHanzi(text) {
  const matches = String(text || '').match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

function sanitizeQuestionForClient(q) {
  const clean = {
    qid: q.qid,
    number: q.number,
    skill: q.skill,
    part: q.part,
    partTitle: q.partTitle,
    type: q.type,
    prompt: q.prompt,
  };
  if (q.promptPinyin) clean.promptPinyin = q.promptPinyin;
  if (q.options) clean.options = q.options;
  if (q.audioText) clean.audioText = q.audioText;
  if (q.passage) clean.passage = q.passage;
  if (q.passagePinyin) clean.passagePinyin = q.passagePinyin;
  if (q.wordBank) clean.wordBank = q.wordBank;
  if (q.hintPinyin) clean.hintPinyin = q.hintPinyin;
  if (q.targetWord) clean.targetWord = q.targetWord;
  if (q.minChars) clean.minChars = q.minChars;
  if (q.recommendedConnectors) clean.recommendedConnectors = q.recommendedConnectors;
  return clean;
}

function gradeQuestion(q, rawAnswer) {
  const userAnswer = String(rawAnswer || '').trim();

  if (q.type === 'mcq') {
    const normUser = userAnswer.toUpperCase();
    const isCorrect = normUser !== '' && normUser === q.answer;
    const chosenOpt = q.options?.find((o) => o.key === normUser);
    const correctOpt = q.options?.find((o) => o.key === q.answer);
    return {
      isCorrect,
      credit: isCorrect ? 1 : 0,
      userAnswer: chosenOpt ? `${chosenOpt.key}. ${chosenOpt.label}` : '',
      correctAnswer: correctOpt ? `${correctOpt.key}. ${correctOpt.label}` : q.answer,
      feedbackVi: isCorrect ? 'Chính xác!' : `Đáp án đúng là ${q.answer}.`,
    };
  }

  if (q.type === 'char_fill') {
    const cleaned = userAnswer.replace(/[\s，。！？,.!?]/g, '');
    const isCorrect = cleaned !== '' && cleaned === q.answer;
    return {
      isCorrect,
      credit: isCorrect ? 1 : 0,
      userAnswer: cleaned,
      correctAnswer: q.answer,
      feedbackVi: isCorrect
        ? `Chính xác! Chữ Hán cần điền là 「${q.answer}」.`
        : `Chưa đúng. Chữ Hán chuẩn theo gợi ý (${q.hintPinyin}) là 「${q.answer}」.`,
    };
  }

  if (q.type === 'sentence_write') {
    const hanziCount = countHanzi(userAnswer);
    const requiredParts = String(q.targetWord || '')
      .split('……')
      .map((s) => s.trim())
      .filter(Boolean);
    const missingParts = requiredParts.filter((part) => !userAnswer.includes(part));
    const minChars = q.minChars || 6;

    if (!userAnswer) {
      return {
        isCorrect: false,
        credit: 0,
        userAnswer: '',
        correctAnswer: q.modelAnswer,
        feedbackVi: 'Bạn bỏ trống câu này. Hãy tham khảo câu mẫu chuẩn bên dưới!',
      };
    }

    const hasAllKeywords = missingParts.length === 0;
    const longEnough = hanziCount >= minChars;
    if (hasAllKeywords && longEnough) {
      return {
        isCorrect: true,
        credit: 1,
        userAnswer,
        correctAnswer: q.modelAnswer,
        feedbackVi: `Đạt yêu cầu! Câu chứa đúng từ khóa 「${q.targetWord}」 và có ${hanziCount} chữ Hán (≥ ${minChars}). Hãy đối chiếu thêm ngữ pháp với câu mẫu bên dưới.`,
      };
    }
    if (hasAllKeywords && hanziCount >= 4) {
      return {
        isCorrect: false,
        credit: 0.5,
        userAnswer,
        correctAnswer: q.modelAnswer,
        feedbackVi: `Đã dùng từ 「${q.targetWord}」 nhưng câu hơi ngắn (${hanziCount}/${minChars} chữ Hán) — nên bổ sung đầy đủ chủ ngữ/vị ngữ như câu mẫu.`,
      };
    }
    return {
      isCorrect: false,
      credit: 0,
      userAnswer,
      correctAnswer: q.modelAnswer,
      feedbackVi: !hasAllKeywords
        ? `Thiếu từ khóa bắt buộc 「${missingParts.join(' / ')}」 trong câu.`
        : `Câu mới có ${hanziCount} chữ Hán (cần tối thiểu ${minChars} chữ Hán hoàn chỉnh).`,
    };
  }

  if (q.type === 'essay_write') {
    const hanziCount = countHanzi(userAnswer);
    const minChars = q.minChars || 80;
    const connectors = Array.isArray(q.recommendedConnectors) ? q.recommendedConnectors : [];
    const usedConnectors = connectors.filter((c) => userAnswer.includes(c));

    let credit = 0;
    let feedbackVi = '';
    if (hanziCount === 0) {
      credit = 0;
      feedbackVi = 'Bạn chưa viết đoạn văn. Hãy đọc kỹ bài mẫu điểm cao kèm Pinyin & dịch Việt bên dưới!';
    } else if (hanziCount >= minChars && usedConnectors.length >= 2) {
      credit = 1;
      feedbackVi = `Xuất sắc! Bài viết đạt ${hanziCount}/${minChars} chữ Hán và dùng ${usedConnectors.length} từ nối/từ khóa liên kết (${usedConnectors.slice(0, 4).join('、')}).`;
    } else if (hanziCount >= minChars) {
      credit = 0.85;
      feedbackVi = `Đạt yêu cầu độ dài (${hanziCount}/${minChars} chữ Hán)! Nên lồng thêm 2–3 liên từ HSK 4 (虽然…但是、不仅…而且、首先…其次) để nâng điểm lập luận.`;
    } else if (hanziCount >= Math.floor(minChars * 0.6)) {
      credit = 0.55;
      feedbackVi = `Bài viết mới đạt ${hanziCount}/${minChars} chữ Hán (hơi thiếu độ dài chuẩn HSK 4). Cần mở rộng thêm chi tiết và cảm nhận ở phần kết.`;
    } else {
      credit = 0.25;
      feedbackVi = `Bài viết mới có ${hanziCount} chữ Hán, còn khá xa mốc tối thiểu ${minChars} chữ của đề thi thật.`;
    }

    return {
      isCorrect: credit >= 0.7,
      credit,
      hanziCount,
      userAnswer,
      correctAnswer: q.modelAnswer,
      feedbackVi,
    };
  }

  return {
    isCorrect: false,
    credit: 0,
    userAnswer,
    correctAnswer: q.answer || '',
    feedbackVi: '',
  };
}

export function createExamsRouter(store, { optionalAuth }) {
  const router = Router();

  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const levelParam = String(req.query.level || 'all');
      const filtered =
        levelParam !== 'all' && ['1', '2', '3', '4'].includes(levelParam)
          ? catalog.exams.filter((e) => e.level === Number(levelParam))
          : catalog.exams;

      const exams = filtered.map((e) => ({
        id: e.id,
        code: e.code,
        level: e.level,
        setNumber: e.setNumber,
        title: e.title,
        subtitle: e.subtitle,
        formatBadge: e.formatBadge,
        timeLimitMinutes: e.timeLimitMinutes,
        totalQuestions: e.totalQuestions,
        maxScore: e.maxScore,
        passScore: e.passScore,
        showPinyin: e.showPinyin,
        listeningPlaysAllowed: e.listeningPlaysAllowed,
        sections: e.sections,
        reviewTipsVi: e.reviewTipsVi,
        speakingNoteVi: e.speakingNoteVi,
      }));

      return res.json({ exams });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const exam = catalog.examById.get(req.params.id);
      if (!exam) {
        return res.status(404).json({ error: 'Không tìm thấy bộ đề thi này.' });
      }

      return res.json({
        exam: {
          id: exam.id,
          code: exam.code,
          level: exam.level,
          setNumber: exam.setNumber,
          title: exam.title,
          subtitle: exam.subtitle,
          formatBadge: exam.formatBadge,
          timeLimitMinutes: exam.timeLimitMinutes,
          timeLimitSeconds: exam.timeLimitMinutes * 60,
          totalQuestions: exam.totalQuestions,
          maxScore: exam.maxScore,
          passScore: exam.passScore,
          showPinyin: exam.showPinyin,
          listeningPlaysAllowed: exam.listeningPlaysAllowed,
          sections: exam.sections,
          reviewTipsVi: exam.reviewTipsVi,
          speakingNoteVi: exam.speakingNoteVi,
          questions: exam.questions.map(sanitizeQuestionForClient),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/submit', optionalAuth, async (req, res, next) => {
    try {
      const catalog = await store.getCatalog();
      const exam = catalog.examById.get(req.params.id);
      if (!exam) {
        return res.status(404).json({ error: 'Không tìm thấy bộ đề thi này.' });
      }

      const parsed = submitExamSchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dữ liệu nộp bài thi không hợp lệ.' });
      }

      const { durationSeconds, answers } = parsed.data;
      const skillAcc = new Map();
      for (const sec of exam.sections) {
        skillAcc.set(sec.skill, {
          skill: sec.skill,
          section: sec.label,
          total: 0,
          correct: 0,
          earnedWeight: 0,
          totalWeight: 0,
          maxScore: sec.maxScore,
        });
      }

      let correctCount = 0;
      const graded = exam.questions.map((q) => {
        const resQ = gradeQuestion(q, answers[q.qid] || '');
        if (resQ.isCorrect) correctCount += 1;

        // Weight HSK 4 essay (Q70) as 5x (50% of Writing 100 pts, 5 sentences = 50% of Writing) just like CTI!
        const weight = q.type === 'essay_write' ? 5 : 1;
        const acc = skillAcc.get(q.skill);
        if (acc) {
          acc.total += 1;
          if (resQ.isCorrect) acc.correct += 1;
          acc.totalWeight += weight;
          acc.earnedWeight += resQ.credit * weight;
        }

        return {
          qid: q.qid,
          number: q.number,
          skill: q.skill,
          part: q.part,
          partTitle: q.partTitle,
          type: q.type,
          prompt: q.prompt,
          promptPinyin: q.promptPinyin || '',
          passage: q.passage || '',
          audioText: q.audioText || '',
          audioTranscript: q.audioTranscript || '',
          audioPinyin: q.audioPinyin || '',
          modelAnswer: q.modelAnswer || '',
          modelPinyin: q.modelPinyin || '',
          modelVi: q.modelVi || '',
          targetWord: q.targetWord || '',
          userAnswer: resQ.userAnswer,
          correctAnswer: resQ.correctAnswer,
          isCorrect: resQ.isCorrect,
          credit: resQ.credit,
          hanziCount: resQ.hanziCount,
          feedbackVi: resQ.feedbackVi,
          explanationVi: q.explanationVi || '',
        };
      });

      const sectionBreakdown = [...skillAcc.values()].map((acc) => {
        const skillScore = acc.totalWeight > 0 ? Math.round((acc.earnedWeight / acc.totalWeight) * acc.maxScore) : 0;
        const percent = acc.totalWeight > 0 ? Math.round((acc.earnedWeight / acc.totalWeight) * 100) : 0;
        return {
          skill: acc.skill,
          section: acc.section,
          total: acc.total,
          correct: acc.correct,
          score: skillScore,
          maxScore: acc.maxScore,
          percent,
        };
      });

      const hskScore = sectionBreakdown.reduce((sum, s) => sum + s.score, 0);
      const passed = hskScore >= exam.passScore;
      const totalQuestions = exam.questions.length;
      const scorePercent = Math.round((hskScore / exam.maxScore) * 100);

      let attemptId = null;
      if (req.user?.uid) {
        const attempt = await store.createQuizAttempt(req.user.uid, {
          mode: 'real_exam',
          level: exam.level,
          lessonId: 0,
          examId: exam.id,
          examTitle: exam.title,
          hskScore,
          maxHskScore: exam.maxScore,
          totalQuestions,
          correctCount,
          scorePercent,
          durationSeconds,
          sectionBreakdown,
        });
        attemptId = attempt.id;
        await store.recordStudyActivity(
          req.user.uid,
          { actions: Math.min(totalQuestions, 25), quizzes: 1 },
          req.user.displayName
        );
      }

      return res.json({
        attemptId,
        examId: exam.id,
        examCode: exam.code,
        examTitle: exam.title,
        level: exam.level,
        totalQuestions,
        correctCount,
        hskScore,
        maxScore: exam.maxScore,
        passScore: exam.passScore,
        scorePercent,
        passed,
        durationSeconds,
        sectionBreakdown,
        speakingNoteVi: exam.speakingNoteVi,
        graded,
        saved: Boolean(req.user?.uid),
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
