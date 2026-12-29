import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../src/config.js';
import { createApp } from '../src/app.js';

function createMockStore() {
  const lessons = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'lessons.json'), 'utf8'));
  const vocabulary = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'vocabulary.json'), 'utf8'));
  const grammar = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'grammar.json'), 'utf8'));
  const characters = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'characters.json'), 'utf8'));
  const texts = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'texts.json'), 'utf8'));
  const exams = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'exams.json'), 'utf8'));

  const catalog = {
    lessons,
    lessonById: new Map(lessons.map((l) => [l.id, l])),
    lessonBySlug: new Map(lessons.map((l) => [l.slug, l])),
    vocabulary,
    vocabById: new Map(vocabulary.map((w) => [w.id, w])),
    grammar,
    grammarById: new Map(grammar.map((g) => [g.id, g])),
    characters,
    charByGlyph: new Map(characters.map((c) => [c.char, c])),
    texts,
    textByLessonId: new Map(texts.map((t) => [t.lesson_id, t])),
    exams,
    examById: new Map(exams.map((e) => [e.id, e])),
  };

  const profiles = new Map();
  const vocabProg = new Map();
  const grammarProg = new Map();
  const charProg = new Map();
  const bookmarks = new Map();
  const attempts = [];
  const studyLogs = new Map();

  return {
    async verifyIdToken(token) {
      if (token === 'valid-firebase-token') {
        return { uid: 'uid_test_1', email: 'learner@example.com', name: 'Học Viên Test', email_verified: true };
      }
      throw new Error('Invalid token');
    },
    async getCatalog() {
      return catalog;
    },
    async getOrCreateProfile(uid, fallbackName = 'Học viên HSK 3') {
      if (!profiles.has(uid)) {
        profiles.set(uid, {
          uid,
          displayName: fallbackName,
          dailyGoal: 25,
          streakDays: 0,
          lastStudyDate: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      return profiles.get(uid);
    },
    async updateProfile(uid, updates) {
      const p = await this.getOrCreateProfile(uid);
      const next = { ...p, ...updates, updatedAt: new Date().toISOString() };
      profiles.set(uid, next);
      return next;
    },
    async getUserVocabProgressMap(uid) {
      const map = new Map();
      for (const v of vocabProg.values()) if (v.ownerId === uid) map.set(v.vocabId, v);
      return map;
    },
    async getVocabProgress(uid, vocabId) {
      return vocabProg.get(`${uid}_${vocabId}`) || null;
    },
    async saveVocabProgress(uid, vocabId, record) {
      const doc = { ownerId: uid, vocabId, ...record, updatedAt: new Date().toISOString() };
      vocabProg.set(`${uid}_${vocabId}`, doc);
      return doc;
    },
    async deleteVocabProgress(uid, vocabId) {
      vocabProg.delete(`${uid}_${vocabId}`);
    },
    async getUserGrammarProgressMap(uid) {
      const map = new Map();
      for (const g of grammarProg.values()) if (g.ownerId === uid) map.set(g.grammarId, g);
      return map;
    },
    async getGrammarProgress(uid, grammarId) {
      return grammarProg.get(`${uid}_${grammarId}`) || null;
    },
    async saveGrammarProgress(uid, grammarId, record) {
      const doc = { ownerId: uid, grammarId, ...record, updatedAt: new Date().toISOString() };
      grammarProg.set(`${uid}_${grammarId}`, doc);
      return doc;
    },
    async getUserCharProgressMap(uid) {
      const map = new Map();
      for (const c of charProg.values()) if (c.ownerId === uid) map.set(c.char, c);
      return map;
    },
    async getCharProgress(uid, ch) {
      return charProg.get(`${uid}_${ch}`) || null;
    },
    async saveCharProgress(uid, ch, record) {
      const doc = { ownerId: uid, char: ch, ...record, updatedAt: new Date().toISOString() };
      charProg.set(`${uid}_${ch}`, doc);
      return doc;
    },
    async getUserBookmarks(uid) {
      return [...bookmarks.values()].filter((b) => b.ownerId === uid);
    },
    async toggleBookmark(uid, itemType, itemId) {
      const key = `${uid}_${itemType}_${itemId}`;
      if (bookmarks.has(key)) {
        bookmarks.delete(key);
        return false;
      }
      bookmarks.set(key, { ownerId: uid, itemType, itemId, createdAt: new Date().toISOString() });
      return true;
    },
    async createQuizAttempt(uid, attempt) {
      const doc = { id: `att_${attempts.length + 1}`, ownerId: uid, ...attempt, createdAt: new Date().toISOString() };
      attempts.unshift(doc);
      return doc;
    },
    async getUserQuizAttempts(uid, limit = 30) {
      return attempts.filter((a) => a.ownerId === uid).slice(0, limit);
    },
    async getUserStudyLogs(uid) {
      const map = new Map();
      for (const l of studyLogs.values()) if (l.ownerId === uid) map.set(l.studyDate, l);
      return map;
    },
    async recordStudyActivity(uid, { actions = 1, reviews = 0, quizzes = 0 } = {}, fallbackName) {
      const today = new Date().toISOString().slice(0, 10);
      const key = `${uid}_${today}`;
      const prev = studyLogs.get(key) || { ownerId: uid, studyDate: today, actionsCount: 0, reviewsCount: 0, quizzesCount: 0 };
      studyLogs.set(key, {
        ...prev,
        actionsCount: prev.actionsCount + actions,
        reviewsCount: prev.reviewsCount + reviews,
        quizzesCount: prev.quizzesCount + quizzes,
      });
      const p = await this.getOrCreateProfile(uid, fallbackName);
      p.streakDays = Math.max(1, p.streakDays);
      p.lastStudyDate = today;
    },
  };
}

let server;
let baseUrl;
const TOKEN = 'valid-firebase-token';

async function reqJson(urlPath, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  const app = createApp(createMockStore());
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health returns complete HSK 1-4 (3.0) counts', async () => {
  const { status, data } = await reqJson('/api/health');
  assert.equal(status, 200);
  assert.equal(data.counts.lessons, 67);
  assert.equal(data.counts.vocabulary, 2000);
  assert.equal(data.counts.grammar, 286);
  assert.equal(data.counts.characters, 1096);
  assert.equal(data.counts.texts, 67);
  assert.equal(data.counts.exams, 8);
});

test('Overview: returns level-scoped stats and 4-level breakdown for HSK 1-4', async () => {
  const ov4 = await reqJson('/api/overview?level=4', { token: TOKEN });
  assert.equal(ov4.status, 200);
  assert.equal(ov4.data.selectedLevel, 4);
  assert.equal(ov4.data.byLevel.length, 4);
  assert.equal(ov4.data.totals.vocabLevel, 1000);
  assert.equal(ov4.data.totals.grammarLevel, 76);
  assert.equal(ov4.data.totals.writingCharsLevel, 150);
  assert.equal(ov4.data.totals.lessonsLevel, 25);
  assert.equal(ov4.data.recommendedLesson.level, 4);

  const ov1 = await reqJson('/api/overview?level=1');
  assert.equal(ov1.status, 200);
  assert.equal(ov1.data.selectedLevel, 1);
  assert.equal(ov1.data.totals.vocabLevel, 300);
  assert.equal(ov1.data.totals.grammarLevel, 48);
  assert.equal(ov1.data.totals.lessonsLevel, 12);
});

test('Firebase Auth profile sync & update works and rejects unauthenticated writes', async () => {
  const unauth = await reqJson('/api/auth/me');
  assert.equal(unauth.status, 401);

  const me = await reqJson('/api/auth/me', { token: TOKEN });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.uid, 'uid_test_1');

  const patch = await reqJson('/api/auth/profile', {
    method: 'PATCH',
    token: TOKEN,
    body: { dailyGoal: 40 },
  });
  assert.equal(patch.status, 200);
  assert.equal(patch.data.user.dailyGoal, 40);
});

