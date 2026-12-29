function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistractors(pool, excludeId, count, keyFn) {
  const seen = new Set();
  const excludedKey = keyFn(pool.find((x) => x.id === excludeId) || {});
  if (excludedKey) seen.add(excludedKey);
  const res = [];
  for (const item of shuffle(pool)) {
    if (item.id === excludeId) continue;
    const k = keyFn(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    res.push(item);
    if (res.length >= count) break;
  }
  return res;
}

function buildVocabQuestion(word, pool, idx) {
  const reverse = idx % 3 === 1;
  const distractors = pickDistractors(pool, word.id, 3, (w) => (reverse ? w.hanzi : w.vi));
  if (reverse) {
    const options = shuffle([word, ...distractors]).map((w) => ({
      value: w.hanzi,
      label: w.hanzi,
      sublabel: w.pinyin,
    }));
    return {
      qid: `v-${word.id}-${idx}`,
      type: 'vocab',
      section: 'Từ vựng',
      vocabId: word.id,
      prompt: `Chọn từ tiếng Trung đúng với nghĩa: "${word.vi}"`,
      promptSub: word.en ? `Gợi ý tiếng Anh: ${word.en}` : '',
      audioText: word.hanzi,
      options,
      answer: word.hanzi,
      explanation: `${word.hanzi} (${word.pinyin}) nghĩa là: ${word.vi}. Ví dụ: ${word.example_zh}`,
    };
  }
  const options = shuffle([word, ...distractors]).map((w) => ({
    value: w.vi,
    label: w.vi,
  }));
  return {
    qid: `v-${word.id}-${idx}`,
    type: 'vocab',
    section: 'Từ vựng',
    vocabId: word.id,
    prompt: word.hanzi,
    promptPinyin: word.pinyin,
    promptSub: word.pos ? `Từ loại: ${word.pos} · HSK ${word.level}` : `HSK ${word.level}`,
    audioText: word.hanzi,
    options,
    answer: word.vi,
    explanation: `${word.hanzi} (${word.pinyin}) = ${word.vi}. Ví dụ: ${word.example_zh} (${word.example_vi || word.example_en})`,
  };
}

function buildClozeQuestion(word, pool, idx) {
  const samePosPool = pool.filter((w) => w.pos && word.pos && w.pos[0] === word.pos[0]);
  const distractorPool = samePosPool.length >= 8 ? samePosPool : pool;
  const distractors = pickDistractors(distractorPool, word.id, 3, (w) => w.hanzi);
  const options = shuffle([word, ...distractors]).map((w) => ({
    value: w.hanzi,
    label: w.hanzi,
    sublabel: w.pinyin,
  }));
  const exMeaning = word.example_vi || word.example_en;
  return {
    qid: `c-${word.id}-${idx}`,
    type: 'cloze',
    section: 'Đọc hiểu · Điền từ',
    vocabId: word.id,
    prompt: word.example_cloze || word.example_zh.replace(word.hanzi, '＿＿'),
    promptSub: exMeaning ? `Ngữ cảnh: ${exMeaning}` : 'Chọn từ thích hợp nhất điền vào chỗ trống',
    audioText: word.example_zh,
    options,
    answer: word.hanzi,
    explanation: `Câu hoàn chỉnh: ${word.example_zh} (${word.example_pinyin})${exMeaning ? ` — ${exMeaning}` : ''}. Từ cần điền: ${word.hanzi} — ${word.vi}.`,
  };
}

function buildListeningQuestion(word, pool, idx) {
  const useSentence = idx % 2 === 1 && word.example_zh;
  const distractors = pickDistractors(pool, word.id, 3, (w) => w.hanzi);
  const options = shuffle([word, ...distractors]).map((w) => ({
    value: w.hanzi,
    label: `${w.hanzi} (${w.pinyin})`,
    sublabel: w.vi,
  }));
  const exMeaning = word.example_vi || word.example_en;
  return {
    qid: `l-${word.id}-${idx}`,
    type: 'listening',
    section: 'Nghe hiểu',
    vocabId: word.id,
    prompt: useSentence
      ? 'Nghe câu tiếng Trung sau và chọn từ khóa xuất hiện trong câu:'
      : 'Nghe phát âm và chọn từ vựng tương ứng:',
    promptSub: 'Nhấn nút loa để nghe lại (có thể chọn tốc độ chậm 0.72x)',
    audioText: useSentence ? word.example_zh : word.hanzi,
    hidePromptText: true,
    options,
    answer: word.hanzi,
    explanation: useSentence
      ? `Nội dung nghe: ${word.example_zh} (${word.example_pinyin})${exMeaning ? ` — ${exMeaning}` : ''}. Từ khóa: ${word.hanzi}: ${word.vi}.`
      : `Từ vừa đọc: ${word.hanzi} (${word.pinyin}) — ${word.vi}.`,
  };
}

function buildGrammarQuestion(g, idx) {
  const ex = g.exercise;
  const options = shuffle(ex.options).map((opt) => ({
    value: opt,
    label: opt,
  }));
  return {
    qid: `g-${g.id}-${idx}`,
    type: 'grammar',
    section: 'Ngữ pháp HSK 3.0',
    grammarId: g.id,
    grammarCode: g.code,
    prompt: ex.prompt,
    promptSub: `Chủ điểm ${g.code}: ${g.title}`,
    options,
    answer: ex.answer,
    explanation: `${ex.explanation_vi} (Công thức: ${g.formula})`,
  };
}

function buildReorderQuestion(word, idx) {
  const raw = (word.example_zh || '').replace(/[。！？.!?]+$/g, '').trim();
  const target = word.hanzi;
  let chunks = [];
  if (raw.includes('，')) {
    chunks = raw.split('，').flatMap((part) => {
      const p = part.trim();
      if (p.length <= 4) return [p];
      if (target && p.includes(target) && p !== target) {
        const i = p.indexOf(target);
        return [p.slice(0, i), target, p.slice(i + target.length)].filter(Boolean);
      }
      const mid = Math.ceil(p.length / 2);
      return [p.slice(0, mid), p.slice(mid)].filter(Boolean);
    });
  } else if (target && raw.includes(target) && raw !== target) {
    const i = raw.indexOf(target);
    const left = raw.slice(0, i);
    const right = raw.slice(i + target.length);
    const parts = [];
    if (left.length > 4) {
      const m = Math.ceil(left.length / 2);
      parts.push(left.slice(0, m), left.slice(m));
    } else if (left) {
      parts.push(left);
    }
    parts.push(target);
    if (right.length > 4) {
      const m = Math.ceil(right.length / 2);
      parts.push(right.slice(0, m), right.slice(m));
    } else if (right) {
      parts.push(right);
    }
    chunks = parts.filter(Boolean);
  } else {
    const step = Math.max(2, Math.ceil(raw.length / 4));
    for (let i = 0; i < raw.length; i += step) {
      chunks.push(raw.slice(i, i + step));
    }
  }

  if (chunks.length < 3) {
    chunks = raw
      .split('')
      .reduce((acc, ch, i) => {
        const bi = Math.floor(i / Math.max(1, Math.floor(raw.length / 4)));
        acc[bi] = (acc[bi] || '') + ch;
        return acc;
      }, [])
      .filter(Boolean);
  }

  let shuffled = shuffle(chunks);
  if (shuffled.join('') === chunks.join('') && chunks.length > 1) {
    shuffled = [...chunks.slice(1), chunks[0]];
  }

  const exMeaning = word.example_vi || word.example_en;
  return {
    qid: `r-${word.id}-${idx}`,
    type: 'reorder',
    section: 'Viết · Sắp xếp câu',
    vocabId: word.id,
    prompt: 'Sắp xếp các mảnh từ sau thành câu tiếng Trung hoàn chỉnh đúng ngữ pháp:',
    promptSub: exMeaning ? `Nghĩa tham khảo: ${exMeaning}` : `Từ khóa bài học: ${word.hanzi} (${word.vi})`,
    tokens: shuffled,
    answer: chunks.join(''),
    answerChunks: chunks,
    audioText: word.example_zh,
    explanation: `Câu đúng: ${word.example_zh} (${word.example_pinyin}) — ${exMeaning}`,
  };
}

export function generateQuiz(catalog, { mode = 'vocab', level = 3, lessonId = null, count = 10 }) {
  const safeCount = Math.min(Math.max(Number(count) || 10, 5), 40);
  const lessonObj = lessonId ? catalog.lessonById.get(Number(lessonId)) : null;
  const effectiveLevel = lessonObj?.level || (Number(level) >= 1 && Number(level) <= 4 ? Number(level) : 3);

  let vocabPool = catalog.vocabulary;
  if (lessonId) {
    vocabPool = vocabPool.filter((w) => w.lesson_id === Number(lessonId));
  } else {
    vocabPool = vocabPool.filter((w) => w.level === effectiveLevel);
  }
  if (vocabPool.length < 10) {
    vocabPool = catalog.vocabulary.filter((w) => w.level === effectiveLevel);
  }

  const sameLevelDistractors = catalog.vocabulary.filter((w) => w.level === effectiveLevel);
  const distractorPool = sameLevelDistractors.length >= 20 ? sameLevelDistractors : catalog.vocabulary;

  let grammarPool = catalog.grammar.filter((g) => Boolean(g.exercise));
  if (lessonId) {
    const scoped = grammarPool.filter((g) => g.lesson_id === Number(lessonId));
    if (scoped.length >= 3) {
      grammarPool = scoped;
    } else {
      grammarPool = grammarPool.filter((g) => g.level === effectiveLevel);
    }
  } else {
    const scoped = grammarPool.filter((g) => g.level === effectiveLevel);
    if (scoped.length >= 5) grammarPool = scoped;
  }

  let questions = [];
  let timeLimitSeconds = safeCount * 35;

  if (mode === 'mock_exam') {
    const listeningWords = shuffle(vocabPool.filter((w) => w.example_zh)).slice(0, 8);
    const clozeWords = shuffle(vocabPool.filter((w) => w.example_cloze)).slice(0, 8);
    const grammarQs = shuffle(grammarPool).slice(0, 8);
    const reorderCandidates = vocabPool.filter(
      (w) => w.example_zh && w.example_zh.length >= 5 && w.example_zh.length <= 24
    );
    const reorderWords = shuffle(reorderCandidates.length >= 6 ? reorderCandidates : vocabPool.filter((w) => w.example_zh)).slice(0, 6);

    questions = [
      ...listeningWords.map((w, i) => buildListeningQuestion(w, distractorPool, i)),
      ...clozeWords.map((w, i) => buildClozeQuestion(w, distractorPool, i)),
      ...grammarQs.map((g, i) => buildGrammarQuestion(g, i)),
      ...reorderWords.map((w, i) => buildReorderQuestion(w, i)),
    ];
    timeLimitSeconds = effectiveLevel >= 4 ? 30 * 60 : effectiveLevel === 1 ? 20 * 60 : 25 * 60;
  } else if (mode === 'lesson_test') {
    const vPick = shuffle(vocabPool).slice(0, 4);
    const cPick = shuffle(vocabPool.filter((w) => w.example_cloze)).slice(0, 3);
    const gPick = shuffle(grammarPool).slice(0, 3);
    const rCandidates = vocabPool.filter((w) => w.example_zh && w.example_zh.length >= 5);
    const rPick = shuffle(rCandidates).slice(0, 2);
    questions = [
      ...vPick.map((w, i) => buildVocabQuestion(w, distractorPool, i)),
      ...cPick.map((w, i) => buildClozeQuestion(w, distractorPool, i)),
      ...gPick.map((g, i) => buildGrammarQuestion(g, i)),
      ...rPick.map((w, i) => buildReorderQuestion(w, i)),
    ];
    timeLimitSeconds = 10 * 60;
  } else if (mode === 'cloze') {
    const picked = shuffle(vocabPool.filter((w) => w.example_cloze)).slice(0, safeCount);
    questions = picked.map((w, i) => buildClozeQuestion(w, distractorPool, i));
  } else if (mode === 'listening') {
    const picked = shuffle(vocabPool.filter((w) => w.example_zh)).slice(0, safeCount);
    questions = picked.map((w, i) => buildListeningQuestion(w, distractorPool, i));
  } else if (mode === 'grammar') {
    const picked = shuffle(grammarPool).slice(0, safeCount);
    questions = picked.map((g, i) => buildGrammarQuestion(g, i));
  } else if (mode === 'reorder') {
    const rCandidates = vocabPool.filter((w) => w.example_zh && w.example_zh.length >= 5 && w.example_zh.length <= 24);
    const picked = shuffle(rCandidates.length >= safeCount ? rCandidates : vocabPool.filter((w) => w.example_zh)).slice(
      0,
      safeCount
    );
    questions = picked.map((w, i) => buildReorderQuestion(w, i));
  } else {
    const picked = shuffle(vocabPool).slice(0, safeCount);
    questions = picked.map((w, i) => buildVocabQuestion(w, distractorPool, i));
  }

  return {
    mode,
    level: effectiveLevel,
    lessonId: lessonId ? Number(lessonId) : null,
    timeLimitSeconds,
    totalQuestions: questions.length,
    questions,
  };
}
