import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from '../config.js';

function loadSeedJson(filename) {
  const fullPath = path.join(config.seedDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

const CATALOG_VERSION = '3.0-2026-hsk1-4-v3';

export class FirestoreStore {
  constructor(firestore, adminAuth) {
    this.db = firestore;
    this.auth = adminAuth;
    this.catalog = null;
    this._catalogPromise = null;
  }

  static createDefault() {
    const app =
      getApps()[0] ||
      initializeApp({
        credential: applicationDefault(),
        projectId: config.projectId,
      });
    const firestore = getFirestore(app, config.firestoreDatabaseId);
    const adminAuth = getAuth(app);
    return new FirestoreStore(firestore, adminAuth);
  }

  async verifyIdToken(token) {
    return this.auth.verifyIdToken(token);
  }

  /**
   * Loads official HSK 3.0 syllabus shards from Firestore `curriculum_catalog`.
   * Seeds missing or older-version shards from `backend/data/seed/*.json` on boot
   * so all primary catalog records live persistently in Firestore Enterprise.
   */
  async getCatalog() {
    if (this.catalog) return this.catalog;
    if (this._catalogPromise) return this._catalogPromise;

    this._catalogPromise = this._loadOrSeedCatalog()
      .then((cat) => {
        this.catalog = cat;
        return cat;
      })
      .finally(() => {
        this._catalogPromise = null;
      });

    return this._catalogPromise;
  }

  async _loadOrSeedCatalog() {
    const shardIds = [
      'lessons',
      'vocab_l1',
      'vocab_l2',
      'vocab_l3',
      'vocab_l4_a',
      'vocab_l4_b',
      'grammar_1_2',
      'grammar_3_4',
      'chars_1_3',
      'chars_4',
      'texts_1_2',
      'texts_3',
      'texts_4',
      'exams_l1',
      'exams_l2',
      'exams_l3',
      'exams_l4',
    ];
    const refs = shardIds.map((id) => this.db.collection('curriculum_catalog').doc(id));
    const snaps = await Promise.all(refs.map((r) => r.get()));

    const byId = new Map();
    let needsSeed = false;
    snaps.forEach((snap, idx) => {
      const data = snap.exists ? snap.data() : null;
      if (data && data.version === CATALOG_VERSION && Array.isArray(data.items)) {
        byId.set(shardIds[idx], data.items);
      } else {
        needsSeed = true;
      }
    });

    if (needsSeed) {
      const lessons = loadSeedJson('lessons.json');
      const vocabulary = loadSeedJson('vocabulary.json');
      const grammar = loadSeedJson('grammar.json');
      const characters = loadSeedJson('characters.json');
      const texts = loadSeedJson('texts.json');
      const exams = loadSeedJson('exams.json');

      const vocabL4 = vocabulary.filter((w) => w.level === 4);
      const midL4 = Math.ceil(vocabL4.length / 2);

      const seedMap = {
        lessons,
        vocab_l1: vocabulary.filter((w) => w.level === 1),
        vocab_l2: vocabulary.filter((w) => w.level === 2),
        vocab_l3: vocabulary.filter((w) => w.level === 3),
        vocab_l4_a: vocabL4.slice(0, midL4),
        vocab_l4_b: vocabL4.slice(midL4),
        grammar_1_2: grammar.filter((g) => g.level <= 2),
        grammar_3_4: grammar.filter((g) => g.level >= 3),
        chars_1_3: characters.filter((c) => c.char_level <= 3),
        chars_4: characters.filter((c) => c.char_level >= 4),
        texts_1_2: texts.filter((t) => t.level <= 2),
        texts_3: texts.filter((t) => t.level === 3),
        texts_4: texts.filter((t) => t.level === 4),
        exams_l1: exams.filter((e) => e.level === 1),
        exams_l2: exams.filter((e) => e.level === 2),
        exams_l3: exams.filter((e) => e.level === 3),
        exams_l4: exams.filter((e) => e.level === 4),
      };

      const nowIso = new Date().toISOString();
      const writes = [];
      for (const id of shardIds) {
        if (!byId.has(id)) {
          byId.set(id, seedMap[id]);
          writes.push(
            this.db
              .collection('curriculum_catalog')
              .doc(id)
              .set({
                kind: id,
                version: CATALOG_VERSION,
                items: seedMap[id],
                updatedAt: nowIso,
              })
          );
        }
      }
      await Promise.all(writes);
    }

    const lessons = [...byId.get('lessons')].sort((a, b) => (a.level || 3) - (b.level || 3) || a.order - b.order);
    const vocabulary = [
      ...byId.get('vocab_l1'),
      ...byId.get('vocab_l2'),
      ...byId.get('vocab_l3'),
      ...byId.get('vocab_l4_a'),
      ...byId.get('vocab_l4_b'),
    ].sort((a, b) => a.level - b.level || a.no - b.no);
    const grammar = [...byId.get('grammar_1_2'), ...byId.get('grammar_3_4')].sort(
      (a, b) => a.level - b.level || a.order - b.order
    );
    const characters = [...byId.get('chars_1_3'), ...byId.get('chars_4')];
    const texts = [...byId.get('texts_1_2'), ...byId.get('texts_3'), ...byId.get('texts_4')].sort(
      (a, b) => a.level - b.level || a.order - b.order
    );
    const exams = [
      ...byId.get('exams_l1'),
      ...byId.get('exams_l2'),
      ...byId.get('exams_l3'),
      ...byId.get('exams_l4'),
    ].sort((a, b) => a.level - b.level || a.setNumber - b.setNumber);

    return {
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
  }

  // ---- User Profiles ----
  async getOrCreateProfile(uid, fallbackName = 'Học viên HSK 3.0') {
    const ref = this.db.collection('user_profiles').doc(uid);
    const snap = await ref.get();
    if (snap.exists) {
      return snap.data();
    }
    const nowIso = new Date().toISOString();
    const profile = {
      uid,
      displayName: (fallbackName || 'Học viên HSK 3.0').slice(0, 80),
      dailyGoal: 25,
      streakDays: 0,
      lastStudyDate: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await ref.set(profile);
    return profile;
  }

  async updateProfile(uid, updates) {
    const existing = await this.getOrCreateProfile(uid);
    const next = {
      ...existing,
      ...(updates.displayName !== undefined ? { displayName: updates.displayName.slice(0, 80) } : {}),
      ...(updates.dailyGoal !== undefined ? { dailyGoal: updates.dailyGoal } : {}),
      updatedAt: new Date().toISOString(),
    };
    await this.db.collection('user_profiles').doc(uid).set(next);
    return next;
  }

  // ---- Vocab Progress ----
  async getUserVocabProgressMap(uid) {
    const snap = await this.db.collection('vocab_progress').where('ownerId', '==', uid).get();
    const map = new Map();
    snap.forEach((doc) => {
      const d = doc.data();
      map.set(d.vocabId, d);
    });
    return map;
  }

  async getVocabProgress(uid, vocabId) {
    const snap = await this.db.collection('vocab_progress').doc(`${uid}_${vocabId}`).get();
    return snap.exists ? snap.data() : null;
  }

  async saveVocabProgress(uid, vocabId, record) {
    const docId = `${uid}_${vocabId}`;
    const payload = {
      ownerId: uid,
      vocabId,
      level: Number(record.level || 3),
      lessonId: Number(record.lessonId || 0),
      status: record.status,
      repetitions: Number(record.repetitions || 0),
      intervalDays: Number(record.intervalDays || 0),
      easeFactor: Number(record.easeFactor || 2.5),
      lapses: Number(record.lapses || 0),
      nextReviewAt: record.nextReviewAt || '',
      updatedAt: new Date().toISOString(),
    };
    await this.db.collection('vocab_progress').doc(docId).set(payload);
    return payload;
  }

  async deleteVocabProgress(uid, vocabId) {
    await this.db.collection('vocab_progress').doc(`${uid}_${vocabId}`).delete();
  }

  // ---- Grammar Progress ----
  async getUserGrammarProgressMap(uid) {
    const snap = await this.db.collection('grammar_progress').where('ownerId', '==', uid).get();
    const map = new Map();
    snap.forEach((doc) => {
      const d = doc.data();
      map.set(d.grammarId, d);
    });
    return map;
  }

  async getGrammarProgress(uid, grammarId) {
    const snap = await this.db.collection('grammar_progress').doc(`${uid}_${grammarId}`).get();
    return snap.exists ? snap.data() : null;
  }

  async saveGrammarProgress(uid, grammarId, record) {
    const docId = `${uid}_${grammarId}`;
    const payload = {
      ownerId: uid,
      grammarId,
      level: Number(record.level || 3),
      lessonId: Number(record.lessonId || 0),
      status: record.status || 'studying',
      notes: String(record.notes || '').slice(0, 1500),
      updatedAt: new Date().toISOString(),
    };
    await this.db.collection('grammar_progress').doc(docId).set(payload);
    return payload;
  }

  // ---- Character Progress ----
  async getUserCharProgressMap(uid) {
    const snap = await this.db.collection('char_progress').where('ownerId', '==', uid).get();
    const map = new Map();
    snap.forEach((doc) => {
      const d = doc.data();
      map.set(d.char, d);
    });
    return map;
  }

  async getCharProgress(uid, ch) {
    const snap = await this.db.collection('char_progress').doc(`${uid}_${ch}`).get();
    return snap.exists ? snap.data() : null;
  }

  async saveCharProgress(uid, ch, record) {
    const docId = `${uid}_${ch}`;
    const payload = {
      ownerId: uid,
      char: ch,
      writingLevel: Number(record.writingLevel || 0),
      lessonId: Number(record.lessonId || 0),
      practicedCount: Number(record.practicedCount || 0),
      quizPassed: Boolean(record.quizPassed),
      mastered: Boolean(record.mastered),
      updatedAt: new Date().toISOString(),
    };
    await this.db.collection('char_progress').doc(docId).set(payload);
    return payload;
  }

  // ---- Bookmarks ----
  async getUserBookmarks(uid) {
    const snap = await this.db.collection('bookmarks').where('ownerId', '==', uid).get();
    const items = [];
    snap.forEach((doc) => items.push(doc.data()));
    items.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return items;
  }

  async toggleBookmark(uid, itemType, itemId) {
    const docId = `${uid}_${itemType}_${itemId}`;
    const ref = this.db.collection('bookmarks').doc(docId);
    const snap = await ref.get();
    if (snap.exists) {
      await ref.delete();
      return false;
    }
    await ref.set({
      ownerId: uid,
      itemType,
      itemId,
      createdAt: new Date().toISOString(),
    });
    return true;
  }

  // ---- Quiz Attempts ----
  async createQuizAttempt(uid, attempt) {
    const ref = this.db.collection('quiz_attempts').doc();
    const payload = {
      id: ref.id,
      ownerId: uid,
      mode: String(attempt.mode),
      level: Number(attempt.level || 3),
      lessonId: Number(attempt.lessonId || 0),
      totalQuestions: Number(attempt.totalQuestions),
      correctCount: Number(attempt.correctCount),
      scorePercent: Number(attempt.scorePercent),
      durationSeconds: Number(attempt.durationSeconds || 0),
      sectionBreakdown: Array.isArray(attempt.sectionBreakdown) ? attempt.sectionBreakdown.slice(0, 10) : [],
      ...(attempt.examId ? { examId: String(attempt.examId).slice(0, 48) } : {}),
      ...(attempt.examTitle ? { examTitle: String(attempt.examTitle).slice(0, 120) } : {}),
      ...(attempt.hskScore !== undefined ? { hskScore: Number(attempt.hskScore) } : {}),
      ...(attempt.maxHskScore !== undefined ? { maxHskScore: Number(attempt.maxHskScore) } : {}),
      createdAt: new Date().toISOString(),
    };
    await ref.set(payload);
    return payload;
  }

  async getUserQuizAttempts(uid, limit = 30) {
    const snap = await this.db.collection('quiz_attempts').where('ownerId', '==', uid).get();
    const list = [];
    snap.forEach((doc) => {
      const d = doc.data();
      list.push({ id: doc.id, ...d });
    });
    list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return list.slice(0, limit);
  }

  // ---- Study Logs & Streaks ----
  async getUserStudyLogs(uid) {
    const snap = await this.db.collection('study_logs').where('ownerId', '==', uid).get();
    const map = new Map();
    snap.forEach((doc) => {
      const d = doc.data();
      map.set(d.studyDate, d);
    });
    return map;
  }

  async recordStudyActivity(uid, { actions = 1, reviews = 0, quizzes = 0 } = {}, fallbackName) {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
    const logRef = this.db.collection('study_logs').doc(`${uid}_${today}`);
    const logSnap = await logRef.get();
    const prev = logSnap.exists ? logSnap.data() : { actionsCount: 0, reviewsCount: 0, quizzesCount: 0 };

    await logRef.set({
      ownerId: uid,
      studyDate: today,
      actionsCount: (prev.actionsCount || 0) + actions,
      reviewsCount: (prev.reviewsCount || 0) + reviews,
      quizzesCount: (prev.quizzesCount || 0) + quizzes,
      updatedAt: new Date().toISOString(),
    });

    const profile = await this.getOrCreateProfile(uid, fallbackName);
    let nextStreak = profile.streakDays || 0;
    if (profile.lastStudyDate === today) {
      if (nextStreak === 0) nextStreak = 1;
    } else if (profile.lastStudyDate === yesterday) {
      nextStreak += 1;
    } else {
      nextStreak = 1;
    }

    await this.db
      .collection('user_profiles')
      .doc(uid)
      .set({
        ...profile,
        streakDays: nextStreak,
        lastStudyDate: today,
        updatedAt: new Date().toISOString(),
      });
  }
}