test('Lessons: lists all 67 lessons and filters per level (HSK 1, 2, 3, 4)', async () => {
  const listAll = await reqJson('/api/lessons', { token: TOKEN });
  assert.equal(listAll.status, 200);
  assert.equal(listAll.data.lessons.length, 67);

  const list1 = await reqJson('/api/lessons?level=1');
  const list2 = await reqJson('/api/lessons?level=2');
  const list3 = await reqJson('/api/lessons?level=3');
  const list4 = await reqJson('/api/lessons?level=4');
  assert.equal(list1.data.lessons.length, 12);
  assert.equal(list2.data.lessons.length, 10);
  assert.equal(list3.data.lessons.length, 20);
  assert.equal(list4.data.lessons.length, 25);

  const detailL3 = await reqJson('/api/lessons/1', { token: TOKEN });
  assert.equal(detailL3.status, 200);
  assert.equal(detailL3.data.lesson.level, 3);
  assert.equal(detailL3.data.vocabulary.length, 25);
  assert.equal(detailL3.data.grammar.length, 4);
  assert.equal(detailL3.data.characters.length, 8);
  assert.equal(detailL3.data.prevLesson, null);

  const detailL1 = await reqJson('/api/lessons/101', { token: TOKEN });
  assert.equal(detailL1.status, 200);
  assert.equal(detailL1.data.lesson.level, 1);
  assert.ok(detailL1.data.vocabulary.length >= 20);
  assert.ok(detailL1.data.characters.length > 0);

  const detailL4 = await reqJson('/api/lessons/401', { token: TOKEN });
  assert.equal(detailL4.status, 200);
  assert.equal(detailL4.data.lesson.level, 4);
  assert.equal(detailL4.data.vocabulary.length, 40);
  assert.ok(detailL4.data.characters.length > 0);
});

