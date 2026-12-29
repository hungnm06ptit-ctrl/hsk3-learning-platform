import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { getDb } from './database.js';

function loadJson(filename) {
  const fullPath = path.join(config.seedDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

export async function seedDatabase(dbInstance, { force = false } = {}) {
  const db = dbInstance || (await getDb());

  const existingVocab = db.get('SELECT COUNT(*) AS cnt FROM vocabulary');
  const shouldSeedCurriculum = force || !existingVocab || existingVocab.cnt === 0;

  if (shouldSeedCurriculum) {
    const lessons = loadJson('lessons.json');
    const vocabulary = loadJson('vocabulary.json');
    const grammar = loadJson('grammar.json');
    const characters = loadJson('characters.json');

    db.transaction(() => {
      for (const l of lessons) {
        db.run(
          `INSERT OR REPLACE INTO lessons
            (id, slug, lesson_order, unit, title, title_zh, description, topics_json, vocab_count, grammar_count, writing_char_count)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            l.id,
            l.slug,
            l.order,
            l.unit,
            l.title,
            l.title_zh,
            l.description,
            JSON.stringify(l.topics || []),
            l.vocab_count,
            l.grammar_count,
            l.writing_char_count,
          ]
        );
      }

      for (const w of vocabulary) {
        db.run(
          `INSERT OR REPLACE INTO vocabulary
            (id, no, hanzi, hanzi_official, traditional, pinyin, pinyin_numbered, level, pos, pos_en_json, vi, en,
             example_zh, example_pinyin, example_en, example_cloze, hsk2_level, change_type, topic_tags_json,
             register, tone_pattern, tone_sandhi_surface, has_neutral_tone, has_erhua, chars_json, lesson_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            w.id,
            w.no,
            w.hanzi,
            w.hanzi_official,
            w.traditional,
            w.pinyin,
            w.pinyin_numbered,
            w.level,
            w.pos || '',
            JSON.stringify(w.pos_en || []),
            w.vi,
            w.en,
            w.example_zh || '',
            w.example_pinyin || '',
            w.example_en || '',
            w.example_cloze || '',
            w.hsk2_level ?? null,
            w.change || 'same',
            JSON.stringify(w.topic_tags || []),
            w.register || 'neutral',
            w.tone_pattern || '',
            w.tone_sandhi_surface || '',
            w.has_neutral_tone ? 1 : 0,
            w.has_erhua ? 1 : 0,
            JSON.stringify(w.chars || []),
            w.lesson_id ?? null,
          ]
        );
      }

      for (const g of grammar) {
        db.run(
          `INSERT OR REPLACE INTO grammar_points
            (id, code, sort_order, level, lesson_id, category, title, title_raw, formula,
             explanation_vi, tips_vi, raw_pdf_notes, examples_json, exercise_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            g.id,
            g.code,
            g.order,
            g.level,
            g.lesson_id ?? null,
            g.category,
            g.title,
            g.title_raw || '',
            g.formula || '',
            g.explanation_vi || '',
            g.tips_vi || '',
            g.raw_pdf_notes || '',
            JSON.stringify(g.examples || []),
            g.exercise ? JSON.stringify(g.exercise) : null,
          ]
        );
      }

      for (const c of characters) {
        db.run(
          `INSERT OR REPLACE INTO characters
            (char, pinyin_json, char_level, writing_level, radical, stroke_count, words_json, lesson_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            c.char,
            JSON.stringify(c.pinyin || []),
            c.char_level,
            c.writing_level ?? null,
            c.radical || '',
            c.stroke_count || 0,
            JSON.stringify(c.words || []),
            c.lesson_id ?? null,
          ]
        );
      }
    });
  }

  // Ensure demo account exists with realistic initial progress so users can explore right away
  const demoUser = db.get('SELECT id FROM users WHERE email = ?', ['demo@hsk3.vn']);
  if (!demoUser) {
    const hash = bcrypt.hashSync('hsk3demo123', 10);
    const today = new Date().toISOString().slice(0, 10);
    const res = db.run(
      `INSERT INTO users (username, email, password_hash, display_name, daily_goal, streak_days, last_study_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['hocvien_demo', 'demo@hsk3.vn', hash, 'Minh Hùng (Demo)', 25, 5, today]
    );
    const userId = res.lastInsertRowid;

    // Seed sample mastered/learning vocab from Lesson 1 & 2
    const sampleVocab = db.all(
      'SELECT id FROM vocabulary WHERE lesson_id IN (1, 2) ORDER BY no ASC LIMIT 30'
    );
    const now = Date.now();
    db.transaction(() => {
      sampleVocab.forEach((v, idx) => {
        const isMastered = idx < 18;
        const isDue = idx >= 18 && idx < 25;
        const nextReview = isDue
          ? new Date(now - 3600 * 1000).toISOString()
          : new Date(now + (isMastered ? 7 : 2) * 86400 * 1000).toISOString();
        db.run(
          `INSERT OR IGNORE INTO user_vocab_progress
            (user_id, vocab_id, status, repetitions, interval_days, ease_factor, lapses, next_review_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            v.id,
            isMastered ? 'mastered' : 'learning',
            isMastered ? 4 : 1,
            isMastered ? 12 : 1,
            isMastered ? 2.6 : 2.35,
            isDue ? 1 : 0,
            nextReview,
          ]
        );
      });

      // Seed 6 mastered grammar points + 2 studying
      for (let i = 1; i <= 8; i++) {
        const gid = `L3-${String(i).padStart(2, '0')}`;
        db.run(
          `INSERT OR IGNORE INTO user_grammar_progress (user_id, grammar_id, status, notes)
           VALUES (?, ?, ?, ?)`,
          [
            userId,
            gid,
            i <= 6 ? 'mastered' : 'studying',
            i === 5 ? 'Nhớ tách động từ ly hợp khi thêm 了/过/số lượng: 见过一次面.' : '',
          ]
        );
      }

      // Seed 8 practiced handwriting characters
      const sampleChars = db.all(
        'SELECT char FROM characters WHERE writing_level = 3 AND lesson_id = 1 LIMIT 8'
      );
      sampleChars.forEach((c, idx) => {
        db.run(
          `INSERT OR IGNORE INTO user_char_progress (user_id, char, practiced_count, quiz_passed, mastered)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, c.char, idx < 5 ? 4 : 2, idx < 5 ? 1 : 0, idx < 5 ? 1 : 0]
        );
      });

      // Seed a few bookmarks
      sampleVocab.slice(0, 4).forEach((v) => {
        db.run(
          `INSERT OR IGNORE INTO user_bookmarks (user_id, item_type, item_id) VALUES (?, 'vocab', ?)`,
          [userId, v.id]
        );
      });
      db.run(
        `INSERT OR IGNORE INTO user_bookmarks (user_id, item_type, item_id) VALUES (?, 'grammar', 'L3-54')`,
        [userId]
      );
      db.run(
        `INSERT OR IGNORE INTO user_bookmarks (user_id, item_type, item_id) VALUES (?, 'grammar', 'L3-38')`,
        [userId]
      );

      // Seed 5 days of study logs
      for (let d = 4; d >= 0; d--) {
        const dt = new Date(now - d * 86400 * 1000).toISOString().slice(0, 10);
        const actions = [18, 26, 31, 22, 16][4 - d];
        db.run(
          `INSERT OR IGNORE INTO study_logs (user_id, study_date, actions_count, reviews_count, quizzes_count)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, dt, actions, Math.max(8, actions - 5), d % 2 === 0 ? 1 : 0]
        );
      }

      // Seed 1 sample quiz attempt
      db.run(
        `INSERT INTO quiz_attempts (user_id, mode, level, lesson_id, total_questions, correct_count, score_percent, duration_seconds, details_json)
         VALUES (?, 'grammar', 3, 1, 10, 8, 80, 145, '[]')`,
        [userId]
      );
    });
  }

  return db;
}

// Run directly when invoked via `npm run seed`
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isDirectRun) {
  seedDatabase(undefined, { force: true })
    .then((db) => {
      const counts = {
        lessons: db.get('SELECT COUNT(*) AS c FROM lessons').c,
        vocabulary: db.get('SELECT COUNT(*) AS c FROM vocabulary').c,
        grammar: db.get('SELECT COUNT(*) AS c FROM grammar_points').c,
        characters: db.get('SELECT COUNT(*) AS c FROM characters').c,
      };
      console.log('Seeded HSK 3.0 database successfully:', counts);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
