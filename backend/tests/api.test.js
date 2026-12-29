import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Database } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let db;
let authToken;

async function reqJson(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  db = await Database.open(':memory:');
  await seedDatabase(db, { force: true });
  const app = createApp(db);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) db.close();
});

test('GET /api/health returns seeded HSK 3.0 counts', async () => {
  const { status, data } = await reqJson('/api/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.counts.lessons, 20);
  assert.equal(data.counts.vocabulary, 1000);
  assert.equal(data.counts.grammar, 208);
  assert.equal(data.counts.characters, 655);
});

test('Auth: register, login, demo login, and profile update', async () => {
  const reg = await reqJson('/api/auth/register', {
    method: 'POST',
    body: {
      username: 'tester_hsk3',
      email: 'tester@hsk3.vn',
      password: 'password123',
      displayName: 'Học Viên Test',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.data.token);
  assert.equal(reg.data.user.displayName, 'Học Viên Test');
  authToken = reg.data.token;

  const me = await reqJson('/api/auth/me', { token: authToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, 'tester@hsk3.vn');

  const demo = await reqJson('/api/auth/demo', { method: 'POST' });
  assert.equal(demo.status, 200);
  assert.equal(demo.data.user.email, 'demo@hsk3.vn');

  const patch = await reqJson('/api/auth/profile', {
    method: 'PATCH',
    token: authToken,
    body: { dailyGoal: 40 },
  });
  assert.equal(patch.status, 200);
  assert.equal(patch.data.user.dailyGoal, 40);
});

test('Lessons: lists 20 lessons and returns complete Lesson 1 detail', async () => {
  const list = await reqJson('/api/lessons', { token: authToken });
  assert.equal(list.status, 200);
  assert.equal(list.data.lessons.length, 20);

  const detail = await reqJson('/api/lessons/1', { token: authToken });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.vocabulary.length, 25);
  assert.equal(detail.data.grammar.length, 4);
  assert.equal(detail.data.characters.length, 8);
});

test('Vocabulary: search, filter HSK 3 new words, and update status', async () => {
  const res = await reqJson('/api/vocabulary?level=3&change=new&limit=10');
  assert.equal(res.status, 200);
  assert.equal(res.data.pagination.total, 186);

  const search = await reqJson('/api/vocabulary?level=all&search=高铁');
  assert.equal(search.status, 200);
  assert.ok(search.data.items.some((w) => w.hanzi === '高铁'));

  const wordId = res.data.items[0].id;
  const upd = await reqJson(`/api/vocabulary/${wordId}/status`, {
    method: 'POST',
    token: authToken,
    body: { status: 'mastered' },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.status, 'mastered');
});

test('Grammar: fetches all 81 Level 3 points and saves personal notes', async () => {
  const list = await reqJson('/api/grammar?level=3', { token: authToken });
  assert.equal(list.status, 200);
  assert.equal(list.data.items.length, 81);
  assert.ok(list.data.items.every((g) => g.examples.length >= 1 && g.exercise));

  const upd = await reqJson('/api/grammar/L3-54/progress', {
    method: 'POST',
    token: authToken,
    body: { status: 'mastered', notes: 'Nhớ đặt phó từ phủ định trước 把.' },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.data.status, 'mastered');
});

test('Characters: filters 150 HSK 3 writing characters and logs practice', async () => {
  const list = await reqJson('/api/characters?level=3&writingOnly=true&limit=200');
  assert.equal(list.status, 200);
  assert.equal(list.data.pagination.total, 150);

  const ch = list.data.items[0].char;
  const prac = await reqJson(`/api/characters/${encodeURIComponent(ch)}/practice`, {
    method: 'POST',
    token: authToken,
    body: { passedQuiz: true, mastered: true },
  });
  assert.equal(prac.status, 200);
  assert.equal(prac.data.mastered, true);
});

test('Flashcards SRS: loads due/new cards and updates SM-2 interval on review', async () => {
  const deck = await reqJson('/api/flashcards/due?level=3&limit=10', { token: authToken });
  assert.equal(deck.status, 200);
  assert.equal(deck.data.cards.length, 10);

  const cardId = deck.data.cards[0].id;
  const rev = await reqJson('/api/flashcards/review', {
    method: 'POST',
    token: authToken,
    body: { vocabId: cardId, rating: 3 },
  });
  assert.equal(rev.status, 200);
  assert.equal(rev.data.srs.intervalDays, 4);
  assert.equal(rev.data.srs.repetitions, 1);
});

test('Bookmarks: toggles and lists bookmarked items', async () => {
  const t1 = await reqJson('/api/bookmarks/toggle', {
    method: 'POST',
    token: authToken,
    body: { itemType: 'grammar', itemId: 'L3-38' },
  });
  assert.equal(t1.status, 200);
  assert.equal(t1.data.bookmarked, true);

  const list = await reqJson('/api/bookmarks', { token: authToken });
  assert.equal(list.status, 200);
  assert.equal(list.data.grammar.length, 1);
  assert.equal(list.data.grammar[0].id, 'L3-38');
});

test('Quiz & Mock Exam: generates 30-question HSK 3.0 mock exam and grades submission', async () => {
  const gen = await reqJson('/api/quiz/generate', {
    method: 'POST',
    token: authToken,
    body: { mode: 'mock_exam', level: 3 },
  });
  assert.equal(gen.status, 200);
  assert.equal(gen.data.totalQuestions, 30);

  const submittedItems = gen.data.questions.map((q, idx) => ({
    qid: q.qid,
    type: q.type,
    section: q.section,
    prompt: q.prompt,
    userAnswer: idx < 24 ? q.answer : 'wrong-answer',
    correctAnswer: q.answer,
    explanation: q.explanation,
    vocabId: q.vocabId,
    grammarId: q.grammarId,
  }));

  const sub = await reqJson('/api/quiz/submit', {
    method: 'POST',
    token: authToken,
    body: {
      mode: 'mock_exam',
      level: 3,
      durationSeconds: 420,
      items: submittedItems,
    },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.data.correctCount, 24);
  assert.equal(sub.data.scorePercent, 80);
  assert.equal(sub.data.passed, true);
  assert.equal(sub.data.saved, true);

  const hist = await reqJson('/api/quiz/history', { token: authToken });
  assert.equal(hist.status, 200);
  assert.equal(hist.data.attempts.length, 1);
});