test('Vocabulary: filters HSK 1-4 words, 186 new HSK 3 words, searches 高铁, and updates status', async () => {
  const res = await reqJson('/api/vocabulary?level=3&change=new&limit=10');
  assert.equal(res.status, 200);
  assert.equal(res.data.pagination.total, 186);

  const l4 = await reqJson('/api/vocabulary?level=4&limit=10');
  assert.equal(l4.status, 200);
  assert.equal(l4.data.pagination.total, 1000);
  assert.ok(l4.data.items.every((w) => Boolean(w.vi)));

  const search = await reqJson('/api/vocabulary?level=all&search=%E9%AB%98%E9%93%81');
  assert.equal(search.status, 200);
  assert.ok(search.data.items.some((w) => w.hanzi === '高铁'));

  const wordId = res.data.items[0].id;
  const upd = await reqJson(`/api/vocabulary/${wordId}/status`, {
    method: 'POST',
    token: TOKEN,
    body: { status: 'mastered' },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.status, 'mastered');
});

test('Grammar: fetches all 286 HSK 1-4 points (48/81/81/76) and saves personal notes', async () => {
  const l1 = await reqJson('/api/grammar?level=1');
  const l2 = await reqJson('/api/grammar?level=2');
  const l3 = await reqJson('/api/grammar?level=3', { token: TOKEN });
  const l4 = await reqJson('/api/grammar?level=4');
  assert.equal(l1.data.items.length, 48);
  assert.equal(l2.data.items.length, 81);
  assert.equal(l3.data.items.length, 81);
  assert.equal(l4.data.items.length, 76);

  const upd = await reqJson('/api/grammar/L3-54/progress', {
    method: 'POST',
    token: TOKEN,
    body: { status: 'mastered', notes: 'Đặt phó từ phủ định trước 把.' },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.status, 'mastered');
});

test('Characters: filters writing chars across HSK 2 (100), 3 (150), 4 (150) and logs stroke practice', async () => {
  const l2w = await reqJson('/api/characters?level=2&writingOnly=true&limit=200');
  const l3w = await reqJson('/api/characters?level=3&writingOnly=true&limit=200');
  const l4w = await reqJson('/api/characters?level=4&writingOnly=true&limit=200');
  const allW = await reqJson('/api/characters?level=all&writingOnly=true&limit=50');
  assert.equal(l2w.data.pagination.total, 100);
  assert.equal(l3w.data.pagination.total, 150);
  assert.equal(l4w.data.pagination.total, 150);
  assert.equal(allW.data.pagination.total, 400);

  const ch = l4w.data.items[0].char;
  const prac = await reqJson(`/api/characters/${encodeURIComponent(ch)}/practice`, {
    method: 'POST',
    token: TOKEN,
    body: { passedQuiz: true, mastered: true },
  });
  assert.equal(prac.status, 200);
  assert.equal(prac.data.mastered, true);
});

test('Flashcards SRS: loads HSK 4 deck, updates SM-2 interval, and returns level stats', async () => {
  const deck = await reqJson('/api/flashcards/due?level=4&limit=10', { token: TOKEN });
  assert.equal(deck.status, 200);
  assert.equal(deck.data.cards.length, 10);
  assert.ok(deck.data.cards.every((c) => c.level === 4));

  const cardId = deck.data.cards[0].id;
  const rev = await reqJson('/api/flashcards/review', {
    method: 'POST',
    token: TOKEN,
    body: { vocabId: cardId, rating: 3 },
  });
  assert.equal(rev.status, 200);
  assert.equal(rev.data.srs.intervalDays, 4);

  const stats = await reqJson('/api/flashcards/stats?level=4', { token: TOKEN });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.unseen, 999);
});

test('Bookmarks: toggles and lists saved items', async () => {
  const t1 = await reqJson('/api/bookmarks/toggle', {
    method: 'POST',
    token: TOKEN,
    body: { itemType: 'grammar', itemId: 'L4-01' },
  });
  assert.equal(t1.status, 200);
  assert.equal(t1.data.bookmarked, true);

  const list = await reqJson('/api/bookmarks', { token: TOKEN });
  assert.equal(list.status, 200);
  assert.equal(list.data.grammar.length, 1);
});

test('Quiz & Mock Exam: generates 30-question exams for HSK 1, 2, 3, and 4 and grades submission', async () => {
  for (const lv of [1, 2, 3, 4]) {
    const gen = await reqJson('/api/quiz/generate', {
      method: 'POST',
      token: TOKEN,
      body: { mode: 'mock_exam', level: lv },
    });
    assert.equal(gen.status, 200);
    assert.equal(gen.data.level, lv);
    assert.equal(gen.data.totalQuestions, 30);
  }

  const genL4 = await reqJson('/api/quiz/generate', {
    method: 'POST',
    token: TOKEN,
    body: { mode: 'mock_exam', level: 4 },
  });

  const items = genL4.data.questions.map((q, idx) => ({
    qid: q.qid,
    type: q.type,
    section: q.section,
    prompt: q.prompt,
    userAnswer: idx < 24 ? q.answer : 'wrong',
    correctAnswer: q.answer,
    explanation: q.explanation,
    vocabId: q.vocabId,
    grammarId: q.grammarId,
  }));

  const sub = await reqJson('/api/quiz/submit', {
    method: 'POST',
    token: TOKEN,
    body: { mode: 'mock_exam', level: 4, durationSeconds: 420, items },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.scorePercent, 80);
  assert.equal(sub.data.passed, true);
  assert.equal(sub.data.saved, true);

  const hist = await reqJson('/api/quiz/history', { token: TOKEN });
  assert.equal(hist.status, 200);
  assert.equal(hist.data.attempts.length, 1);
  assert.equal(hist.data.attempts[0].level, 4);
});

test('Reading Texts (Bài khóa): covers all 67 lessons with 3-4 paragraph study blocks', async () => {
  const allRes = await reqJson('/api/texts');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.data.texts.length, 67);

  for (const lid of [101, 201, 1, 401, 425]) {
    const lessonRes = await reqJson(`/api/lessons/${lid}`);
    assert.equal(lessonRes.status, 200);
    const rt = lessonRes.data.readingText;
    assert.ok(rt, `Lesson ${lid} should include readingText`);
    assert.ok(rt.paragraphs.length >= 6);
    assert.ok(rt.studyBlocks.length >= 2);
    for (const b of rt.studyBlocks) {
      const span = b.toParagraph - b.fromParagraph + 1;
      assert.ok(span >= 3 && span <= 4, `Study block span should be 3-4 paragraphs, got ${span}`);
    }
    assert.ok(rt.questions.length >= 2);
  }
});

test('Realistic HSK 3.0 Exams: lists 8 papers, strips answers/transcripts on GET, and grades server-side on submit', async () => {
  const listAll = await reqJson('/api/exams');
  assert.equal(listAll.status, 200);
  assert.equal(listAll.data.exams.length, 8);

  for (const lv of [1, 2, 3, 4]) {
    const byLv = await reqJson(`/api/exams?level=${lv}`);
    assert.equal(byLv.status, 200);
    assert.equal(byLv.data.exams.length, 2);
  }

  // Fetch HSK 4 Exam 1 and verify anti-cheat stripping
  const getE4 = await reqJson('/api/exams/hsk4-real-01');
  assert.equal(getE4.status, 200);
  assert.equal(getE4.data.exam.questions.length, 70);
  assert.equal(getE4.data.exam.listeningPlaysAllowed, 1);
  assert.equal(getE4.data.exam.showPinyin, false);
  for (const q of getE4.data.exam.questions) {
    assert.equal(q.answer, undefined);
    assert.equal(q.audioTranscript, undefined);
    assert.equal(q.modelAnswer, undefined);
  }

  // Load ground truth from seed to test accurate server-side grading for HSK 4 (MCQ + sentence_write + 80-char essay)
  const seedExams = JSON.parse(fs.readFileSync(path.join(config.seedDir, 'exams.json'), 'utf8'));
  const e4Seed = seedExams.find((e) => e.id === 'hsk4-real-01');
  const answers = {};
  for (const q of e4Seed.questions) {
    if (q.type === 'mcq') answers[q.qid] = q.answer;
    else if (q.type === 'sentence_write') answers[q.qid] = q.modelAnswer;
    else if (q.type === 'essay_write') answers[q.qid] = q.modelAnswer;
  }

  const subE4 = await reqJson('/api/exams/hsk4-real-01/submit', {
    method: 'POST',
    token: TOKEN,
    body: { durationSeconds: 2100, answers },
  });
  assert.equal(subE4.status, 200);
  assert.equal(subE4.data.hskScore, 300);
  assert.equal(subE4.data.maxScore, 300);
  assert.equal(subE4.data.passed, true);
  assert.equal(subE4.data.saved, true);
  assert.ok(subE4.data.graded[0].audioTranscript.length > 0);
  assert.ok(subE4.data.graded[69].modelAnswer.length >= 80);

  // Also test HSK 2 char_fill grading
  const e2Seed = seedExams.find((e) => e.id === 'hsk2-real-01');
  const e2Ans = {};
  for (const q of e2Seed.questions) {
    e2Ans[q.qid] = q.answer;
  }
  const subE2 = await reqJson('/api/exams/hsk2-real-01/submit', {
    method: 'POST',
    token: TOKEN,
    body: { durationSeconds: 1800, answers: e2Ans },
  });
  assert.equal(subE2.status, 200);
  assert.equal(subE2.data.hskScore, 300);
  assert.equal(subE2.data.passed, true);
});

