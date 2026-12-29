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

test('GET /api/health returns complete HSK 3.0 counts', async () => {
  const { status, data } = await reqJson('/api/health');
  assert.equal(status, 200);
  assert.equal(data.counts.lessons, 20);
  assert.equal(data.counts.vocabulary, 1000);
  assert.equal(data.counts.grammar, 208);
  assert.equal(data.counts.characters, 655);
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

test('Lessons: lists 20 lessons and returns Lesson 1 detail', async () => {
  const list = await reqJson('/api/lessons', { token: TOKEN });
  assert.equal(list.status, 200);
  assert.equal(list.data.lessons.length, 20);

  const detail = await reqJson('/api/lessons/1', { token: TOKEN });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.vocabulary.length, 25);
  assert.equal(detail.data.grammar.length, 4);
  assert.equal(detail.data.characters.length, 8);
});

test('Vocabulary: filters 186 new HSK 3.0 words, searches 高铁, and updates status', async () => {
  const res = await reqJson('/api/vocabulary?level=3&change=new&limit=10');
  assert.equal(res.status, 200);
  assert.equal(res.data.pagination.total, 186);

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

test('Grammar: fetches all 81 Level 3 points and saves personal notes', async () => {
  const list = await reqJson('/api/grammar?level=3', { token: TOKEN });
  assert.equal(list.status, 200);
  assert.equal(list.data.items.length, 81);

  const upd = await reqJson('/api/grammar/L3-54/progress', {
    method: 'POST',
    token: TOKEN,
    body: { status: 'mastered', notes: 'Đặt phó từ phủ định trước 把.' },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.status, 'mastered');
});

test('Characters: filters 150 HSK 3 writing characters and logs stroke practice', async () => {
  const list = await reqJson('/api/characters?level=3&writingOnly=true&limit=200');
  assert.equal(list.status, 200);
  assert.equal(list.data.pagination.total, 150);

  const ch = list.data.items[0].char;
  const prac = await reqJson(`/api/characters/${encodeURIComponent(ch)}/practice`, {
    method: 'POST',
    token: TOKEN,
    body: { passedQuiz: true, mastered: true },
  });
  assert.equal(prac.status, 200);
  assert.equal(prac.data.mastered, true);
});

test('Flashcards SRS: loads deck and updates SM-2 interval on review', async () => {
  const deck = await reqJson('/api/flashcards/due?level=3&limit=10', { token: TOKEN });
  assert.equal(deck.status, 200);
  assert.equal(deck.data.cards.length, 10);

  const cardId = deck.data.cards[0].id;
  const rev = await reqJson('/api/flashcards/review', {
    method: 'POST',
    token: TOKEN,
    body: { vocabId: cardId, rating: 3 },
  });
  assert.equal(rev.status, 200);
  assert.equal(rev.data.srs.intervalDays, 4);
});

test('Bookmarks: toggles and lists saved items', async () => {
  const t1 = await reqJson('/api/bookmarks/toggle', {
    method: 'POST',
    token: TOKEN,
    body: { itemType: 'grammar', itemId: 'L3-38' },
  });
  assert.equal(t1.status, 200);
  assert.equal(t1.data.bookmarked, true);

  const list = await reqJson('/api/bookmarks', { token: TOKEN });
  assert.equal(list.status, 200);
  assert.equal(list.data.grammar.length, 1);
});

test('Quiz & Mock Exam: generates 30-question exam and grades submission', async () => {
  const gen = await reqJson('/api/quiz/generate', {
    method: 'POST',
    token: TOKEN,
    body: { mode: 'mock_exam', level: 3 },
  });
  assert.equal(gen.status, 200);
  assert.equal(gen.data.totalQuestions, 30);

  const items = gen.data.questions.map((q, idx) => ({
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
    body: { mode: 'mock_exam', level: 3, durationSeconds: 420, items },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.scorePercent, 80);
  assert.equal(sub.data.passed, true);
  assert.equal(sub.data.saved, true);

  const hist = await reqJson('/api/quiz/history', { token: TOKEN });
  assert.equal(hist.status, 200);
  assert.equal(hist.data.attempts.length, 1);
});
